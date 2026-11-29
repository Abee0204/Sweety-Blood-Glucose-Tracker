import type { CookieOptions } from "express";
import { getJwtExpirySeconds } from "./jwt.js";

const sameSiteValues = ["lax", "strict", "none"] as const;

function getCookieSameSite(): (typeof sameSiteValues)[number] {
  const configured = process.env.COOKIE_SAME_SITE?.toLowerCase();
  if (configured && sameSiteValues.includes(configured as (typeof sameSiteValues)[number])) {
    return configured as (typeof sameSiteValues)[number];
  }
  return "lax";
}

export function getAuthCookieOptions(): CookieOptions {
  const sameSite = getCookieSameSite();
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production" || sameSite === "none",
    sameSite,
    path: "/",
    maxAge: getJwtExpirySeconds() * 1000,
  };
}

export function getAuthCookieClearOptions(): CookieOptions {
  const { maxAge: _maxAge, expires: _expires, ...options } = getAuthCookieOptions();
  return options;
}
