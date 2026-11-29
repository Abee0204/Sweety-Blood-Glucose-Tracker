import { Router } from "express";
import { changePassword, getMe, login, logout, signup, updateMe } from "../controllers/auth.controller.js";
import { authenticate } from "../middleware/auth.middleware.js";
import { validateBody } from "../middleware/validate.middleware.js";
import {
  changePasswordSchema,
  loginSchema,
  registerSchema,
  updateProfileSchema,
} from "../validators/auth.validator.js";

const authRouter = Router();

authRouter.post("/signup", validateBody(registerSchema), signup);
authRouter.post("/login", validateBody(loginSchema), login);
authRouter.get("/me", authenticate, getMe);
authRouter.patch("/me", authenticate, validateBody(updateProfileSchema), updateMe);
authRouter.patch("/password", authenticate, validateBody(changePasswordSchema), changePassword);
authRouter.post("/logout", logout);

export default authRouter;
