import jwt, {} from "jsonwebtoken";
const DEFAULT_JWT_EXPIRY = "1d";
function getSecret() {
    const secret = process.env.JWT_SECRET;
    if (!secret) {
        throw new Error("JWT_SECRET is not configured");
    }
    return secret;
}
export function assertJwtConfiguration() {
    getSecret();
    getJwtExpirySeconds();
}
function getExpiry() {
    return process.env.JWT_EXPIRES_IN || DEFAULT_JWT_EXPIRY;
}
export function getJwtExpirySeconds() {
    const expiry = getExpiry();
    const match = /^(\d+)(s|m|h|d)$/.exec(expiry);
    if (!match) {
        throw new Error("JWT_EXPIRES_IN must be an integer followed by s, m, h, or d");
    }
    const amount = Number(match[1]);
    const multiplier = { s: 1, m: 60, h: 3600, d: 86400 }[match[2]];
    const seconds = amount * multiplier;
    if (!Number.isSafeInteger(seconds) || seconds <= 0) {
        throw new Error("JWT_EXPIRES_IN must be a positive, safe duration");
    }
    return seconds;
}
export function generateJwt(userId) {
    const expiresIn = getJwtExpirySeconds();
    return jwt.sign({}, getSecret(), {
        subject: userId,
        expiresIn,
    });
}
export function verifyJwt(token) {
    return jwt.verify(token, getSecret(), { algorithms: ["HS256"] });
}
//# sourceMappingURL=jwt.js.map