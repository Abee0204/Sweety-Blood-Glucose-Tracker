import { Router } from "express";
import { createReadingController } from "../controllers/reading.controller.js";
import { authenticate } from "../middleware/auth.middleware.js";
import { validateBody } from "../middleware/validate.middleware.js";
import { createReadingSchema } from "../validators/reading.validator.js";

const readingRouter = Router();

readingRouter.post(
  "/",
  authenticate,
  validateBody(createReadingSchema),
  createReadingController,
);

export default readingRouter;
