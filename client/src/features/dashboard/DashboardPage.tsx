import axios from "axios";
import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { getApiErrorMessage, isUnauthorizedError } from "../../lib/api";
import { useAuthStore } from "../auth/auth.store";
import AddReadingModal from "../readings/AddReadingModal";
import { getReadingSummary, getReadings } from "../readings/readings.api";
import type {
  DailyAverage,
  GlucoseReading,
  ReadingSummary,
  ReadingSlot,
  SummaryRange,
} from "../readings/readings.types";

const slotLabels: Record<ReadingSlot, string> = {
  MORNING_FASTING: "Morning fasting",
  AFTER_BREAKFAST: "After breakfast",
  AFTER_LUNCH: "After lunch",
  AFTER_DINNER: "After dinner",
};

function formatCalendarDate(value: string, includeYear = true): string {
  const calendarDate = value.slice(0, 10);
  const date = new Date(`${calendarDate}T00:00:00.000Z`);
  return new Intl.DateTimeFormat(undefined, {
    month: "short",
    day: "numeric",
    ...(includeYear ? { year: "numeric" } : {}),
    timeZone: "UTC",
  }).format(date);
}

function formatGlucose(value: number | null | undefined): string {
  return value === null || value === undefined ? "—" : `${value} mg/dL`;
}

function Icon({ name }: { name: "dashboard" | "history" | "settings" | "logout" }) {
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

  if (name === "dashboard") {
    return <svg {...common}><rect x="3" y="3" width="8" height="8" rx="2" /><rect x="13" y="3" width="8" height="5" rx="2" /><rect x="13" y="10" width="8" height="11" rx="2" /><rect x="3" y="13" width="8" height="8" rx="2" /></svg>;
  }
  if (name === "history") {
    return <svg {...common}><path d="M3 12a9 9 0 1 0 2.7-6.4L3 8" /><path d="M3 3v5h5M12 7v5l3 2" /></svg>;
  }
  if (name === "settings") {
    return <svg {...common}><circle cx="12" cy="12" r="3" /><path d="m19.4 15 .1.1 1.4 1.1-1.4 2.4-1.7-.7a8 8 0 0 1-1.7 1l-.3 1.8h-2.8l-.3-1.8a8 8 0 0 1-1.7-1l-1.7.7-1.4-2.4L5.9 15a8 8 0 0 1 0-2l-1.4-1.1 1.4-2.4 1.7.7a8 8 0 0 1 1.7-1l.3-1.8h2.8l.3 1.8a8 8 0 0 1 1.7 1l1.7-.7 1.4 2.4-1.4 1.1a8 8 0 0 1 0 2Z" transform="translate(-1 -1)" /></svg>;
  }
  return <svg {...common}><path d="M10 17l5-5-5-5M15 12H3" /><path d="M12 3h6a3 3 0 0 1 3 3v12a3 3 0 0 1-3 3h-6" /></svg>;
}

function LoadingBlock({ className = "" }: { className?: string }) {
  return <div className={`dashboard-skeleton ${className}`} aria-hidden="true" />;
}

function StatCard({
  label,
  value,
  caption,
  tone,
}: {
  label: string;
  value: string;
  caption: string;
  tone: string;
}) {
  return (
    <article className={`stat-card ${tone}`}>
      <div className="stat-card-top"><span>{label}</span><span className="stat-dot" aria-hidden="true" /></div>
      <strong>{value}</strong>
      <p>{caption}</p>
    </article>
  );
}

