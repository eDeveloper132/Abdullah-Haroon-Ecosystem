import type { Request, Response } from "express";
import type { AuthenticatedRequest } from "../middleware/security.middleware.js";
export declare const getClassStudentAttendanceHandler: (req: Request, res: Response) => Promise<Response<any, Record<string, any>>>;
export declare const markClassStudentAttendanceHandler: (req: Request, res: Response) => Promise<Response<any, Record<string, any>>>;
export declare const batchUploadStudentAttendanceHandler: (req: Request, res: Response) => Promise<Response<any, Record<string, any>>>;
export declare const getStudentMonthlySummaryHandler: (req: AuthenticatedRequest, res: Response) => Promise<Response<any, Record<string, any>>>;
//# sourceMappingURL=student-attendance.controller.d.ts.map