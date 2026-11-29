import { type JwtPayload } from "jsonwebtoken";
export declare function assertJwtConfiguration(): void;
export declare function getJwtExpirySeconds(): number;
export declare function generateJwt(userId: string): string;
export declare function verifyJwt(token: string): JwtPayload | string;
//# sourceMappingURL=jwt.d.ts.map