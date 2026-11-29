import { Prisma } from "../generated/prisma/client.js";
import prisma from "../config/prisma.js";
import AppError from "../utils/AppError.js";
import type { ReadingInput } from "../validators/reading.validator.js";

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
