import axios from "axios";
import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Link, useNavigate } from "react-router-dom";
import { getApiErrorMessage, isUnauthorizedError } from "../../lib/api";
import { useAuthStore } from "../auth/auth.store";
import EditReadingModal from "./EditReadingModal";
import { deleteReading, getReadings } from "./readings.api";
import type { GlucoseReading, ReadingSlot } from "./readings.types";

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

function initials(name: string): string {
  return name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]?.toUpperCase() ?? "").join("");
}

function NavigationIcon({ kind }: { kind: "dashboard" | "history" | "settings" | "logout" }) {
  const common = {
    width: 19,
    height: 19,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.8,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": true as const,
  };
  if (kind === "dashboard") {
    return <svg {...common}><rect x="3" y="3" width="8" height="8" rx="2" /><rect x="13" y="3" width="8" height="5" rx="2" /><rect x="13" y="10" width="8" height="11" rx="2" /><rect x="3" y="13" width="8" height="8" rx="2" /></svg>;
  }
  if (kind === "history") {
    return <svg {...common}><path d="M3 12a9 9 0 1 0 2.7-6.4L3 8" /><path d="M3 3v5h5M12 7v5l3 2" /></svg>;
  }
  if (kind === "settings") {
    return <svg {...common}><circle cx="12" cy="12" r="3" /><path d="m19.4 15 .1.1 1.4 1.1-1.4 2.4-1.7-.7a8 8 0 0 1-1.7 1l-.3 1.8h-2.8l-.3-1.8a8 8 0 0 1-1.7-1l-1.7.7-1.4-2.4L5.9 15a8 8 0 0 1 0-2l-1.4-1.1 1.4-2.4 1.7.7a8 8 0 0 1 1.7-1l.3-1.8h2.8l.3 1.8a8 8 0 0 1 1.7 1l1.7-.7 1.4 2.4-1.4 1.1a8 8 0 0 1 0 2Z" transform="translate(-1 -1)" /></svg>;
  }
  return <svg {...common}><path d="M10 17l5-5-5-5M15 12H3" /><path d="M12 3h6a3 3 0 0 1 3 3v12a3 3 0 0 1-3 3h-6" /></svg>;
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
  const user = useAuthStore((state) => state.user);
  const logout = useAuthStore((state) => state.logout);
  const clearSession = useAuthStore((state) => state.clearSession);
  const navigate = useNavigate();
  const [readings, setReadings] = useState<GlucoseReading[]>([]);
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
  const [logoutError, setLogoutError] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    getReadings(controller.signal)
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
  }, [clearSession, reloadKey]);

  const filteredReadings = useMemo(() => readings.filter((reading) => (
    (!dateFilter || reading.date.slice(0, 10) === dateFilter) &&
    (!slotFilter || reading.slot === slotFilter)
  )), [dateFilter, readings, slotFilter]);

  const handleLogout = async () => {
    setLogoutError(null);
    try {
      await logout();
      navigate("/login", { replace: true });
    } catch (logoutRequestError) {
      if (isUnauthorizedError(logoutRequestError)) {
        clearSession();
        navigate("/login", { replace: true });
        return;
      }
      setLogoutError(getApiErrorMessage(logoutRequestError, "Could not log out. Please try again."));
    }
  };

  const refreshReadings = () => {
    setLoading(true);
    setError(null);
    setReloadKey((value) => value + 1);
  };

  const handleUpdated = () => {
    setEditingReading(null);
    setSuccessMessage("Reading updated successfully.");
    refreshReadings();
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

  const displayName = user?.name || "Sweety member";
  const filtersActive = Boolean(dateFilter || slotFilter);

  return (
    <div className="dashboard-viewport">
      <div className="dashboard-layout">
        <aside className="dashboard-sidebar" aria-label="Main navigation">
          <Link className="dashboard-brand" to="/" aria-label="Sweety dashboard">
            <span className="dashboard-brand-mark" aria-hidden="true">S</span>
            <span><strong>Sweety</strong><small>GLUCOSE TRACKER</small></span>
          </Link>
          <div className="sidebar-section-label">WORKSPACE</div>
          <nav className="sidebar-nav">
            <Link to="/" className="sidebar-link"><NavigationIcon kind="dashboard" /><span>Dashboard</span></Link>
            <Link to="/readings" className="sidebar-link active" aria-current="page"><NavigationIcon kind="history" /><span>Reading history</span></Link>
            <button type="button" className="sidebar-link" disabled title="Settings are coming soon" aria-label="Settings, coming soon">
              <NavigationIcon kind="settings" /><span>Settings</span><span className="nav-soon">Soon</span>
            </button>
          </nav>
          <div className="sidebar-bottom">
            {logoutError && <p className="sidebar-error" role="alert">{logoutError}</p>}
            <div className="sidebar-user">
              <span className="user-avatar" aria-hidden="true">{initials(displayName)}</span>
              <span className="sidebar-user-copy"><strong>{displayName}</strong><small>{user?.email}</small></span>
            </div>
            <button className="sidebar-link logout-link" type="button" onClick={handleLogout} aria-label="Log out">
              <NavigationIcon kind="logout" /><span>Log out</span>
            </button>
          </div>
        </aside>

        <main className="dashboard-main history-main">
          <header className="dashboard-header history-header">
            <div>
              <p className="dashboard-date">YOUR GLUCOSE LOG</p>
              <h1>Reading history</h1>
              <p className="dashboard-subtitle">Review and manage your saved readings.</p>
            </div>
            <Link className="history-add-link" to="/">＋ Add Reading</Link>
          </header>

          {successMessage && (
            <div className="reading-success-toast" role="status" aria-live="polite">
              <span aria-hidden="true">✓</span>{successMessage}
              <button type="button" onClick={() => setSuccessMessage(null)} aria-label="Dismiss message">×</button>
            </div>
          )}

          <section className="dashboard-panel history-panel" aria-labelledby="history-title">
            <div className="panel-heading history-panel-heading">
              <div><p className="eyebrow">YOUR RECORDS</p><h2 id="history-title">All readings</h2></div>
              <span className="history-count">{readings.length} {readings.length === 1 ? "reading" : "readings"}</span>
            </div>

            <div className="history-filters" aria-label="Filter readings">
              <label className="history-filter-field" htmlFor="history-date-filter">
                <span>Date</span>
                <input id="history-date-filter" type="date" value={dateFilter} onChange={(event) => setDateFilter(event.target.value)} />
              </label>
              <label className="history-filter-field" htmlFor="history-slot-filter">
                <span>Reading slot</span>
                <select id="history-slot-filter" value={slotFilter} onChange={(event) => setSlotFilter(event.target.value as ReadingSlot | "")}>
                  <option value="">All slots</option>
                  {Object.entries(slotLabels).map(([slot, label]) => <option key={slot} value={slot}>{label}</option>)}
                </select>
              </label>
              <button className="history-clear-button" type="button" onClick={() => { setDateFilter(""); setSlotFilter(""); }} disabled={!filtersActive}>Clear filters</button>
            </div>

            {error ? (
              <div className="dashboard-error history-error" role="alert">
                <span>{error}</span><button className="text-button" type="button" onClick={refreshReadings}>Try again</button>
              </div>
            ) : loading ? (
              <div className="history-loading" role="status"><span className="loading-indicator" />Loading your readings…</div>
            ) : filteredReadings.length === 0 ? (
              <div className="list-empty history-empty">
                <span aria-hidden="true">{filtersActive ? "⌕" : "＋"}</span>
                <strong>{filtersActive ? "No readings match these filters" : "No readings yet"}</strong>
                <p>{filtersActive ? "Try another date or reading slot." : "Add a glucose reading and it will appear here."}</p>
                {filtersActive && <button className="text-button" type="button" onClick={() => { setDateFilter(""); setSlotFilter(""); }}>Clear filters</button>}
              </div>
            ) : (
              <>
                <div className="history-table-wrap">
                  <table className="history-table">
                    <thead><tr><th scope="col">Date</th><th scope="col">Reading slot</th><th scope="col">Glucose</th><th scope="col">Last updated</th><th scope="col"><span className="visually-hidden">Actions</span></th></tr></thead>
                    <tbody>
                      {filteredReadings.map((reading) => (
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
                  {filteredReadings.map((reading) => (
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
          </section>
          <footer className="dashboard-footer">Sweety · Your readings, thoughtfully organized.</footer>
        </main>
      </div>

      {editingReading && <EditReadingModal key={editingReading.id} reading={editingReading} onClose={() => setEditingReading(null)} onUpdated={handleUpdated} />}
      {deletingReading && <DeleteConfirmationDialog reading={deletingReading} isDeleting={deleting} error={deleteError} onCancel={() => { if (!deleting) setDeletingReading(null); }} onConfirm={() => { void handleDelete(); }} />}
    </div>
  );
}
