import type { Request, Response } from "express";
export declare const createTeacherHandler: (req: Request, res: Response) => Promise<Response<any, Record<string, any>>>;
export declare const batchCreateTeachersHandler: (req: Request, res: Response) => Promise<Response<any, Record<string, any>>>;
export declare const getTeachersHandler: (req: Request, res: Response) => Promise<Response<any, Record<string, any>>>;
export declare const getTeacherByIdHandler: (req: Request, res: Response) => Promise<Response<any, Record<string, any>>>;
export declare const updateTeacherHandler: (req: Request, res: Response) => Promise<Response<any, Record<string, any>>>;
export declare const toggleTeacherStatusHandler: (req: Request, res: Response) => Promise<Response<any, Record<string, any>>>;
export declare const deleteTeacherHandler: (req: Request, res: Response) => Promise<Response<any, Record<string, any>>>;
export declare const getTeacherStatsHandler: (_req: Request, res: Response) => Promise<Response<any, Record<string, any>>>;
//# sourceMappingURL=teacher.controller.d.ts.map