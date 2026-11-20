import type { Request, Response } from "express";
/**
 * POST /api/fee/upload
 * Saves class fee structure (single or array).
 * Skips duplicates if class_name already exists.
 */
export declare const uploadFeeData: (req: Request, res: Response) => Promise<void>;
/**
 * GET /api/fee/list
 * Fetch list of all configured fee structures
 */
export declare const getFeeStructures: (req: Request, res: Response) => Promise<void>;
/**
 * GET /api/fee/stats
 * Aggregate metrics for fee structures
 */
export declare const getFeeStats: (req: Request, res: Response) => Promise<void>;
//# sourceMappingURL=fee.controller.d.ts.map