import type { Request, Response } from "express";
/**
 * POST /api/fee/upload
 * Saves/upserts a class fee structure (single record or array).
 */
export declare const uploadFeeData: (req: Request, res: Response) => Promise<void>;
/**
 * GET /api/fee/list
 * Fetches all fee structures.
 */
export declare const getFeeStructures: (req: Request, res: Response) => Promise<void>;
/**
 * GET /api/fee/stats
 * Fee summary statistics.
 */
export declare const getFeeStats: (req: Request, res: Response) => Promise<void>;
//# sourceMappingURL=fee.controller.d.ts.map