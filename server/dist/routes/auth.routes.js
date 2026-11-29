import { Router } from "express";
import { getMe, login, logout, signup } from "../controllers/auth.controller.js";
import { authenticate } from "../middleware/auth.middleware.js";
import { validateBody } from "../middleware/validate.middleware.js";
import { loginSchema, registerSchema } from "../validators/auth.validator.js";
const authRouter = Router();
authRouter.post("/signup", validateBody(registerSchema), signup);
authRouter.post("/login", validateBody(loginSchema), login);
authRouter.get("/me", authenticate, getMe);
authRouter.post("/logout", logout);
export default authRouter;
//# sourceMappingURL=auth.routes.js.map