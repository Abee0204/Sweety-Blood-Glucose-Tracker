import "dotenv/config";
import cookieParser from "cookie-parser";
import cors from "cors";
import express, { type Request, type Response } from "express";
import authRouter from "./routes/auth.routes.js";
import readingRouter from "./routes/reading.routes.js";
import { errorHandler } from "./middleware/error.middleware.js";

const app = express();

const frontendOrigin = process.env.CLIENT_URL || "http://localhost:5173";

app.use(cors({ origin: frontendOrigin, credentials: true }));
app.use(express.json());
app.use(cookieParser());

app.use("/api/auth", authRouter);
app.use("/api/readings", readingRouter);

app.get("/api/health" , (req:Request,res:Response) => {
    res.status(200).json({
        success: true,
        message: "server is running successfully",
    });
});

app.use(errorHandler);

const PORT = process.env.PORT || 5000;

app.listen(PORT , () => {
    console.log(`Server running on ${PORT}`);
});
