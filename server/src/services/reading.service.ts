import { Prisma } from "../generated/prisma/client.js";
import { ReadingSlot } from "../generated/prisma/enums.js";
import prisma from "../config/prisma.js";
import AppError from "../utils/AppError.js";
import type {
  ReadingInput,
  ReadingListQuery,
  ReadingReportsQuery,
  ReadingSummaryRange,
  UpdateReadingInput,
} from "../validators/reading.validator.js";

const slotOrder: Record<ReadingSlot, number> = {
  [ReadingSlot.MORNING_FASTING]: 0,
  [ReadingSlot.AFTER_BREAKFAST]: 1,
  [ReadingSlot.AFTER_LUNCH]: 2,
  [ReadingSlot.AFTER_DINNER]: 3,
};

function sortReadings<T extends { date: Date; slot: ReadingSlot }>(readings: T[]): T[] {
  return readings.sort(
    (left, right) =>
      right.date.getTime() - left.date.getTime() || slotOrder[left.slot] - slotOrder[right.slot],
  );
}

export async function createReading(input: ReadingInput, userId: string) {
  const date = new Date(`${input.date}T00:00:00.000Z`);
  const existingReading = await prisma.glucoseReading.findUnique({
    where: {
      userId_date_slot: {
        userId,
        date,
        slot: input.slot,
      },
    },
    select: { id: true },
  });

  if (existingReading) {
    throw new AppError("A reading already exists for this date and slot", 409);
  }

  try {
    return await prisma.glucoseReading.create({
      data: {
        userId,
        value: input.value,
        date,
        slot: input.slot,
      },
      select: {
        id: true,
        userId: true,
        value: true,
        date: true,
        slot: true,
        createdAt: true,
        updatedAt: true,
      },
    });
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      throw new AppError("A reading already exists for this date and slot", 409);
    }
    throw error;
  }
}

export async function getAllReadings(userId: string, { page, limit, startDate, endDate }: ReadingListQuery) {
  const where: Prisma.GlucoseReadingWhereInput = {
    userId,
    ...(startDate !== undefined || endDate !== undefined
      ? {
          date: {
            ...(startDate !== undefined ? { gte: new Date(`${startDate}T00:00:00.000Z`) } : {}),
            ...(endDate !== undefined ? { lte: new Date(`${endDate}T00:00:00.000Z`) } : {}),
          },
        }
      : {}),
  };
  const skip = (page - 1) * limit;
  const [total, readings] = await prisma.$transaction([
    prisma.glucoseReading.count({ where }),
    prisma.glucoseReading.findMany({
      where,
      skip,
      take: limit,
      orderBy: [{ date: "desc" }, { createdAt: "desc" }, { id: "asc" }],
      select: {
        id: true,
        userId: true,
        value: true,
        date: true,
        slot: true,
        createdAt: true,
        updatedAt: true,
      },
    }),
  ]);
  const totalPages = Math.ceil(total / limit);

  return {
    readings,
    pagination: {
      page,
      limit,
      total,
      totalPages,
      hasNextPage: page < totalPages,
      hasPreviousPage: page > 1,
    },
  };
}

export async function getDailyReadings(userId: string, date: string) {
  const calendarDate = new Date(`${date}T00:00:00.000Z`);
  const readings = await prisma.glucoseReading.findMany({
    where: {
      userId,
      date: calendarDate,
    },
    select: {
      id: true,
      userId: true,
      value: true,
      date: true,
      slot: true,
      createdAt: true,
      updatedAt: true,
    },
  });

  return sortReadings(readings);
}

function roundNullableAverage(value: number | null): number | null {
  return value === null ? null : Math.round(value * 10) / 10;
}

function getPeriodMetrics(aggregate: {
  _count: { _all: number };
  _avg: { value: number | null };
  _max: { value: number | null };
  _min: { value: number | null };
}) {
  return {
    totalReadings: aggregate._count._all,
    highestReading: aggregate._max.value,
    lowestReading: aggregate._min.value,
    averageReading: roundNullableAverage(aggregate._avg.value),
  };
}

export async function getReadingReports(userId: string, { date }: ReadingReportsQuery) {
  const selectedDate = new Date(`${date}T00:00:00.000Z`);
  const year = selectedDate.getUTCFullYear();
  const month = selectedDate.getUTCMonth();
  const monthToDateStart = new Date(Date.UTC(year, month, 1));
  const previousMonthStart = new Date(Date.UTC(year, month - 1, 1));
  const previousMonthEnd = new Date(Date.UTC(year, month, 0));

  const dailyWhere = { userId, date: selectedDate };
  const monthToDateWhere = { userId, date: { gte: monthToDateStart, lte: selectedDate } };
  const previousMonthWhere = { userId, date: { gte: previousMonthStart, lte: previousMonthEnd } };

  const [dailyReadings, monthToDateAggregate, monthlyAggregate] = await prisma.$transaction([
    prisma.glucoseReading.findMany({
      where: dailyWhere,
      orderBy: [{ slot: "asc" }, { createdAt: "desc" }, { id: "asc" }],
      select: {
        id: true,
        value: true,
        date: true,
        slot: true,
        createdAt: true,
      },
    }),
    prisma.glucoseReading.aggregate({
      where: monthToDateWhere,
      _count: { _all: true },
      _avg: { value: true },
      _max: { value: true },
      _min: { value: true },
    }),
    prisma.glucoseReading.aggregate({
      where: previousMonthWhere,
      _count: { _all: true },
      _avg: { value: true },
      _max: { value: true },
      _min: { value: true },
    }),
  ]);

  const orderedDailyReadings = sortReadings(dailyReadings);
  const dailyValues = orderedDailyReadings.map(({ value }) => value);
  const dailyTotal = dailyValues.reduce((sum, value) => sum + value, 0);

  return {
    daily: {
      date,
      totalReadings: dailyValues.length,
      highestReading: dailyValues.length > 0 ? Math.max(...dailyValues) : null,
      lowestReading: dailyValues.length > 0 ? Math.min(...dailyValues) : null,
      averageReading: roundAverage(dailyTotal, dailyValues.length),
      readings: orderedDailyReadings.map((reading) => ({
        ...reading,
        date: dateToCalendarString(reading.date),
      })),
    },
    monthToDate: {
      startDate: dateToCalendarString(monthToDateStart),
      endDate: date,
      ...getPeriodMetrics(monthToDateAggregate),
    },
    monthly: {
      startDate: dateToCalendarString(previousMonthStart),
      endDate: dateToCalendarString(previousMonthEnd),
      ...getPeriodMetrics(monthlyAggregate),
    },
  };
}

