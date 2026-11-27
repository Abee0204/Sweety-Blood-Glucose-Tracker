import dotenv from "dotenv";
import express, { type Request, type Response }  from "express";
import cors from "cors";

dotenv.config();

const app = express();

app.use(cors());
app.use(express.json());

app.get("/api/health" , (req:Request,res:Response) => {
    res.status(200).json({
        success: true,
        message: "server is running successfully",
    });
});

const PORT = process.env.port || 5000 ;

app.listen(PORT , () => {
    console.log(`Server running on ${PORT}`);
});