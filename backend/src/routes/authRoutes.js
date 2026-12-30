import { Router } from "express";
import { changePasswordHandler, login, logout, me } from "../controllers/authController.js";
import { authRequired } from "../middleware/authMiddleware.js";
import { passwordLimiter } from "../middleware/rateLimit.js";

const router = Router();

router.post("/login", passwordLimiter, login);
router.post("/change-password", authRequired, passwordLimiter, changePasswordHandler);
router.post("/logout", authRequired, logout);
router.get("/me", authRequired, me);

export default router;
