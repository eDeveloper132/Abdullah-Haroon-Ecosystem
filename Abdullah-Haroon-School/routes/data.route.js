import express, {} from "express";
import { uploadData } from "../controllers/data.controller.js";
const router = express.Router();
router.post("/upload", uploadData);
export default router;
//# sourceMappingURL=data.route.js.map