import { api } from "../../lib/api";
import type { ReadingInput } from "./reading.schema";
import type { GlucoseReading, ReadingSummary, SummaryRange } from "./readings.types";

interface ReadingsResponse {
  success: true;
  message: string;
  readings: GlucoseReading[];
}

interface SummaryResponse {
  success: true;
  message: string;
  range: SummaryRange;
  summary: ReadingSummary;
}

interface CreateReadingResponse {
  success: true;
  message: string;
  reading: GlucoseReading;
}

export async function createReading(input: ReadingInput): Promise<GlucoseReading> {
  const response = await api.post<CreateReadingResponse>("/api/readings", input);
  return response.data.reading;
}

export async function getReadings(signal?: AbortSignal): Promise<GlucoseReading[]> {
  const response = await api.get<ReadingsResponse>("/api/readings", { signal });
  return response.data.readings;
}

export async function getReadingSummary(
  range: SummaryRange,
  signal?: AbortSignal,
): Promise<ReadingSummary> {
  const response = await api.get<SummaryResponse>("/api/readings/summary", {
    params: { range },
    signal,
  });
  return response.data.summary;
}
