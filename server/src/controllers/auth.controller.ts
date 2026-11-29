import type { RequestHandler } from "express";
import { loginUser, registerUser } from "../services/auth.service.js";
import type { LoginInput, RegisterInput } from "../validators/auth.validator.js";
import { assertJwtConfiguration, generateJwt } from "../utils/jwt.js";
import { getAuthCookieOptions } from "../utils/authCookie.js";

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
