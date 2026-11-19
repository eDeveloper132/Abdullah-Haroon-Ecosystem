import express, { type Request, type Response } from "express";
import { uploadData } from "../controllers/data.controller.js";

const router = express.Router();

router.post("/upload", uploadData);

export default router;