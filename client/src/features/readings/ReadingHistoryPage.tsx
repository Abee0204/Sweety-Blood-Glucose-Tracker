import axios from "axios";
import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Link } from "react-router-dom";
import { getApiErrorMessage, isUnauthorizedError } from "../../lib/api";
import AppPageLayout from "../../components/AppPageLayout";
import SuccessToast from "../../components/SuccessToast";
import { useAuthStore } from "../auth/auth.store";
import EditReadingModal from "./EditReadingModal";
import {
  deleteReading,
  getAllReadings,
  getMonthlyReadings,
  getReadingReports,
  getReadings,
} from "./readings.api";
import type {
  GlucoseReading,
  ReadingPagination,
  ReadingReports,
  ReadingSlot,
} from "./readings.types";
import MonthlyGlucoseChart from "./MonthlyGlucoseChart";

const PAGE_SIZE = 20;

const slotLabels: Record<ReadingSlot, string> = {
  MORNING_FASTING: "Morning fasting",
  AFTER_BREAKFAST: "After breakfast",
  AFTER_LUNCH: "After lunch",
  AFTER_DINNER: "After dinner",
};

function formatCalendarDate(value: string): string {
  const date = new Date(`${value.slice(0, 10)}T00:00:00.000Z`);
  return new Intl.DateTimeFormat(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);
}

function formatUpdatedAt(value: string | undefined): string {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}

function currentCalendarDate(): string {
  return new Date().toISOString().slice(0, 10);
}

function shiftMonth(month: string, offset: number): string {
  const [year, monthNumber] = month.split("-").map(Number);
  if (year === undefined || monthNumber === undefined) return month;
  const shiftedDate = new Date(Date.UTC(year, monthNumber - 1 + offset, 1));
  return `${shiftedDate.getUTCFullYear()}-${String(shiftedDate.getUTCMonth() + 1).padStart(2, "0")}`;
}

function formatCalendarMonth(month: string): string {
  const date = new Date(`${month}-01T00:00:00.000Z`);
  return new Intl.DateTimeFormat(undefined, { month: "long", year: "numeric", timeZone: "UTC" }).format(date);
}

function formatReportValue(value: number | null, isAverage = false): string {
  if (value === null) return "—";
  return `${isAverage ? value.toFixed(1) : value} mg/dL`;
}

function ReportMetrics({
  totalReadings,
  averageReading,
  highestReading,
  lowestReading,
}: {
  totalReadings: number;
  averageReading: number | null;
  highestReading: number | null;
  lowestReading: number | null;
}) {
  return (
    <dl className="history-report-metrics">
      <div><dt>Total readings</dt><dd>{totalReadings}</dd></div>
      <div><dt>Average</dt><dd>{formatReportValue(averageReading, true)}</dd></div>
      <div><dt>Highest</dt><dd>{formatReportValue(highestReading)}</dd></div>
      <div><dt>Lowest</dt><dd>{formatReportValue(lowestReading)}</dd></div>
    </dl>
  );
}

