import { JsonWebTokenError } from "jsonwebtoken";
import AppError from "../utils/AppError.js";
import { verifyJwt } from "../utils/jwt.js";
export const authenticate = (req, _res, next) => {
    const token = req.cookies?.token;
    if (typeof token !== "string" || token.length === 0) {
        next(new AppError("Authentication required", 401));
        return;
    }
    try {
        const payload = verifyJwt(token);
        if (typeof payload === "string" || typeof payload.sub !== "string" || payload.sub.trim().length === 0) {
            next(new AppError("Invalid authentication token", 401));
            return;
        }
        req.userId = payload.sub;
        next();
    }
    catch (error) {
        if (error instanceof JsonWebTokenError) {
            next(new AppError("Invalid or expired authentication token", 401));
            return;
        }
        next(error);
    }
};
//# sourceMappingURL=auth.middleware.js.map