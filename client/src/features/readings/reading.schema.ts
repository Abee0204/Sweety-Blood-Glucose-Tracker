import { z } from "zod";

export const readingSlots = [
  "MORNING_FASTING",
  "AFTER_BREAKFAST",
  "AFTER_LUNCH",
  "AFTER_DINNER",
] as const;

function isCalendarDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;

  const [year, month, day] = value.split("-").map(Number);
  if (year === undefined || month === undefined || day === undefined || year < 1 || month < 1 || month > 12) {
    return false;
  }

  const leapYear = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
  const daysByMonth = [31, leapYear ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  const maxDay = daysByMonth[month - 1];
  return maxDay !== undefined && day >= 1 && day <= maxDay;
}

const dateSchema = z
  .string({ error: "Choose a reading date." })
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Use the YYYY-MM-DD date format.")
  .refine(isCalendarDate, "Enter a valid calendar date.")
  .refine(
    (date) => !isCalendarDate(date) || date <= new Date().toISOString().slice(0, 10),
    "Date cannot be in the future.",
  );

export const readingSchema = z.object({
  value: z
    .number({ error: "Enter a glucose value." })
    .int("Glucose value must be a whole number.")
    .min(40, "Value must be between 40 and 600 mg/dL.")
    .max(600, "Value must be between 40 and 600 mg/dL."),
  date: dateSchema,
  slot: z.enum(readingSlots, { error: "Select a reading time." }),
});

export type ReadingInput = z.infer<typeof readingSchema>;
