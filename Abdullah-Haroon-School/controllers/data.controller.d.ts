import type { Request, Response } from "express";
/**
 * POST /api/data/upload
 * Saves a student record (or an array of students) to MongoDB.
 * Checks for duplicate data: if record already exists (by gr_number or exact student+father+class),
 * skips saving that record and allows caller to move on to the next item.
 */
export declare const uploadData: (req: Request, res: Response) => Promise<void>;
/**
 * GET /api/data/students
 * Fetches saved students with optional search, class filter, and pagination.
 */
export declare const getStudents: (req: Request, res: Response) => Promise<void>;
/**
 * GET /api/data/stats
 * Quick summary of student statistics.
 */
export declare const getStudentStats: (req: Request, res: Response) => Promise<void>;
//# sourceMappingURL=data.controller.d.ts.map