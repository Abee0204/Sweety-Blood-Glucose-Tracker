import { ZodError } from "zod";
import AppError from "../utils/AppError.js";
export const errorHandler = (error, _req, res, _next) => {
    if (error instanceof AppError) {
        res.status(error.statusCode).json({
            success: false,
            message: error.message,
        });
        return;
    }
    if (error instanceof ZodError) {
        res.status(400).json({
            success: false,
            message: "Invalid input",
            errors: error.issues.map(({ path, message }) => ({ path: path.join("."), message })),
        });
        return;
    }
    const statusCode = typeof error === "object" && error !== null && "status" in error &&
        (error.status === 400 || error.status === 413)
        ? error.status
        : 500;
    const message = statusCode === 400 ? "Invalid request body" : statusCode === 413 ? "Request body is too large" : "Internal server error";
    if (statusCode === 500 && process.env.NODE_ENV !== "production") {
        console.error("Unexpected request error:", error);
    }
    res.status(statusCode).json({ success: false, message });
};
//# sourceMappingURL=error.middleware.js.map