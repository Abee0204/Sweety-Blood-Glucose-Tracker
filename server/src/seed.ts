import bcrypt from "bcrypt";
import { ReadingSlot } from "./generated/prisma/enums.js";
import prisma from "./config/prisma.js";

const DEMO_NAME = "Sweety Demo User";
const DEMO_EMAIL = "demo@sweety.example.com";
const DEMO_PASSWORD = "SweetyDemo123!";
const SALT_ROUNDS = 12;
const DAY_IN_MILLISECONDS = 24 * 60 * 60 * 1000;

if (process.env.NODE_ENV === "production") {
  throw new Error("The demo seed cannot run when NODE_ENV is production");
}

const sampleValues = [
  { daysAgo: 0, slot: ReadingSlot.MORNING_FASTING, value: 101 },
  { daysAgo: 0, slot: ReadingSlot.AFTER_BREAKFAST, value: 142 },
  { daysAgo: 0, slot: ReadingSlot.AFTER_LUNCH, value: 128 },
  { daysAgo: 0, slot: ReadingSlot.AFTER_DINNER, value: 119 },
  { daysAgo: 1, slot: ReadingSlot.MORNING_FASTING, value: 96 },
  { daysAgo: 1, slot: ReadingSlot.AFTER_BREAKFAST, value: 136 },
  { daysAgo: 1, slot: ReadingSlot.AFTER_DINNER, value: 124 },
  { daysAgo: 2, slot: ReadingSlot.MORNING_FASTING, value: 108 },
  { daysAgo: 2, slot: ReadingSlot.AFTER_BREAKFAST, value: 151 },
  { daysAgo: 2, slot: ReadingSlot.AFTER_LUNCH, value: 133 },
  { daysAgo: 2, slot: ReadingSlot.AFTER_DINNER, value: 127 },
  { daysAgo: 3, slot: ReadingSlot.MORNING_FASTING, value: 93 },
  { daysAgo: 3, slot: ReadingSlot.AFTER_LUNCH, value: 139 },
  { daysAgo: 4, slot: ReadingSlot.MORNING_FASTING, value: 105 },
  { daysAgo: 4, slot: ReadingSlot.AFTER_BREAKFAST, value: 147 },
  { daysAgo: 4, slot: ReadingSlot.AFTER_DINNER, value: 121 },
  { daysAgo: 5, slot: ReadingSlot.MORNING_FASTING, value: 99 },
  { daysAgo: 5, slot: ReadingSlot.AFTER_LUNCH, value: 131 },
  { daysAgo: 6, slot: ReadingSlot.MORNING_FASTING, value: 103 },
  { daysAgo: 6, slot: ReadingSlot.AFTER_BREAKFAST, value: 144 },
  { daysAgo: 6, slot: ReadingSlot.AFTER_LUNCH, value: 126 },
  { daysAgo: 6, slot: ReadingSlot.AFTER_DINNER, value: 117 },
] as const;

async function seed(): Promise<void> {
  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, SALT_ROUNDS);
  const user = await prisma.user.upsert({
    where: { email: DEMO_EMAIL },
    // Leave an existing account's profile and password intact on repeated or colliding runs.
    update: {},
    create: {
      name: DEMO_NAME,
      email: DEMO_EMAIL,
      password: passwordHash,
    },
    select: { id: true },
  });

  const now = new Date();
  const todayUtc = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  await prisma.glucoseReading.createMany({
    data: sampleValues.map(({ daysAgo, slot, value }) => ({
      userId: user.id,
      date: new Date(todayUtc - daysAgo * DAY_IN_MILLISECONDS),
      slot,
      value,
    })),
    skipDuplicates: true,
  });

  console.log(`Seed complete for ${DEMO_EMAIL}; existing readings were preserved.`);
}

try {
  await seed();
} finally {
  await prisma.$disconnect();
}
