export type ReadingSlot =
  | "MORNING_FASTING"
  | "AFTER_BREAKFAST"
  | "AFTER_LUNCH"
  | "AFTER_DINNER";

export type SummaryRange = "7d" | "30d";

export interface GlucoseReading {
  id: string;
  userId: string;
  value: number;
  date: string;
  slot: ReadingSlot;
  createdAt: string;
  updatedAt: string;
}

export interface ReadingPagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}

export interface PaginatedReadings {
  readings: GlucoseReading[];
  pagination: ReadingPagination;
}

export interface DailyAverage {
  date: string;
  averageGlucose: number | null;
}

export interface SlotAverage {
  slot: ReadingSlot;
  averageGlucose: number | null;
}

export interface SummaryReading {
  value: number;
  date: string;
  slot: ReadingSlot;
}

export interface ReadingExtremum {
  value: number;
  date: string;
}

export interface ReadingSummary {
  totalReadings: number;
  averageGlucose: number | null;
  latestReading: SummaryReading | null;
  highestReading: ReadingExtremum | null;
  lowestReading: ReadingExtremum | null;
  dailyAverages: DailyAverage[];
  slotAverages: SlotAverage[];
}

export interface DailyReportReading {
  id: string;
  value: number;
  date: string;
  slot: ReadingSlot;
  createdAt: string;
}

export interface DailyReadingReport {
  date: string;
  totalReadings: number;
  highestReading: number | null;
  lowestReading: number | null;
  averageReading: number | null;
  readings: DailyReportReading[];
}

export interface PeriodReadingReport {
  startDate: string;
  endDate: string;
  totalReadings: number;
  highestReading: number | null;
  lowestReading: number | null;
  averageReading: number | null;
}

export interface ReadingReports {
  daily: DailyReadingReport;
  monthToDate: PeriodReadingReport;
  monthly: PeriodReadingReport;
}

export interface ReadingReportsResponse {
  success: true;
  message: string;
  reports: ReadingReports;
}
