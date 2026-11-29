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

interface UpdateReadingResponse {
  success: true;
  message: string;
  reading: GlucoseReading;
}

interface DeleteReadingResponse {
  success: true;
  message: string;
  id: string;
}

export async function createReading(input: ReadingInput): Promise<GlucoseReading> {
  const response = await api.post<CreateReadingResponse>("/api/readings", input);
  return response.data.reading;
}

export async function updateReading(
  id: string,
  payload: Partial<ReadingInput>,
): Promise<GlucoseReading> {
  const response = await api.patch<UpdateReadingResponse>(`/api/readings/${encodeURIComponent(id)}`, payload);
  return response.data.reading;
}

export async function deleteReading(id: string): Promise<DeleteReadingResponse> {
  const response = await api.delete<DeleteReadingResponse>(`/api/readings/${encodeURIComponent(id)}`);
  return response.data;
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