function DeleteConfirmationDialog({
  reading,
  isDeleting,
  error,
  onCancel,
  onConfirm,
}: {
  reading: GlucoseReading;
  isDeleting: boolean;
  error: string | null;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  const cancelRef = useRef<HTMLButtonElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const onCancelRef = useRef(onCancel);
  const isDeletingRef = useRef(isDeleting);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    onCancelRef.current = onCancel;
  }, [onCancel]);

  useEffect(() => {
    isDeletingRef.current = isDeleting;
  }, [isDeleting]);

  useEffect(() => {
    previousFocusRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    cancelRef.current?.focus();
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !isDeletingRef.current) onCancelRef.current();
      if (event.key === "Tab") {
        const buttons = Array.from(dialogRef.current?.querySelectorAll<HTMLButtonElement>("button:not(:disabled)") ?? []);
        const first = buttons[0];
        const last = buttons[buttons.length - 1];
        if (dialogRef.current && !dialogRef.current.contains(document.activeElement)) {
          event.preventDefault();
          (event.shiftKey ? last : first)?.focus();
        } else if (event.shiftKey && document.activeElement === first && last) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last && first) {
          event.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = previousOverflow;
      previousFocusRef.current?.focus();
    };
  }, []);

  return createPortal(
    <div className="reading-modal-backdrop" onClick={(event) => {
      if (event.target === event.currentTarget && !isDeleting) onCancel();
    }}>
      <div ref={dialogRef} className="reading-modal delete-dialog" role="alertdialog" aria-modal="true" aria-labelledby="delete-reading-title" aria-describedby="delete-reading-description">
        <div className="delete-dialog-icon" aria-hidden="true">!</div>
        <p className="eyebrow">REMOVE ENTRY</p>
        <h2 id="delete-reading-title">Delete this reading?</h2>
        <p id="delete-reading-description" className="delete-dialog-copy">
          This will permanently delete the {reading.value} mg/dL reading for {formatCalendarDate(reading.date)} ({slotLabels[reading.slot]}).
        </p>
        {error && <p className="reading-request-error" role="alert">{error}</p>}
        <div className="reading-modal-actions">
          <button ref={cancelRef} className="reading-cancel-button" type="button" onClick={onCancel} disabled={isDeleting}>Cancel</button>
          <button className="reading-delete-button" type="button" onClick={onConfirm} disabled={isDeleting}>
            {isDeleting ? "Deleting…" : "Delete reading"}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}

