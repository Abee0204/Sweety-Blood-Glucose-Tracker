import jwt, { type JwtPayload } from "jsonwebtoken";

const DEFAULT_JWT_EXPIRY = "1d";

function getSecret(): string {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error("JWT_SECRET is not configured");
  }
  return secret;
}

export function assertJwtConfiguration(): void {
  getSecret();
  getJwtExpirySeconds();
}

function getExpiry(): string {
  return process.env.JWT_EXPIRES_IN || DEFAULT_JWT_EXPIRY;
}

export function getJwtExpirySeconds(): number {
  const expiry = getExpiry();
  const match = /^(\d+)(s|m|h|d)$/.exec(expiry);
  if (!match) {
    throw new Error("JWT_EXPIRES_IN must be an integer followed by s, m, h, or d");
  }

  const amount = Number(match[1]);
  const multiplier = { s: 1, m: 60, h: 3_600, d: 86_400 }[match[2] as "s" | "m" | "h" | "d"];
  const seconds = amount * multiplier;
  if (!Number.isSafeInteger(seconds) || seconds <= 0) {
    throw new Error("JWT_EXPIRES_IN must be a positive, safe duration");
  }
  return seconds;
}

export function generateJwt(userId: string): string {
  const expiresIn = getJwtExpirySeconds();
  return jwt.sign({}, getSecret(), {
    subject: userId,
    expiresIn,
  });
}

export function verifyJwt(token: string): JwtPayload | string {
  return jwt.verify(token, getSecret(), { algorithms: ["HS256"] });
}
