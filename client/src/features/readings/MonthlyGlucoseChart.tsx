import { useEffect, useMemo, useState } from "react";
import type { GlucoseReading, ReadingSlot } from "./readings.types";

const slotLabels: Record<ReadingSlot, string> = {
  MORNING_FASTING: "Morning fasting",
  AFTER_BREAKFAST: "After breakfast",
  AFTER_LUNCH: "After lunch",
  AFTER_DINNER: "After dinner",
};

const readingSlotOrder: ReadingSlot[] = [
  "MORNING_FASTING",
  "AFTER_BREAKFAST",
  "AFTER_LUNCH",
  "AFTER_DINNER",
];

const slotColors: Record<ReadingSlot, string> = {
  MORNING_FASTING: "#438c62",
  AFTER_BREAKFAST: "#806ab7",
  AFTER_LUNCH: "#4a8daa",
  AFTER_DINNER: "#cc8a52",
};

function formatFullDate(value: string): string {
  const date = new Date(`${value.slice(0, 10)}T00:00:00.000Z`);
  return new Intl.DateTimeFormat(undefined, {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);
}

function formatAxisDate(month: string, day: number): string {
  const calendarDate = `${month}-${String(day).padStart(2, "0")}`;
  const date = new Date(`${calendarDate}T00:00:00.000Z`);
  return new Intl.DateTimeFormat(undefined, {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  }).format(date);
}

function getDaysToDisplay(month: string): number {
  const [year, monthNumber] = month.split("-").map(Number);
  if (year === undefined || monthNumber === undefined) return 1;
  const lastCalendarDay = new Date(Date.UTC(year, monthNumber, 0)).getUTCDate();
  return month === new Date().toISOString().slice(0, 7)
    ? Math.min(new Date().getUTCDate(), lastCalendarDay)
    : lastCalendarDay;
}

export default function MonthlyGlucoseChart({
  month,
  readings,
}: {
  month: string;
  readings: GlucoseReading[];
}) {
  const [isNarrow, setIsNarrow] = useState(() => window.matchMedia("(max-width: 560px)").matches);
  const [activeReadingId, setActiveReadingId] = useState<string | null>(null);

  useEffect(() => {
    const mediaQuery = window.matchMedia("(max-width: 560px)");
    const updateLayout = () => setIsNarrow(mediaQuery.matches);
    mediaQuery.addEventListener("change", updateLayout);
    return () => mediaQuery.removeEventListener("change", updateLayout);
  }, []);

  const orderedReadings = useMemo(() => [...readings].sort((left, right) => {
    const dateOrder = left.date.slice(0, 10).localeCompare(right.date.slice(0, 10));
    if (dateOrder !== 0) return dateOrder;
    return readingSlotOrder.indexOf(left.slot) - readingSlotOrder.indexOf(right.slot);
  }), [readings]);

  const activeReading = orderedReadings.find((reading) => reading.id === activeReadingId) ?? null;

  if (orderedReadings.length === 0) {
    return <div className="monthly-chart-empty">No readings recorded for this month yet.</div>;
  }

  const width = isNarrow ? 420 : 820;
  const height = 330;
  const left = isNarrow ? 48 : 60;
  const right = isNarrow ? 12 : 22;
  const top = 20;
  const bottom = 52;
  const plotWidth = width - left - right;
  const plotHeight = height - top - bottom;
  const dayCount = getDaysToDisplay(month);
  const values = orderedReadings.map((reading) => reading.value);
  const minimum = Math.min(...values);
  const maximum = Math.max(...values);
  const padding = Math.max((maximum - minimum) * 0.15, 8);
  const lowerBound = Math.max(0, minimum - padding);
  const upperBound = maximum + padding;
  const valueRange = upperBound - lowerBound || 1;
  const points = orderedReadings.map((reading) => {
    const day = Number(reading.date.slice(8, 10));
    return {
      reading,
      x: left + ((day - 1) / Math.max(dayCount - 1, 1)) * plotWidth,
      y: top + ((upperBound - reading.value) / valueRange) * plotHeight,
    };
  });
  const linePath = points.map(({ x, y }, index) => `${index === 0 ? "M" : "L"} ${x} ${y}`).join(" ");
  const yTicks = Array.from({ length: 5 }, (_, index) => upperBound - (valueRange * index) / 4);
  const tickDays = isNarrow
    ? [1, Math.ceil(dayCount / 2), dayCount]
    : [1, 8, 15, 22, dayCount];
  const uniqueTickDays = [...new Set(tickDays)].filter((day) => day >= 1 && day <= dayCount);

  return (
    <div className="monthly-chart-wrap">
      <svg
        className="monthly-glucose-chart"
        viewBox={`0 0 ${width} ${height}`}
        role="group"
        aria-label={`Glucose readings for ${month}`}
      >
        <text className="monthly-chart-axis-title" transform={`translate(15 ${top + plotHeight / 2}) rotate(-90)`} textAnchor="middle">
          Glucose · mg/dL
        </text>
        {yTicks.map((tick, index) => {
          const y = top + (plotHeight * index) / 4;
          return (
            <g key={index}>
              <line className="chart-gridline" x1={left} y1={y} x2={width - right} y2={y} />
              <text className="chart-axis-label" x={left - 10} y={y + 4} textAnchor="end">{Math.round(tick)}</text>
            </g>
          );
        })}
        <path className="monthly-chart-line" d={linePath} />
        {points.map(({ reading, x, y }) => (
          <circle
            key={reading.id}
            className="monthly-chart-point"
            cx={x}
            cy={y}
            r={activeReadingId === reading.id ? 8 : 6}
            fill={slotColors[reading.slot]}
            tabIndex={0}
            aria-label={`${formatFullDate(reading.date)}, ${slotLabels[reading.slot]}, ${reading.value} mg/dL`}
            onPointerEnter={() => setActiveReadingId(reading.id)}
            onPointerLeave={(event) => {
              if (event.pointerType !== "touch") setActiveReadingId(null);
            }}
            onFocus={() => setActiveReadingId(reading.id)}
            onBlur={() => setActiveReadingId(null)}
            onClick={() => setActiveReadingId(reading.id)}
          >
            <title>{`${formatFullDate(reading.date)} · ${slotLabels[reading.slot]} · ${reading.value} mg/dL`}</title>
          </circle>
        ))}
        {uniqueTickDays.map((day) => {
          const x = left + ((day - 1) / Math.max(dayCount - 1, 1)) * plotWidth;
          return (
            <text key={day} className="chart-axis-label chart-date-label" x={x} y={height - 12} textAnchor="middle">
              {formatAxisDate(month, day)}
            </text>
          );
        })}
      </svg>
      <div className="monthly-chart-tooltip" role="status" aria-live="polite">
        {activeReading ? (
          <><strong>{formatFullDate(activeReading.date)}</strong><span>{slotLabels[activeReading.slot]} · {activeReading.value} mg/dL</span></>
        ) : <span>Focus or select a point to view its reading details.</span>}
      </div>
      <ul className="monthly-chart-legend" aria-label="Reading slot legend">
        {readingSlotOrder.map((slot) => (
          <li key={slot}><span style={{ backgroundColor: slotColors[slot] }} aria-hidden="true" />{slotLabels[slot]}</li>
        ))}
      </ul>
    </div>
  );
}
