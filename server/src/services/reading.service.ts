import { Prisma } from "../generated/prisma/client.js";
import { ReadingSlot } from "../generated/prisma/enums.js";
import prisma from "../config/prisma.js";
import AppError from "../utils/AppError.js";
import type { ReadingInput, UpdateReadingInput } from "../validators/reading.validator.js";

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

export async function getAllReadings(userId: string) {
  const readings = await prisma.glucoseReading.findMany({
    where: { userId },
    orderBy: { date: "desc" },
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
