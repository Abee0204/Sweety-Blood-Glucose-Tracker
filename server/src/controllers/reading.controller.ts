import type { RequestHandler } from "express";
import {
  createReading,
  deleteReading,
  getAllReadings,
  getDailyReadings,
  getReadingReports,
  getReadingSummary,
  updateReading,
} from "../services/reading.service.js";
import type {
  ReadingInput,
  ReadingListQuery,
  ReadingReportsQuery,
  ReadingSummaryRange,
  UpdateReadingInput,
} from "../validators/reading.validator.js";
import {
  readingListQuerySchema,
  readingReportsQuerySchema,
  readingSummaryQuerySchema,
} from "../validators/reading.validator.js";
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

export const getAllReadingsController: RequestHandler = async (req, res, next) => {
  if (typeof req.userId !== "string" || req.userId.trim().length === 0) {
    next(new AppError("Authentication required", 401));
    return;
  }

  try {
    const pagination: ReadingListQuery = readingListQuerySchema.parse(req.query);
    const result = await getAllReadings(req.userId, pagination);
    res.status(200).json({
      success: true,
      message: "Readings retrieved successfully",
      ...result,
    });
  } catch (error) {
    next(error);
  }
};

export const getDailyReadingsController: RequestHandler = async (req, res, next) => {
  if (typeof req.userId !== "string" || req.userId.trim().length === 0) {
    next(new AppError("Authentication required", 401));
    return;
  }

  const date = req.query["date"];
  if (typeof date !== "string") {
    next(new AppError("Please provide a valid date", 400));
    return;
  }

  try {
    const readings = await getDailyReadings(req.userId, date);
    res.status(200).json({
      success: true,
      message: "Daily readings retrieved successfully",
      date,
      readings,
    });
  } catch (error) {
    next(error);
  }
};

export const getReadingReportsController: RequestHandler = async (req, res, next) => {
  if (typeof req.userId !== "string" || req.userId.trim().length === 0) {
    next(new AppError("Authentication required", 401));
    return;
  }

  try {
    const query: ReadingReportsQuery = readingReportsQuerySchema.parse(req.query);
    const reports = await getReadingReports(req.userId, query);
    res.status(200).json({
      success: true,
      message: "Reading reports retrieved successfully",
      reports,
    });
  } catch (error) {
    next(error);
  }
};

export const updateReadingController: RequestHandler<Record<string, string>, unknown, UpdateReadingInput> = async (req, res, next) => {
  if (typeof req.userId !== "string" || req.userId.trim().length === 0) {
    next(new AppError("Authentication required", 401));
    return;
  }

  const readingId = req.params["id"];
  if (typeof readingId !== "string") {
    next(new AppError("Invalid reading ID", 400));
    return;
  }

  try {
    const reading = await updateReading(readingId, req.userId, req.body);
    res.status(200).json({
      success: true,
      message: "Glucose reading updated successfully",
      reading,
    });
  } catch (error) {
    next(error);
  }
};

export const deleteReadingController: RequestHandler<Record<string, string>> = async (req, res, next) => {
  if (typeof req.userId !== "string" || req.userId.trim().length === 0) {
    next(new AppError("Authentication required", 401));
    return;
  }

  const readingId = req.params["id"];
  if (typeof readingId !== "string") {
    next(new AppError("Invalid reading ID", 400));
    return;
  }

  try {
    const deletedReading = await deleteReading(readingId, req.userId);
    res.status(200).json({
      success: true,
      message: "Glucose reading deleted successfully",
      id: deletedReading.id,
    });
  } catch (error) {
    next(error);
  }
};

export const getReadingSummaryController: RequestHandler = async (req, res, next) => {
  if (typeof req.userId !== "string" || req.userId.trim().length === 0) {
    next(new AppError("Authentication required", 401));
    return;
  }

  try {
    const parsedQuery = readingSummaryQuerySchema.parse(req.query);
    const range: ReadingSummaryRange = parsedQuery.range ?? "7d";
    const summary = await getReadingSummary(req.userId, range);
    res.status(200).json({
      success: true,
      message: "Reading summary retrieved successfully",
      range,
      summary,
    });
  } catch (error) {
    next(error);
  }
};
