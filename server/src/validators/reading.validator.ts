import { z } from "zod";
import { ReadingSlot } from "../generated/prisma/enums.js";

const glucoseValueSchema = z
  .number({ error: "Please enter a glucose value." })
  .int({ error: "Glucose value must be a whole number." })
  .min(40, "Value must be between 40 and 600 mg/dl.")
  .max(600, "Value must be between 40 and 600 mg/dl.");

function isCalendarDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }

  const [year, month, day] = value.split("-").map(Number);
  if (year === undefined || month === undefined || day === undefined || year < 1 || month < 1 || month > 12) {
    return false;
  }

  const isLeapYear = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
  const daysInMonth = [31, isLeapYear ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  const maximumDay = daysInMonth[month - 1];
  return maximumDay !== undefined && day >= 1 && day <= maximumDay;
}

const readingDateSchema = z
  .string({ error: "Please enter a date." })
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Date must use YYYY-MM-DD format.")
  .refine(isCalendarDate, "Please enter a valid calendar date.")
  .refine(
    (value) => !isCalendarDate(value) || value <= new Date().toISOString().slice(0, 10),
    "Date cannot be in the future.",
  );

const readingSlotSchema = z.enum(ReadingSlot, {
  error: "Please select a valid reading slot.",
});

export const createReadingSchema = z.object({
  value: glucoseValueSchema,
  date: readingDateSchema,
  slot: readingSlotSchema,
});

export const dailyReadingsQuerySchema = z.object({
  date: readingDateSchema,
});

export const readingReportsQuerySchema = z.object({
  date: readingDateSchema
    .optional()
    .transform((date) => date ?? new Date().toISOString().slice(0, 10)),
}).strict();

const positiveQueryInteger = (field: string) =>
  z
    .string({ error: `${field} must be a positive integer.` })
    .regex(/^\d+$/, `${field} must be a positive integer.`)
    .transform(Number)
    .pipe(
      z.number()
        .int(`${field} must be a positive integer.`)
        .positive(`${field} must be a positive integer.`)
        .refine(Number.isSafeInteger, `${field} must be a positive integer.`),
    );

export const readingListQuerySchema = z.object({
  page: positiveQueryInteger("Page").optional().transform((page) => page ?? 1),
  limit: positiveQueryInteger("Limit")
    .pipe(z.number().max(100, "Limit cannot exceed 100."))
    .optional()
    .transform((limit) => limit ?? 20),
  startDate: readingDateSchema.optional(),
  endDate: readingDateSchema.optional(),
}).superRefine(({ page, limit, startDate, endDate }, context) => {
  if (!Number.isSafeInteger((page - 1) * limit)) {
    context.addIssue({
      code: "custom",
      path: ["page"],
      message: "Page is too large.",
    });
  }

  if (startDate !== undefined && endDate !== undefined && startDate > endDate) {
    context.addIssue({
      code: "custom",
      path: ["startDate"],
      message: "Start date cannot be after end date.",
    });
  }
});

export const readingIdParamsSchema = z.object({
  id: z.string().uuid("Invalid reading ID."),
});

export const readingSummaryQuerySchema = z.object({
  range: z.enum(["7d", "30d"]).optional(),
});

export const updateReadingSchema = createReadingSchema
  .partial()
  .refine(
    (input) => Object.values(input).some((value) => value !== undefined),
    "At least one field must be provided for update.",
  );

export type ReadingInput = z.infer<typeof createReadingSchema>;
export type UpdateReadingInput = z.infer<typeof updateReadingSchema>;
export type DailyReadingsQuery = z.infer<typeof dailyReadingsQuerySchema>;
export type ReadingReportsQuery = z.infer<typeof readingReportsQuerySchema>;
export type ReadingListQuery = z.infer<typeof readingListQuerySchema>;
export type ReadingSummaryRange = NonNullable<z.infer<typeof readingSummaryQuerySchema>["range"]>;
