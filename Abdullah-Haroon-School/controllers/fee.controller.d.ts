import type { Request, Response } from "express";
/**
 * POST /api/fee/upload
 * Saves class fee structure (single or array).
 * Skips duplicates if class_name already exists.
 */
export declare const uploadFeeData: (req: Request, res: Response) => Promise<void>;
/**
 * GET /api/fee/list
 * Fetch list of configured fee structures with pagination and search
 */
export declare const getFeeStructures: (req: Request, res: Response) => Promise<void>;
/**
 * DELETE /api/fee/:id
 * Delete a fee structure record by ID or class name
 */
export declare const deleteFeeStructure: (req: Request, res: Response) => Promise<void>;
/**
 * PUT /api/fee/:id
 * Update a class fee structure
 */
export declare const updateFeeStructure: (req: Request, res: Response) => Promise<void>;
/**
 * POST /api/fee/batch-delete
 * Bulk delete fee structures
 */
export declare const batchDeleteFeesHandler: (req: Request, res: Response) => Promise<void>;
/**
 * GET /api/fee/stats
 * Aggregate metrics for fee structures
 */
export declare const getFeeStats: (req: Request, res: Response) => Promise<void>;
//# sourceMappingURL=fee.controller.d.ts.map