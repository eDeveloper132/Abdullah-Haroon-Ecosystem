/**
 * API handling facade for backward compatibility and clean centralized imports
 */

export * from "../../types/student";
export * from "../../types/fee";
export * from "../../types/api";

import { uploadStudentApi, getStudentsApi, getStudentStatsApi } from "../../services/api/studentApi";
import { uploadFeeApi, getFeeStructuresApi, getFeeStatsApi } from "../../services/api/feeApi";

export { uploadStudentApi, getStudentsApi, getStudentStatsApi };
export { uploadFeeApi, getFeeStructuresApi, getFeeStatsApi };

// Aliases for backward compatibility
export const sendStudentApi = uploadStudentApi;
export const sendFeeApi = uploadFeeApi;