export default function ReadingHistoryPage() {
  const clearSession = useAuthStore((state) => state.clearSession);
  const [readings, setReadings] = useState<GlucoseReading[]>([]);
  const [pagination, setPagination] = useState<ReadingPagination>({
    page: 1,
    limit: PAGE_SIZE,
    total: 0,
    totalPages: 0,
    hasNextPage: false,
    hasPreviousPage: false,
  });
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [dateFilter, setDateFilter] = useState("");
  const [slotFilter, setSlotFilter] = useState<ReadingSlot | "">("");
  const [editingReading, setEditingReading] = useState<GlucoseReading | null>(null);
  const [deletingReading, setDeletingReading] = useState<GlucoseReading | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [reportDate, setReportDate] = useState(currentCalendarDate);
  const [reports, setReports] = useState<ReadingReports | null>(null);
  const [reportsLoading, setReportsLoading] = useState(true);
  const [reportsError, setReportsError] = useState<string | null>(null);
  const [reportsReloadKey, setReportsReloadKey] = useState(0);
  const [selectedMonth, setSelectedMonth] = useState(() => currentCalendarDate().slice(0, 7));
  const [monthlyReadings, setMonthlyReadings] = useState<GlucoseReading[]>([]);
  const [monthlyLoading, setMonthlyLoading] = useState(true);
  const [monthlyError, setMonthlyError] = useState<string | null>(null);
  const [monthlyReloadKey, setMonthlyReloadKey] = useState(0);

  const filtersActive = Boolean(dateFilter || slotFilter);

  useEffect(() => {
    if (filtersActive) return;

    const controller = new AbortController();
    getReadings({ page, limit: PAGE_SIZE }, controller.signal)
      .then((result) => {
        setReadings(result.readings);
        setPagination(result.pagination);
      })
      .catch((requestError: unknown) => {
        if (controller.signal.aborted || axios.isCancel(requestError)) return;
        if (isUnauthorizedError(requestError)) {
          clearSession();
          return;
        }
        setError(getApiErrorMessage(requestError, "Could not load your reading history."));
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [clearSession, filtersActive, page, reloadKey]);

  useEffect(() => {
    if (!filtersActive) return;

    const controller = new AbortController();
    getAllReadings(controller.signal)
      .then(setReadings)
      .catch((requestError: unknown) => {
        if (controller.signal.aborted || axios.isCancel(requestError)) return;
        if (isUnauthorizedError(requestError)) {
          clearSession();
          return;
        }
        setError(getApiErrorMessage(requestError, "Could not load your reading history."));
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [clearSession, dateFilter, filtersActive, reloadKey, slotFilter]);

  useEffect(() => {
    const controller = new AbortController();
    getReadingReports(reportDate, controller.signal)
      .then(setReports)
      .catch((requestError: unknown) => {
        if (controller.signal.aborted || axios.isCancel(requestError)) return;
        if (isUnauthorizedError(requestError)) {
          clearSession();
          return;
        }
        setReportsError(getApiErrorMessage(requestError, "Could not load glucose reports."));
      })
      .finally(() => {
        if (!controller.signal.aborted) setReportsLoading(false);
      });
    return () => controller.abort();
  }, [clearSession, reportDate, reportsReloadKey]);

  useEffect(() => {
    const controller = new AbortController();
    getMonthlyReadings(selectedMonth, controller.signal)
      .then(setMonthlyReadings)
      .catch((requestError: unknown) => {
        if (controller.signal.aborted || axios.isCancel(requestError)) return;
        if (isUnauthorizedError(requestError)) {
          clearSession();
          return;
        }
        setMonthlyError(getApiErrorMessage(requestError, "Could not load this month's glucose trend."));
      })
      .finally(() => {
        if (!controller.signal.aborted) setMonthlyLoading(false);
      });
    return () => controller.abort();
  }, [clearSession, monthlyReloadKey, selectedMonth]);

  const filteredReadings = useMemo(() => readings.filter((reading) => (
    (!dateFilter || reading.date.slice(0, 10) === dateFilter) &&
    (!slotFilter || reading.slot === slotFilter)
  )), [dateFilter, readings, slotFilter]);

  const totalReadings = filtersActive ? filteredReadings.length : pagination.total;
  const totalPages = filtersActive
    ? Math.ceil(totalReadings / PAGE_SIZE)
    : pagination.totalPages;
  const todayDate = currentCalendarDate();
  const todayMonth = todayDate.slice(0, 7);
  const hasPreviousPage = page > 1;
  const hasNextPage = filtersActive ? page < totalPages : pagination.hasNextPage;
  const visibleReadings = filtersActive
    ? filteredReadings.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)
    : readings;

  const handleDateFilterChange = (date: string) => {
    setDateFilter(date);
    setPage(1);
    setLoading(true);
    setError(null);
  };

  const handleSlotFilterChange = (slot: ReadingSlot | "") => {
    setSlotFilter(slot);
    setPage(1);
    setLoading(true);
    setError(null);
  };

  const clearFilters = () => {
    setDateFilter("");
    setSlotFilter("");
    setPage(1);
    setLoading(true);
    setError(null);
  };

  const changePage = (nextPage: number) => {
    setPage(nextPage);
    if (!filtersActive) {
      setLoading(true);
      setError(null);
    }
  };

  const refreshReadings = () => {
    setLoading(true);
    setError(null);
    setReloadKey((value) => value + 1);
  };

  const refreshReports = () => {
    setReportsLoading(true);
    setReportsError(null);
    setReportsReloadKey((value) => value + 1);
  };

  const refreshMonthlyReadings = () => {
    setMonthlyLoading(true);
    setMonthlyError(null);
    setMonthlyReloadKey((value) => value + 1);
  };

  const handleMonthChange = (month: string) => {
    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month) || month > todayMonth || month === selectedMonth) return;
    setSelectedMonth(month);
    setMonthlyLoading(true);
    setMonthlyError(null);
  };

  const handleReportDateChange = (date: string) => {
    setReportDate(date);
    setReportsLoading(true);
    setReportsError(null);
  };

  const handleUpdated = () => {
    setEditingReading(null);
    setSuccessMessage("Reading updated successfully.");
    refreshReadings();
    refreshReports();
    refreshMonthlyReadings();
  };

  const handleDelete = async () => {
    if (!deletingReading || deleting) return;
    setDeleting(true);
    setDeleteError(null);
    try {
      await deleteReading(deletingReading.id);
      setDeletingReading(null);
      setSuccessMessage("Reading deleted successfully.");
      refreshReadings();
      refreshReports();
      refreshMonthlyReadings();
    } catch (requestError: unknown) {
      if (isUnauthorizedError(requestError)) {
        clearSession();
        setDeletingReading(null);
      } else if (axios.isAxiosError(requestError) && requestError.response?.status === 404) {
        setDeleteError("This reading could not be found. It may have already been removed.");
      } else if (axios.isAxiosError(requestError) && !requestError.response) {
        setDeleteError("Unable to reach the server. Check your connection and try again.");
      } else {
        setDeleteError(getApiErrorMessage(requestError, "Could not delete this reading. Please try again."));
      }
    } finally {
      setDeleting(false);
    }
  };

  return (
    <>
      <AppPageLayout activePage="readings" mainClassName="history-main">
          <header className="dashboard-header history-header">
            <div>
              <p className="dashboard-date">YOUR GLUCOSE LOG</p>
              <h1>Reading history</h1>
              <p className="dashboard-subtitle">Review and manage your saved readings.</p>
            </div>
            <Link className="history-add-link" to="/">＋ Add Reading</Link>
          </header>

          {successMessage && <SuccessToast message={successMessage} onDismiss={() => setSuccessMessage(null)} />}

          <section className="dashboard-panel history-reports-panel" aria-labelledby="history-reports-title">
            <div className="history-reports-header">
              <div>
                <p className="eyebrow">GLUCOSE OVERVIEW</p>
                <h2 id="history-reports-title">Reading reports</h2>
                <p className="history-reports-copy">Daily and monthly summaries for your selected date.</p>
              </div>
              <label className="history-report-date" htmlFor="history-report-date">
                <span>Report date</span>
                <input
                  id="history-report-date"
                  type="date"
                  value={reportDate}
                  max={todayDate}
                  onChange={(event) => handleReportDateChange(event.target.value)}
                />
              </label>
            </div>

            {reportsError ? (
              <div className="dashboard-error history-reports-error" role="alert">
                <span>{reportsError}</span>
                <button className="text-button" type="button" onClick={refreshReports}>Try again</button>
              </div>
            ) : reportsLoading ? (
              <div className="history-report-loading" role="status">
                <span className="loading-indicator" />Loading reading reports…
              </div>
            ) : reports ? (
              <div className="history-report-grid">
                <article className="history-report-card daily-report-card">
                  <div className="history-report-card-heading">
                    <div><p className="eyebrow">DAILY</p><h3>Daily report</h3></div>
                    <span>{formatCalendarDate(reports.daily.date)}</span>
                  </div>
                  <ReportMetrics
                    totalReadings={reports.daily.totalReadings}
                    averageReading={reports.daily.averageReading}
                    highestReading={reports.daily.highestReading}
                    lowestReading={reports.daily.lowestReading}
                  />
                  <div className="history-daily-readings">
                    <h4>Readings for this day</h4>
                    {reports.daily.readings.length === 0 ? (
                      <p className="history-report-empty">No readings recorded for this date.</p>
                    ) : (
                      <ul>
                        {reports.daily.readings.map((reading) => (
                          <li key={reading.id}>
                            <span>{slotLabels[reading.slot]}</span>
                            <strong>{reading.value} <small>mg/dL</small></strong>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </article>

                <article className="history-report-card">
                  <div className="history-report-card-heading">
                    <div><p className="eyebrow">MONTH TO DATE</p><h3>Month to date</h3></div>
                  </div>
                  <p className="history-report-range">{formatCalendarDate(reports.monthToDate.startDate)} – {formatCalendarDate(reports.monthToDate.endDate)}</p>
                  <ReportMetrics
                    totalReadings={reports.monthToDate.totalReadings}
                    averageReading={reports.monthToDate.averageReading}
                    highestReading={reports.monthToDate.highestReading}
                    lowestReading={reports.monthToDate.lowestReading}
                  />
                </article>

                <article className="history-report-card">
                  <div className="history-report-card-heading">
                    <div><p className="eyebrow">PREVIOUS MONTH</p><h3>Previous month</h3></div>
                  </div>
                  <p className="history-report-range">{formatCalendarDate(reports.monthly.startDate)} – {formatCalendarDate(reports.monthly.endDate)}</p>
                  <ReportMetrics
                    totalReadings={reports.monthly.totalReadings}
                    averageReading={reports.monthly.averageReading}
                    highestReading={reports.monthly.highestReading}
                    lowestReading={reports.monthly.lowestReading}
                  />
                </article>
              </div>
            ) : null}
          </section>

          <section className="dashboard-panel monthly-trend-panel" aria-labelledby="monthly-trend-title">
            <div className="monthly-trend-header">
              <div>
                <p className="eyebrow">INDIVIDUAL READINGS</p>
                <h2 id="monthly-trend-title">Monthly Glucose Trend</h2>
                <p className="monthly-trend-copy">Each point represents one saved reading.</p>
              </div>
              <div className="monthly-trend-controls">
                <button
                  className="monthly-month-step"
                  type="button"
                  aria-label="Previous month"
                  onClick={() => handleMonthChange(shiftMonth(selectedMonth, -1))}
                  disabled={monthlyLoading}
                >
                  ‹
                </button>
                <label className="visually-hidden" htmlFor="monthly-trend-month">Select month</label>
                <input
                  id="monthly-trend-month"
                  className="monthly-month-input"
                  type="month"
                  value={selectedMonth}
                  max={todayMonth}
                  onChange={(event) => handleMonthChange(event.target.value)}
                />
                <button
                  className="monthly-month-step"
                  type="button"
                  aria-label="Next month"
                  onClick={() => handleMonthChange(shiftMonth(selectedMonth, 1))}
                  disabled={monthlyLoading || selectedMonth >= todayMonth}
                >
                  ›
                </button>
              </div>
            </div>

            {monthlyError ? (
              <div className="dashboard-error monthly-trend-error" role="alert">
                <span>{monthlyError}</span>
                <button className="text-button" type="button" onClick={refreshMonthlyReadings}>Try again</button>
              </div>
            ) : monthlyLoading ? (
              <div className="monthly-trend-loading" role="status">
                <span className="loading-indicator" />Loading readings for {formatCalendarMonth(selectedMonth)}…
              </div>
            ) : (
              monthlyReadings.length > 0 ? (
                <MonthlyGlucoseChart month={selectedMonth} readings={monthlyReadings} />
              ) : (
                <p className="monthly-chart-empty" role="status">No readings recorded for {formatCalendarMonth(selectedMonth)}.</p>
              )
            )}
          </section>

          <section className="dashboard-panel history-panel" aria-labelledby="history-title">
            <div className="panel-heading history-panel-heading">
              <div><p className="eyebrow">YOUR RECORDS</p><h2 id="history-title">All readings</h2></div>
              <span className="history-count">{totalReadings} {totalReadings === 1 ? "reading" : "readings"}</span>
            </div>

            <div className="history-filters" aria-label="Filter readings">
              <label className="history-filter-field" htmlFor="history-date-filter">
                <span>Date</span>
                <input id="history-date-filter" type="date" value={dateFilter} onChange={(event) => handleDateFilterChange(event.target.value)} />
              </label>
              <label className="history-filter-field" htmlFor="history-slot-filter">
                <span>Reading slot</span>
                <select id="history-slot-filter" value={slotFilter} onChange={(event) => handleSlotFilterChange(event.target.value as ReadingSlot | "")}>
                  <option value="">All slots</option>
                  {Object.entries(slotLabels).map(([slot, label]) => <option key={slot} value={slot}>{label}</option>)}
                </select>
              </label>
              <button className="history-clear-button" type="button" onClick={clearFilters} disabled={!filtersActive}>Clear filters</button>
            </div>

            {error ? (
              <div className="dashboard-error history-error" role="alert">
                <span>{error}</span><button className="text-button" type="button" onClick={refreshReadings}>Try again</button>
              </div>
            ) : loading ? (
              <div className="history-loading" role="status"><span className="loading-indicator" />Loading your readings…</div>
            ) : visibleReadings.length === 0 ? (
              <div className="list-empty history-empty">
                <span aria-hidden="true">{filtersActive ? "⌕" : "＋"}</span>
                <strong>{filtersActive ? "No readings match these filters" : "No readings yet"}</strong>
                <p>{filtersActive ? "Try another date or reading slot." : "Add a glucose reading and it will appear here."}</p>
                {filtersActive && <button className="text-button" type="button" onClick={clearFilters}>Clear filters</button>}
              </div>
            ) : (
              <>
                <div className="history-table-wrap">
                  <table className="history-table">
                    <thead><tr><th scope="col">Date</th><th scope="col">Reading slot</th><th scope="col">Glucose</th><th scope="col">Last updated</th><th scope="col"><span className="visually-hidden">Actions</span></th></tr></thead>
                    <tbody>
                      {visibleReadings.map((reading) => (
                        <tr key={reading.id}>
                          <td>{formatCalendarDate(reading.date)}</td>
                          <td><span className={`table-slot-dot ${reading.slot.toLowerCase()}`} aria-hidden="true" />{slotLabels[reading.slot]}</td>
                          <td><strong>{reading.value}</strong><span className="table-unit">mg/dL</span></td>
                          <td>{formatUpdatedAt(reading.updatedAt)}</td>
                          <td>
                            <div className="history-action-group">
                            <button className="history-action-button edit-action" type="button" onClick={() => setEditingReading(reading)} aria-label={`Edit ${reading.value} mg/dL reading from ${formatCalendarDate(reading.date)}`}>Edit</button>
                            <button className="history-action-button delete-action" type="button" onClick={() => { setDeleteError(null); setDeletingReading(reading); }} aria-label={`Delete ${reading.value} mg/dL reading from ${formatCalendarDate(reading.date)}`}>Delete</button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <div className="history-card-list">
                  {visibleReadings.map((reading) => (
                    <article className="history-reading-card" key={reading.id}>
                      <div className="history-reading-card-top">
                        <div><p>{formatCalendarDate(reading.date)}</p><span className={`table-slot-dot ${reading.slot.toLowerCase()}`} aria-hidden="true" />{slotLabels[reading.slot]}</div>
                        <strong>{reading.value}<small>mg/dL</small></strong>
                      </div>
                      <p className="history-card-updated">Last updated {formatUpdatedAt(reading.updatedAt)}</p>
                      <div className="history-card-actions">
                        <button className="history-action-button edit-action" type="button" onClick={() => setEditingReading(reading)}>Edit reading</button>
                        <button className="history-action-button delete-action" type="button" onClick={() => { setDeleteError(null); setDeletingReading(reading); }}>Delete</button>
                      </div>
                    </article>
                  ))}
                </div>
              </>
            )}

            <div className="history-pagination" aria-label="Reading history pagination">
              <p className="history-pagination-summary">{totalReadings} {totalReadings === 1 ? "record" : "records"} · {totalPages} {totalPages === 1 ? "page" : "pages"}</p>
              <div className="history-pagination-controls">
                <button
                  className="history-page-button"
                  type="button"
                  onClick={() => changePage(page - 1)}
                  disabled={loading || !hasPreviousPage}
                >
                  Previous
                </button>
                <span className="history-page-indicator" aria-live="polite">Page {page} of {Math.max(totalPages, 1)}</span>
                <button
                  className="history-page-button"
                  type="button"
                  onClick={() => changePage(page + 1)}
                  disabled={loading || !hasNextPage}
                >
                  Next
                </button>
              </div>
            </div>
          </section>
          <footer className="dashboard-footer">Sweety · Your readings, thoughtfully organized.</footer>
      </AppPageLayout>
      {editingReading && <EditReadingModal key={editingReading.id} reading={editingReading} onClose={() => setEditingReading(null)} onUpdated={handleUpdated} />}
      {deletingReading && <DeleteConfirmationDialog reading={deletingReading} isDeleting={deleting} error={deleteError} onCancel={() => { if (!deleting) setDeletingReading(null); }} onConfirm={() => { void handleDelete(); }} />}
    </>
  );
}
