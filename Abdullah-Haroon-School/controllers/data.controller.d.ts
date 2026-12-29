import type { Request, Response } from "express";
import type { AuthenticatedRequest } from "../middleware/security.middleware.js";
/**
 * POST /api/data/upload
 * Saves a student record (or an array of students) to MongoDB.
 * Skips duplicates if GR Number or student name + father name + class matches existing record.
 */
export declare const uploadData: (req: Request, res: Response) => Promise<void>;
/**
 * GET /api/data/students
 * Fetch paginated list of students with search filtering
 */
export declare const getStudents: (req: AuthenticatedRequest, res: Response) => Promise<void>;
/**
 * GET /api/data/stats
 * Aggregate metrics for students
 */
export declare const getStudentStats: (req: AuthenticatedRequest, res: Response) => Promise<void>;
/**
 * DELETE /api/data/students/:id
 * Delete a student record by ID or GR Number
 */
export declare const deleteStudent: (req: Request, res: Response) => Promise<void>;
/**
 * PUT /api/data/students/:id
 * Update student record
 */
export declare const updateStudent: (req: Request, res: Response) => Promise<void>;
/**
 * POST /api/data/students/batch-delete
 * Bulk delete student records
 */
export declare const batchDeleteStudentsHandler: (req: Request, res: Response) => Promise<void>;
/**
 * PATCH /api/data/students/:id/status
 * Toggle student lifecycle status (Rule 7: Active vs. Left)
 */
export declare const toggleStudentStatusHandler: (req: Request, res: Response) => Promise<void>;
/**
 * GET /api/data/students/:id/ledger
 * Individual Student Fee Ledger (Section 5 View 3)
 */
export declare const getStudentLedgerHandler: (req: AuthenticatedRequest, res: Response) => Promise<void>;
//# sourceMappingURL=data.controller.d.ts.map