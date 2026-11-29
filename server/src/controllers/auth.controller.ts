import type { RequestHandler } from "express";
import { getCurrentUser, loginUser, registerUser } from "../services/auth.service.js";
import type { LoginInput, RegisterInput } from "../validators/auth.validator.js";
import { assertJwtConfiguration, generateJwt } from "../utils/jwt.js";
import { getAuthCookieClearOptions, getAuthCookieOptions } from "../utils/authCookie.js";
import AppError from "../utils/AppError.js";

export const signup: RequestHandler<Record<string, never>, unknown, RegisterInput> = async (req, res, next) => {
  try {
    assertJwtConfiguration();
    const user = await registerUser(req.body);
    const token = generateJwt(user.id);
    res.cookie("token", token, getAuthCookieOptions());

    res.status(201).json({
      success: true,
      message: "Account created successfully",
      user,
    });
  } catch (error) {
    next(error);
  }
};

export const login: RequestHandler<Record<string, never>, unknown, LoginInput> = async (req, res, next) => {
  try {
    assertJwtConfiguration();
    const user = await loginUser(req.body);
    const token = generateJwt(user.id);

    res.cookie("token", token, getAuthCookieOptions());
    res.status(200).json({
      success: true,
      message: "Login successful",
      user,
    });
  } catch (error) {
    next(error);
  }
};

export const getMe: RequestHandler = async (req, res, next) => {
  if (typeof req.userId !== "string" || req.userId.trim().length === 0) {
    next(new AppError("Authentication required", 401));
    return;
  }

  try {
    const user = await getCurrentUser(req.userId);
    res.status(200).json({
      success: true,
      message: "Current user retrieved successfully",
      user,
    });
  } catch (error) {
    next(error);
  }
};

export const logout: RequestHandler = (_req, res) => {
  res.clearCookie("token", getAuthCookieClearOptions());
  res.status(200).json({
    success: true,
    message: "Logged out successfully",
  });
};
