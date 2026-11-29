import { Router } from "express";
import {
  createReadingController,
  getAllReadingsController,
  getDailyReadingsController,
} from "../controllers/reading.controller.js";
import { authenticate } from "../middleware/auth.middleware.js";
import { validateBody, validateQuery } from "../middleware/validate.middleware.js";
import { createReadingSchema, dailyReadingsQuerySchema } from "../validators/reading.validator.js";

const readingRouter = Router();

readingRouter.post(
  "/",
  authenticate,
  validateBody(createReadingSchema),
  createReadingController,
);
readingRouter.get(
  "/daily",
  authenticate,
  validateQuery(dailyReadingsQuerySchema),
  getDailyReadingsController,
);
readingRouter.get("/", authenticate, getAllReadingsController);

export default readingRouter;
