import { Router } from "express";
import {
  createReadingController,
  deleteReadingController,
  getAllReadingsController,
  getDailyReadingsController,
  getReadingReportsController,
  getReadingSummaryController,
  updateReadingController,
} from "../controllers/reading.controller.js";
import { authenticate } from "../middleware/auth.middleware.js";
import { validateBody, validateParams, validateQuery } from "../middleware/validate.middleware.js";
import {
  createReadingSchema,
  dailyReadingsQuerySchema,
  readingIdParamsSchema,
  readingListQuerySchema,
  readingReportsQuerySchema,
  readingSummaryQuerySchema,
  updateReadingSchema,
} from "../validators/reading.validator.js";

const readingRouter = Router();

readingRouter.post(
  "/",
  authenticate,
  validateBody(createReadingSchema),
  createReadingController,
);
readingRouter.get(
  "/reports",
  authenticate,
  validateQuery(readingReportsQuerySchema),
  getReadingReportsController,
);
readingRouter.get(
  "/summary",
  authenticate,
  validateQuery(readingSummaryQuerySchema),
  getReadingSummaryController,
);
readingRouter.get(
  "/daily",
  authenticate,
  validateQuery(dailyReadingsQuerySchema),
  getDailyReadingsController,
);
readingRouter.get(
  "/",
  authenticate,
  validateQuery(readingListQuerySchema),
  getAllReadingsController,
);
readingRouter.patch(
  "/:id",
  authenticate,
  validateParams(readingIdParamsSchema),
  validateBody(updateReadingSchema),
  updateReadingController,
);
readingRouter.delete(
  "/:id",
  authenticate,
  validateParams(readingIdParamsSchema),
  deleteReadingController,
);

export default readingRouter;
