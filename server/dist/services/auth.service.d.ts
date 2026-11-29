import type { LoginInput, RegisterInput } from "../validators/auth.validator.js";
export declare function registerUser(input: RegisterInput): Promise<{
    createdAt: Date;
    email: string;
    id: string;
    name: string;
}>;
export declare function loginUser(input: LoginInput): Promise<{
    createdAt: Date;
    email: string;
    id: string;
    name: string;
}>;
export declare function getCurrentUser(userId: string): Promise<{
    createdAt: Date;
    email: string;
    id: string;
    name: string;
}>;
//# sourceMappingURL=auth.service.d.ts.map