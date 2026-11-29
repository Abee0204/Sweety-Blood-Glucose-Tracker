import type { RequestHandler } from "express";
import { createReading } from "../services/reading.service.js";
import type { ReadingInput } from "../validators/reading.validator.js";
import AppError from "../utils/AppError.js";

export const createReadingController: RequestHandler<Record<string, never>, unknown, ReadingInput> = async (req, res, next) => {
  if (typeof req.userId !== "string" || req.userId.trim().length === 0) {
    next(new AppError("Authentication required", 401));
    return;
  }

  try {
    const reading = await createReading(req.body, req.userId);
    res.status(201).json({
      success: true,
      message: "Glucose reading created successfully",
      reading,
    });
  } catch (error) {
    next(error);
  }
};
