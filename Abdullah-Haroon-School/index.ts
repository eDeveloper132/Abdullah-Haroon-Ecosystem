import express, { type Request, type Response } from "express";
import cors from "cors";
import bodyParser from "body-parser";
import chalk from "chalk";
import uploadDataRouter from "./routes/data.route.js";
import uploadFeeRouter from "./routes/fee.route.js";
import voucherRouter from "./routes/voucher.route.js";
import auditRouter from "./routes/audit.route.js";
import dotenv from "dotenv";
import { connectDB } from "./db/mongoose.js";

const app = express();

dotenv.config();
await connectDB();
app.use(cors());
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

app.get("/", (req: Request, res: Response) => {
  res.send("Server is running ...");
});

// Student routes
app.use("/api/data", uploadDataRouter);

// Fee structure routes
app.use("/api/fee", uploadFeeRouter);

// Fee voucher and billing routes
app.use("/api/vouchers", voucherRouter);

// System Audit Trail & Security routes
app.use("/api/audit", auditRouter);

const PORT = process.env.PORT || 3500;

if (!process.env.VERCEL) {
  app.listen(PORT, () => {
    console.log(chalk.green(`Server is running on port ${PORT}`));
  });
}

export default app;