function TrendChart({ data }: { data: DailyAverage[] }) {
  const [isNarrow, setIsNarrow] = useState(() => window.matchMedia("(max-width: 560px)").matches);

  useEffect(() => {
    const mediaQuery = window.matchMedia("(max-width: 560px)");
    const updateLayout = () => setIsNarrow(mediaQuery.matches);
    mediaQuery.addEventListener("change", updateLayout);
    return () => mediaQuery.removeEventListener("change", updateLayout);
  }, []);

  const values = data.map((point) => point.averageGlucose);
  const validValues = values.filter((value): value is number => value !== null);

  if (validValues.length === 0) {
    return <div className="chart-empty">No readings in this period yet. Your trend will appear here.</div>;
  }

  const width = isNarrow ? 360 : 760;
  const height = isNarrow ? 240 : 270;
  const left = isNarrow ? 42 : 48;
  const right = isNarrow ? 12 : 18;
  const top = isNarrow ? 14 : 18;
  const bottom = isNarrow ? 38 : 42;
  const plotWidth = width - left - right;
  const plotHeight = height - top - bottom;
  const minValue = Math.min(...validValues);
  const maxValue = Math.max(...validValues);
  const padding = Math.max((maxValue - minValue) * 0.2, 8);
  const lowerBound = Math.max(0, minValue - padding);
  const upperBound = maxValue + padding;
  const verticalRange = upperBound - lowerBound || 1;
  const points = data.map((point, index) => ({
    ...point,
    x: left + (data.length <= 1 ? plotWidth / 2 : (index / (data.length - 1)) * plotWidth),
    y: point.averageGlucose === null
      ? null
      : top + ((upperBound - point.averageGlucose) / verticalRange) * plotHeight,
  }));

  const segments: string[] = [];
  let currentSegment: string[] = [];
  for (const point of points) {
    if (point.y === null) {
      if (currentSegment.length > 0) segments.push(currentSegment.join(" "));
      currentSegment = [];
      continue;
    }
    currentSegment.push(`${currentSegment.length === 0 ? "M" : "L"} ${point.x} ${point.y}`);
  }
  if (currentSegment.length > 0) segments.push(currentSegment.join(" "));

  const yTicks = Array.from({ length: 4 }, (_, index) => upperBound - (verticalRange * index) / 3);
  const xLabelIndexes = isNarrow
    ? [...new Set([0, data.length - 1])]
    : [...new Set([0, Math.floor((data.length - 1) / 2), data.length - 1])];

  return (
    <div className="trend-chart-wrap">
      <svg className={`trend-chart${isNarrow ? " compact" : ""}`} viewBox={`0 0 ${width} ${height}`} role="img" aria-label="Daily average glucose trend">
        {yTicks.map((tick, index) => {
          const y = top + (plotHeight * index) / 3;
          return (
            <g key={index}>
              <line className="chart-gridline" x1={left} y1={y} x2={width - right} y2={y} />
              <text className="chart-axis-label" x={left - 10} y={y + 4} textAnchor="end">{Math.round(tick)}</text>
            </g>
          );
        })}
        {segments.map((segment, index) => <path key={index} className="chart-line" d={segment} />)}
        {points.map((point) => point.y === null ? null : (
          <circle key={point.date} className="chart-point" cx={point.x} cy={point.y} r="4.5">
            <title>{`${formatCalendarDate(point.date)}: ${point.averageGlucose} mg/dL`}</title>
          </circle>
        ))}
        {xLabelIndexes.map((index) => {
          const point = points[index];
          if (!point) return null;
          return (
            <text key={point.date} className="chart-axis-label chart-date-label" x={point.x} y={height - 10} textAnchor="middle">
              {formatCalendarDate(point.date, false)}
            </text>
          );
        })}
      </svg>
      <p className="chart-unit">Average glucose · mg/dL</p>
    </div>
  );
}

function ErrorNotice({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div className="dashboard-error" role="alert">
      <span>{message}</span>
      <button type="button" className="text-button" onClick={onRetry}>Try again</button>
    </div>
  );
}

function initials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

