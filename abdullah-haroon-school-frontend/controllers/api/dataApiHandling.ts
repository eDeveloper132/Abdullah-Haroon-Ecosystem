/**
 * API handling facade for backward compatibility and clean centralized imports
 */

export * from "../../types/student";
export * from "../../types/fee";
export * from "../../types/api";

import { uploadStudentApi, getStudentsApi, getStudentStatsApi, deleteStudentApi } from "../../services/api/studentApi";
import { uploadFeeApi, getFeeStructuresApi, getFeeStatsApi, deleteFeeStructureApi } from "../../services/api/feeApi";
import { generateVouchersApi, getVouchersApi, collectFeeApi, getVoucherStatsApi, deleteVoucherApi } from "../../services/api/voucherApi";

export { uploadStudentApi, getStudentsApi, getStudentStatsApi, deleteStudentApi };
export { uploadFeeApi, getFeeStructuresApi, getFeeStatsApi, deleteFeeStructureApi };
export { generateVouchersApi, getVouchersApi, collectFeeApi, getVoucherStatsApi, deleteVoucherApi };

// Aliases for backward compatibility
export const sendStudentApi = uploadStudentApi;
export const sendFeeApi = uploadFeeApi;
