import type { RequestHandler } from "express";
import type { LoginInput, RegisterInput } from "../validators/auth.validator.js";
export declare const signup: RequestHandler<Record<string, never>, unknown, RegisterInput>;
export declare const login: RequestHandler<Record<string, never>, unknown, LoginInput>;
export declare const getMe: RequestHandler;
export declare const logout: RequestHandler;
//# sourceMappingURL=auth.controller.d.ts.map