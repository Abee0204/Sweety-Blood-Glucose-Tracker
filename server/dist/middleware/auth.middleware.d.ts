import type { RequestHandler } from "express";
declare global {
    namespace Express {
        interface Request {
            userId?: string;
        }
    }
}
export declare const authenticate: RequestHandler;
//# sourceMappingURL=auth.middleware.d.ts.map