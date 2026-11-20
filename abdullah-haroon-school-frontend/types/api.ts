/**
 * Standard API response interfaces
 */
import type { StudentRecord, StudentStatsData } from "./student";
import type { FeeStructureRecord, FeeStatsData } from "./fee";

export interface UploadApiResponse {
  success: boolean;
  message: string;
  action?: "created" | "updated" | "skipped";
  skipped?: boolean;
  isDuplicate?: boolean;
  data?: any;
  error?: string;
}

export interface GetStudentsResponse {
  success: boolean;
  total: number;
  page: number;
  totalPages: number;
  count: number;
  data: StudentRecord[];
  message?: string;
}

export interface GetFeeStructuresResponse {
  success: boolean;
  total?: number;
  page?: number;
  totalPages?: number;
  count: number;
  data: FeeStructureRecord[];
  message?: string;
}

export interface GetStatsResponse {
  success: boolean;
  stats?: StudentStatsData;
  message?: string;
}

export interface GetFeeStatsResponse {
  success: boolean;
  stats?: FeeStatsData;
  message?: string;
}
