import bcrypt from "bcrypt";
import { Prisma } from "../generated/prisma/client.js";
import prisma from "../config/prisma.js";
import AppError from "../utils/AppError.js";
const BCRYPT_SALT_ROUNDS = 12;
const BCRYPT_MAX_BYTES = 72;
export async function registerUser(input) {
    if (Buffer.byteLength(input.password, "utf8") > BCRYPT_MAX_BYTES) {
        throw new AppError("Password cannot exceed 72 bytes", 400);
    }
    const existingUser = await prisma.user.findUnique({
        where: { email: input.email },
        select: { id: true },
    });
    if (existingUser) {
        throw new AppError("An account with this email already exists", 409);
    }
    const password = await bcrypt.hash(input.password, BCRYPT_SALT_ROUNDS);
    try {
        return await prisma.user.create({
            data: {
                name: input.name,
                email: input.email,
                password,
            },
            select: {
                id: true,
                name: true,
                email: true,
                createdAt: true,
            },
        });
    }
    catch (error) {
        if (error instanceof Prisma.PrismaClientKnownRequestError &&
            error.code === "P2002") {
            throw new AppError("An account with this email already exists", 409);
        }
        throw error;
    }
}
export async function loginUser(input) {
    const user = await prisma.user.findUnique({
        where: { email: input.email },
        select: {
            id: true,
            name: true,
            email: true,
            createdAt: true,
            password: true,
        },
    });
    if (!user || !(await bcrypt.compare(input.password, user.password))) {
        throw new AppError("Invalid email or password", 401);
    }
    const { password: _passwordHash, ...safeUser } = user;
    return safeUser;
}
export async function getCurrentUser(userId) {
    const user = await prisma.user.findUnique({
        where: { id: userId },
        select: {
            id: true,
            name: true,
            email: true,
            createdAt: true,
        },
    });
    if (!user) {
        throw new AppError("Authentication required", 401);
    }
    return user;
}
//# sourceMappingURL=auth.service.js.map