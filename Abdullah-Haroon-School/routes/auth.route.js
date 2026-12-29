import express from "express";
import { signupHandler, loginHandler, listUsersHandler, updateUserAccessHandler, } from "../controllers/auth.controller.js";
const router = express.Router();
router.post("/signup", signupHandler);
router.post("/login", loginHandler);
router.get("/users", listUsersHandler);
router.patch("/users/:id", updateUserAccessHandler);
export default router;
//# sourceMappingURL=auth.route.js.map