export async function updateReading(id: string, userId: string, input: UpdateReadingInput) {
  const data = {
    ...(input.value !== undefined ? { value: input.value } : {}),
    ...(input.date !== undefined
      ? { date: new Date(`${input.date}T00:00:00.000Z`) }
      : {}),
    ...(input.slot !== undefined ? { slot: input.slot } : {}),
  };

  try {
    return await prisma.glucoseReading.update({
      where: { id, userId },
      data,
      select: {
        id: true,
        userId: true,
        value: true,
        date: true,
        slot: true,
        createdAt: true,
        updatedAt: true,
      },
    });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === "P2002") {
        throw new AppError("A reading already exists for this date and slot", 409);
      }
      if (error.code === "P2025") {
        throw new AppError("Glucose reading not found", 404);
      }
    }
    throw error;
  }
}

export async function deleteReading(id: string, userId: string) {
  try {
    return await prisma.glucoseReading.delete({
      where: { id, userId },
      select: { id: true },
    });
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2025"
    ) {
      throw new AppError("Glucose reading not found", 404);
    }
    throw error;
  }
}

function roundAverage(total: number, count: number): number | null {
  if (count === 0) {
    return null;
  }
  return Math.round((total / count) * 10) / 10;
}

function dateToCalendarString(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export async function getReadingSummary(userId: string, range: ReadingSummaryRange) {
  const dayCount = range === "7d" ? 7 : 30;
  const currentDate = new Date();
  const endDate = new Date(Date.UTC(
    currentDate.getUTCFullYear(),
    currentDate.getUTCMonth(),
    currentDate.getUTCDate(),
  ));
  const startDate = new Date(endDate);
  startDate.setUTCDate(startDate.getUTCDate() - (dayCount - 1));

  const readings = await prisma.glucoseReading.findMany({
    where: {
      userId,
      date: { gte: startDate, lte: endDate },
    },
    orderBy: [{ date: "desc" }, { slot: "desc" }],
    select: {
      value: true,
      date: true,
      slot: true,
    },
  });

  const dailyTotals = new Map<string, { total: number; count: number }>();
  for (let offset = 0; offset < dayCount; offset += 1) {
    const day = new Date(startDate);
    day.setUTCDate(day.getUTCDate() + offset);
    dailyTotals.set(dateToCalendarString(day), { total: 0, count: 0 });
  }

  const slotTotals: Record<ReadingSlot, { total: number; count: number }> = {
    [ReadingSlot.MORNING_FASTING]: { total: 0, count: 0 },
    [ReadingSlot.AFTER_BREAKFAST]: { total: 0, count: 0 },
    [ReadingSlot.AFTER_LUNCH]: { total: 0, count: 0 },
    [ReadingSlot.AFTER_DINNER]: { total: 0, count: 0 },
  };

  let totalValue = 0;
  let highest: { value: number; date: string } | null = null;
  let lowest: { value: number; date: string } | null = null;

  for (const reading of readings) {
    const date = dateToCalendarString(reading.date);
    const daily = dailyTotals.get(date);
    if (daily) {
      daily.total += reading.value;
      daily.count += 1;
    }

    slotTotals[reading.slot].total += reading.value;
    slotTotals[reading.slot].count += 1;
    totalValue += reading.value;

    if (highest === null || reading.value > highest.value) {
      highest = { value: reading.value, date };
    }
    if (lowest === null || reading.value < lowest.value) {
      lowest = { value: reading.value, date };
    }
  }

  const latest = readings[0];
  return {
    totalReadings: readings.length,
    averageGlucose: roundAverage(totalValue, readings.length),
    latestReading: latest
      ? { value: latest.value, date: dateToCalendarString(latest.date), slot: latest.slot }
      : null,
    highestReading: highest,
    lowestReading: lowest,
    dailyAverages: Array.from(dailyTotals, ([date, totals]) => ({
      date,
      averageGlucose: roundAverage(totals.total, totals.count),
    })),
    slotAverages: Object.values(ReadingSlot).map((slot) => ({
      slot,
      averageGlucose: roundAverage(slotTotals[slot].total, slotTotals[slot].count),
    })),
  };
}