export default function DashboardPage() {
  const user = useAuthStore((state) => state.user);
  const logout = useAuthStore((state) => state.logout);
  const clearSession = useAuthStore((state) => state.clearSession);
  const navigate = useNavigate();

  const [range, setRange] = useState<SummaryRange>("7d");
  const [readings, setReadings] = useState<GlucoseReading[]>([]);
  const [summary, setSummary] = useState<ReadingSummary | null>(null);
  const [readingsLoading, setReadingsLoading] = useState(true);
  const [summaryLoading, setSummaryLoading] = useState(true);
  const [readingsError, setReadingsError] = useState<string | null>(null);
  const [summaryError, setSummaryError] = useState<string | null>(null);
  const [logoutError, setLogoutError] = useState<string | null>(null);
  const [isAddReadingOpen, setIsAddReadingOpen] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [readingsRetry, setReadingsRetry] = useState(0);
  const [summaryRetry, setSummaryRetry] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    getReadings(controller.signal)
      .then(setReadings)
      .catch((error: unknown) => {
        if (controller.signal.aborted || axios.isCancel(error)) return;
        if (isUnauthorizedError(error)) {
          clearSession();
          return;
        }
        setReadingsError(getApiErrorMessage(error, "Could not load your readings."));
      })
      .finally(() => {
        if (!controller.signal.aborted) setReadingsLoading(false);
      });

    return () => controller.abort();
  }, [clearSession, readingsRetry]);

  useEffect(() => {
    const controller = new AbortController();

    getReadingSummary(range, controller.signal)
      .then(setSummary)
      .catch((error: unknown) => {
        if (controller.signal.aborted || axios.isCancel(error)) return;
        if (isUnauthorizedError(error)) {
          clearSession();
          return;
        }
        setSummaryError(getApiErrorMessage(error, "Could not load your glucose summary."));
      })
      .finally(() => {
        if (!controller.signal.aborted) setSummaryLoading(false);
      });

    return () => controller.abort();
  }, [clearSession, range, summaryRetry]);

  const recentReadings = useMemo(() => readings.slice(0, 6), [readings]);
  const slotAverages = summary?.slotAverages ?? [];
  const maxSlotAverage = slotAverages.reduce(
    (maximum, item) => Math.max(maximum, item.averageGlucose ?? 0),
    0,
  );
  const currentDate = new Intl.DateTimeFormat(undefined, {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  }).format(new Date());

  const handleLogout = async () => {
    setLogoutError(null);
    try {
      await logout();
      navigate("/login", { replace: true });
    } catch (error) {
      if (isUnauthorizedError(error)) {
        clearSession();
        navigate("/login", { replace: true });
        return;
      }
      setLogoutError(getApiErrorMessage(error, "Could not log out. Please try again."));
    }
  };

  const retryReadings = () => {
    setReadingsLoading(true);
    setReadingsError(null);
    setReadingsRetry((value) => value + 1);
  };

  const retrySummary = () => {
    setSummaryLoading(true);
    setSummaryError(null);
    setSummaryRetry((value) => value + 1);
  };

  const selectRange = (nextRange: SummaryRange) => {
    if (nextRange === range) return;
    setSummaryLoading(true);
    setSummaryError(null);
    setRange(nextRange);
  };

  const handleReadingCreated = () => {
    setIsAddReadingOpen(false);
    setSuccessMessage("Reading added successfully.");
    setReadingsLoading(true);
    setSummaryLoading(true);
    setReadingsError(null);
    setSummaryError(null);
    setReadingsRetry((value) => value + 1);
    setSummaryRetry((value) => value + 1);
  };

  const displayName = user?.name || "Sweety member";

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
          <Link to="/" className="sidebar-link active" aria-current="page" aria-label="Dashboard">
            <Icon name="dashboard" /> <span>Dashboard</span>
          </Link>
          <Link to="/readings" className="sidebar-link">
            <Icon name="history" /> <span>Reading history</span>
          </Link>
          <Link to="/settings" className="sidebar-link">
            <Icon name="settings" /> <span>Settings</span>
          </Link>
        </nav>

        <div className="sidebar-bottom">
          {logoutError && <p className="sidebar-error" role="alert">{logoutError}</p>}
          <div className="sidebar-user">
            <span className="user-avatar" aria-hidden="true">{initials(displayName)}</span>
            <span className="sidebar-user-copy"><strong>{displayName}</strong><small>{user?.email}</small></span>
          </div>
          <button className="sidebar-link logout-link" type="button" onClick={handleLogout} aria-label="Log out">
            <Icon name="logout" /><span>Log out</span>
          </button>
        </div>
      </aside>

      <main className="dashboard-main">
        <header className="dashboard-header">
          <div>
            <p className="dashboard-date">{currentDate}</p>
            <h1>Good to see you, {displayName.split(" ")[0]}</h1>
            <p className="dashboard-subtitle">Here’s your glucose overview.</p>
          </div>
          <div className="dashboard-header-actions">
            <button className="add-reading-button" type="button" onClick={() => { setSuccessMessage(null); setIsAddReadingOpen(true); }}>
              <span aria-hidden="true">＋</span> Add Reading
            </button>
            <div className="header-profile" aria-label={`Signed in as ${displayName}`}>
              <span className="user-avatar large" aria-hidden="true">{initials(displayName)}</span>
              <span><strong>{displayName}</strong><small>{user?.email}</small></span>
            </div>
          </div>
        </header>

        {successMessage && (
          <div className="reading-success-toast" role="status" aria-live="polite">
            <span aria-hidden="true">✓</span>{successMessage}
            <button type="button" onClick={() => setSuccessMessage(null)} aria-label="Dismiss message">×</button>
          </div>
        )}

        <section className="summary-section" aria-labelledby="summary-title">
          <div className="section-heading">
            <div><p className="eyebrow">AT A GLANCE</p><h2 id="summary-title">Your summary</h2></div>
            <span className="period-label">Last {range === "7d" ? "7" : "30"} days</span>
          </div>

          {summaryError ? (
            <ErrorNotice message={summaryError} onRetry={retrySummary} />
          ) : (
            <div className="stat-grid">
              {summaryLoading ? (
                Array.from({ length: 4 }, (_, index) => <LoadingBlock className="stat-skeleton" key={index} />)
              ) : (
                <>
                  <StatCard label="Average glucose" value={formatGlucose(summary?.averageGlucose)} caption={summary?.totalReadings ? `Across ${summary.totalReadings} readings` : "No readings in this period"} tone="green" />
                  <StatCard label="Total readings" value={String(summary?.totalReadings ?? 0)} caption={summary?.totalReadings ? "In the selected period" : "Start by adding a reading"} tone="blue" />
                  <StatCard label="Highest reading" value={formatGlucose(summary?.highestReading?.value)} caption={summary?.highestReading ? formatCalendarDate(summary.highestReading.date) : "No reading recorded"} tone="orange" />
                  <StatCard label="Lowest reading" value={formatGlucose(summary?.lowestReading?.value)} caption={summary?.lowestReading ? formatCalendarDate(summary.lowestReading.date) : "No reading recorded"} tone="purple" />
                </>
              )}
            </div>
          )}
        </section>

        <section className="dashboard-panel trend-panel" aria-labelledby="trend-title">
          <div className="panel-heading trend-heading">
            <div><p className="eyebrow">YOUR PATTERN</p><h2 id="trend-title">Glucose trend</h2></div>
            <div className="chart-controls">
              <span className="chart-legend"><i aria-hidden="true" /> Daily average</span>
              <div className="range-switch" aria-label="Trend date range">
                {(["7d", "30d"] as const).map((option) => (
                  <button key={option} type="button" aria-pressed={range === option} className={range === option ? "selected" : ""} onClick={() => selectRange(option)}>
                    {option === "7d" ? "7 days" : "30 days"}
                  </button>
                ))}
              </div>
            </div>
          </div>
          {summaryError ? (
            <div className="panel-error">Trend unavailable until the summary loads.</div>
          ) : summaryLoading ? (
            <LoadingBlock className="chart-skeleton" />
          ) : (
            <TrendChart data={summary?.dailyAverages ?? []} />
          )}
        </section>

        <div className="dashboard-lower-grid">
          <section className="dashboard-panel slot-panel" aria-labelledby="slots-title">
            <div className="panel-heading">
              <div><p className="eyebrow">BY TIME OF DAY</p><h2 id="slots-title">Slot averages</h2></div>
            </div>
            {summaryError ? (
              <div className="panel-error">Slot averages unavailable until the summary loads.</div>
            ) : summaryLoading ? (
              <div className="slot-skeleton-list">{Array.from({ length: 4 }, (_, index) => <LoadingBlock className="slot-skeleton" key={index} />)}</div>
            ) : (
              <div className="slot-list">
                <p className="slot-scale-note">Bar length is relative to the highest slot average shown.</p>
                {slotAverages.map(({ slot, averageGlucose }) => (
                  <div className="slot-row" key={slot}>
                    <div className="slot-row-top">
                      <span className={`slot-icon ${slot.toLowerCase()}`} aria-hidden="true">{slot === "MORNING_FASTING" ? "☼" : slot === "AFTER_BREAKFAST" ? "◒" : slot === "AFTER_LUNCH" ? "◷" : "☾"}</span>
                      <span className="slot-name">{slotLabels[slot]}</span>
                      <strong>{averageGlucose === null ? "No data" : `${averageGlucose} mg/dL`}</strong>
                    </div>
                    <div className="slot-average-track" aria-hidden="true">
                      <span className={`slot-average-fill ${slot.toLowerCase()}`} style={{ width: averageGlucose === null || maxSlotAverage === 0 ? "0%" : `${(averageGlucose / maxSlotAverage) * 100}%` }} />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="dashboard-panel recent-panel" aria-labelledby="recent-title">
            <div className="panel-heading">
              <div><p className="eyebrow">YOUR LOG</p><h2 id="recent-title">Recent readings</h2></div>
            </div>
            {readingsError ? (
              <ErrorNotice message={readingsError} onRetry={retryReadings} />
            ) : readingsLoading ? (
              <div className="recent-skeleton-list">{Array.from({ length: 4 }, (_, index) => <LoadingBlock className="recent-skeleton" key={index} />)}</div>
            ) : recentReadings.length === 0 ? (
              <div className="list-empty"><span aria-hidden="true">＋</span><strong>No readings yet</strong><p>Your readings will show up here.</p></div>
            ) : (
              <div className="recent-table-wrap">
                <table className="recent-table">
                  <thead><tr><th scope="col">Date</th><th scope="col">Reading slot</th><th scope="col">Glucose</th></tr></thead>
                  <tbody>
                    {recentReadings.map((reading) => (
                      <tr key={reading.id}>
                        <td>{formatCalendarDate(reading.date)}</td>
                        <td><span className={`table-slot-dot ${reading.slot.toLowerCase()}`} aria-hidden="true" />{slotLabels[reading.slot]}</td>
                        <td><strong>{reading.value}</strong><span className="table-unit">mg/dL</span></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>

        <footer className="dashboard-footer">Sweety · Your readings, thoughtfully organized.</footer>
      </main>
      </div>
      {isAddReadingOpen && (
        <AddReadingModal
          onClose={() => setIsAddReadingOpen(false)}
          onCreated={handleReadingCreated}
        />
      )}
    </div>
  );
}
