import { api } from "../../lib/api";
import type { ReadingInput } from "./reading.schema";
import type {
  GlucoseReading,
  PaginatedReadings,
  ReadingReports,
  ReadingReportsResponse,
  ReadingSummary,
  SummaryRange,
} from "./readings.types";

interface ReadingsResponse extends PaginatedReadings {
  success: true;
  message: string;
}

interface DailyReadingsResponse {
  success: true;
  message: string;
  date: string;
  readings: GlucoseReading[];
}

export interface ReadingPageParams {
  page?: number;
  limit?: number;
  startDate?: string;
  endDate?: string;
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

export async function getReadings(
  params: ReadingPageParams = { page: 1, limit: 20 },
  signal?: AbortSignal,
): Promise<PaginatedReadings> {
  const response = await api.get<ReadingsResponse>("/api/readings", { params, signal });
  return {
    readings: response.data.readings,
    pagination: response.data.pagination,
  };
}

export async function getAllReadings(signal?: AbortSignal): Promise<GlucoseReading[]> {
  const pageSize = 100;
  const firstPage = await getReadings({ page: 1, limit: pageSize }, signal);
  const readings = [...firstPage.readings];
  const batchSize = 4;

  for (let firstPageNumber = 2; firstPageNumber <= firstPage.pagination.totalPages; firstPageNumber += batchSize) {
    const pageNumbers = Array.from(
      { length: Math.min(batchSize, firstPage.pagination.totalPages - firstPageNumber + 1) },
      (_, index) => firstPageNumber + index,
    );
    const pages = await Promise.all(
      pageNumbers.map((page) => getReadings({ page, limit: pageSize }, signal)),
    );
    readings.push(...pages.flatMap((page) => page.readings));
  }

  return readings;
}

export async function getDailyReadings(
  date: string,
  signal?: AbortSignal,
): Promise<GlucoseReading[]> {
  const response = await api.get<DailyReadingsResponse>("/api/readings/daily", {
    params: { date },
    signal,
  });
  return response.data.readings;
}

export async function getMonthlyReadings(
  month: string,
  signal?: AbortSignal,
): Promise<GlucoseReading[]> {
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) {
    throw new Error("Month must use YYYY-MM format.");
  }

  const [year, monthNumber] = month.split("-").map(Number);
  if (year === undefined || monthNumber === undefined) {
    throw new Error("Month must use YYYY-MM format.");
  }

  const currentDate = new Date();
  const currentMonth = currentDate.toISOString().slice(0, 7);
  if (month > currentMonth) {
    throw new Error("Future months cannot be loaded.");
  }

  const calendarDays = new Date(Date.UTC(year, monthNumber, 0)).getUTCDate();
  const lastDay = month === currentMonth ? currentDate.getUTCDate() : calendarDays;
  const startDate = `${month}-01`;
  const endDate = `${month}-${String(lastDay).padStart(2, "0")}`;
  const pageSize = 100;
  const firstPage = await getReadings({
    page: 1,
    limit: pageSize,
    startDate,
    endDate,
  }, signal);
  const readings = [...firstPage.readings];

  for (let page = 2; page <= firstPage.pagination.totalPages; page += 1) {
    const result = await getReadings({
      page,
      limit: pageSize,
      startDate,
      endDate,
    }, signal);
    readings.push(...result.readings);
  }

  return readings.sort((left, right) => {
    const dateOrder = left.date.slice(0, 10).localeCompare(right.date.slice(0, 10));
    if (dateOrder !== 0) return dateOrder;
    const slotOrder = ["MORNING_FASTING", "AFTER_BREAKFAST", "AFTER_LUNCH", "AFTER_DINNER"];
    return slotOrder.indexOf(left.slot) - slotOrder.indexOf(right.slot);
  });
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

export async function getReadingReports(
  date: string,
  signal?: AbortSignal,
): Promise<ReadingReports> {
  const response = await api.get<ReadingReportsResponse>("/api/readings/reports", {
    params: { date },
    signal,
  });
  return response.data.reports;
}
