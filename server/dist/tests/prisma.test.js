import prisma from "../config/prisma.js";
const testPrisma = async () => {
    try {
        // 1. Test database connection
        await prisma.$connect();
        console.log("Database connected successfully!");
        // 2. Create a test user
        const user = await prisma.user.create({
            data: {
                name: "Test User",
                email: `test${Date.now()}@example.com`,
                password: "temporary-test-hash",
            },
        });
        console.log("User created:", user);
        // 3. Retrieve the user
        const foundUser = await prisma.user.findUnique({
            where: {
                id: user.id,
            },
        });
        console.log("User retrieved:", foundUser);
        // 4. Delete the test user
        await prisma.user.delete({
            where: {
                id: user.id,
            },
        });
        console.log("Test user deleted successfully!");
    }
    catch (error) {
        console.error("Database test failed:", error);
    }
    finally {
        await prisma.$disconnect();
    }
};
testPrisma();
//# sourceMappingURL=prisma.test.js.map