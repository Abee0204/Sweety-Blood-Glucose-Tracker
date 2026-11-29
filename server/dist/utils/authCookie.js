import { getJwtExpirySeconds } from "./jwt.js";
const sameSiteValues = ["lax", "strict", "none"];
function getCookieSameSite() {
    const configured = process.env.COOKIE_SAME_SITE?.toLowerCase();
    if (configured && sameSiteValues.includes(configured)) {
        return configured;
    }
    return "lax";
}
export function getAuthCookieOptions() {
    const sameSite = getCookieSameSite();
    return {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production" || sameSite === "none",
        sameSite,
        path: "/",
        maxAge: getJwtExpirySeconds() * 1000,
    };
}
export function getAuthCookieClearOptions() {
    const { maxAge: _maxAge, expires: _expires, ...options } = getAuthCookieOptions();
    return options;
}
//# sourceMappingURL=authCookie.js.map