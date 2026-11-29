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
