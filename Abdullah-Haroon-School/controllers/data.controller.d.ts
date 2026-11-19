import type { Request, Response } from "express";
/**
 * POST /api/data/upload
 * Saves a student record (or an array of students) to MongoDB.
 * Uses upsert on gr_number to prevent duplicate crashes and support updates.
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