import express from "express";
import { signupHandler, loginHandler, verifyEmailOtpHandler, resendVerificationHandler, listUsersHandler, updateUserAccessHandler, } from "../controllers/auth.controller.js";
const router = express.Router();
router.post("/signup", signupHandler);
router.post("/login", loginHandler);
router.post("/verify-email", verifyEmailOtpHandler);
router.post("/resend-verification", resendVerificationHandler);
router.get("/users", listUsersHandler);
router.patch("/users/:id", updateUserAccessHandler);
export default router;
//# sourceMappingURL=auth.route.js.map