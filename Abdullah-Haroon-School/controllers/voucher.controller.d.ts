import type { Response } from "express";
import type { AuthenticatedRequest } from "../middleware/security.middleware.js";
/**
 * POST /api/vouchers/generate
 * One-Click Bulk Monthly Voucher Generation (supports "month_only" and "gross")
 */
export declare const generateVouchersHandler: (req: AuthenticatedRequest, res: Response) => Promise<void>;
/**
 * GET /api/vouchers/list
 */
export declare const listVouchersHandler: (req: AuthenticatedRequest, res: Response) => Promise<void>;
/**
 * POST /api/vouchers/collect
 * Uses server-verified operator context and authoritative server timestamp.
 */
export declare const collectFeeHandler: (req: AuthenticatedRequest, res: Response) => Promise<void>;
/**
 * GET /api/vouchers/stats
 */
export declare const voucherStatsHandler: (req: AuthenticatedRequest, res: Response) => Promise<void>;
/**
 * DELETE /api/vouchers/:id
 */
export declare const deleteVoucherHandler: (req: AuthenticatedRequest, res: Response) => Promise<void>;
/**
 * POST /api/vouchers/batch-delete
 */
export declare const batchDeleteVouchersHandler: (req: AuthenticatedRequest, res: Response) => Promise<void>;
/**
 * POST /api/vouchers/reverse
 */
export declare const reverseFeeHandler: (req: AuthenticatedRequest, res: Response) => Promise<void>;
/**
 * POST /api/vouchers/create-single
 */
export declare const createSingleVoucherHandler: (req: AuthenticatedRequest, res: Response) => Promise<void>;
/**
 * GET /api/vouchers/pending-months?gr_number=...
 * Read-only preview of a student's pending/paid months for single month-only or gross voucher issuance
 */
export declare const getStudentPendingMonthsHandler: (req: AuthenticatedRequest, res: Response) => Promise<void>;
/**
 * GET /api/vouchers/receipts
 */
export declare const listReceiptsHandler: (req: AuthenticatedRequest, res: Response) => Promise<void>;
//# sourceMappingURL=voucher.controller.d.ts.map