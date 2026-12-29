import express from "express";
import { signupHandler, loginHandler, verifyEmailOtpHandler, resendVerificationHandler, getSessionStatusHandler, listUsersHandler, updateUserAccessHandler, } from "../controllers/auth.controller.js";
import { createActiveOperatorGuard, requireActiveOperator, requireRole, } from "../middleware/security.middleware.js";
const router = express.Router();
router.post("/signup", signupHandler);
router.post("/login", loginHandler);
router.post("/verify-email", verifyEmailOtpHandler);
router.post("/resend-verification", resendVerificationHandler);
router.get("/session", createActiveOperatorGuard({ requireRoleHeader: false }), getSessionStatusHandler);
router.get("/users", requireActiveOperator, requireRole("admin"), listUsersHandler);
router.patch("/users/:id", requireActiveOperator, requireRole("admin"), updateUserAccessHandler);
export default router;
//# sourceMappingURL=auth.route.js.map