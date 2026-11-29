import type { Request, Response } from "express";
/**
 * POST /api/vouchers/generate
 * One-Click Bulk Monthly Voucher Generation
 */
export declare const generateVouchersHandler: (req: Request, res: Response) => Promise<void>;
/**
 * GET /api/vouchers/list
 * Fetch vouchers with class, section, status, search filtering, and printing sort
 */
export declare const listVouchersHandler: (req: Request, res: Response) => Promise<void>;
/**
 * POST /api/vouchers/collect
 * Fee Collection & Digital Receipt Generation (REC-YYYYMM-XXX)
 */
export declare const collectFeeHandler: (req: Request, res: Response) => Promise<void>;
/**
 * GET /api/vouchers/stats
 * Aggregate voucher metrics (Total billed, collected, arrears, exempt)
 */
export declare const voucherStatsHandler: (req: Request, res: Response) => Promise<void>;
/**
 * DELETE /api/vouchers/:id
 * Delete a fee voucher by ID or voucher number
 */
export declare const deleteVoucherHandler: (req: Request, res: Response) => Promise<void>;
/**
 * POST /api/vouchers/batch-delete
 * Bulk delete vouchers
 */
export declare const batchDeleteVouchersHandler: (req: Request, res: Response) => Promise<void>;
/**
 * POST /api/vouchers/reverse
 * Reverse a fee collection (Cashier Refund / Reversal)
 */
export declare const reverseFeeHandler: (req: Request, res: Response) => Promise<void>;
/**
 * POST /api/vouchers/create-single
 * Manually issue a single voucher
 */
export declare const createSingleVoucherHandler: (req: Request, res: Response) => Promise<void>;
/**
 * GET /api/vouchers/receipts
 * Fetch paid receipts ledger
 */
export declare const listReceiptsHandler: (req: Request, res: Response) => Promise<void>;
//# sourceMappingURL=voucher.controller.d.ts.map