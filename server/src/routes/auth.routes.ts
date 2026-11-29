import { Router } from "express";
import { login, signup } from "../controllers/auth.controller.js";
import { validateBody } from "../middleware/validate.middleware.js";
import { loginSchema, registerSchema } from "../validators/auth.validator.js";

const authRouter = Router();

authRouter.post("/signup", validateBody(registerSchema), signup);
authRouter.post("/login", validateBody(loginSchema), login);

export default authRouter;
