import type { Request, Response } from "express";
export declare const generateSalariesHandler: (req: Request, res: Response) => Promise<Response<any, Record<string, any>>>;
export declare const getSalariesHandler: (req: Request, res: Response) => Promise<Response<any, Record<string, any>>>;
export declare const disburseSalaryHandler: (req: Request, res: Response) => Promise<Response<any, Record<string, any>>>;
export declare const createExpenseHandler: (req: Request, res: Response) => Promise<Response<any, Record<string, any>>>;
export declare const getExpensesHandler: (req: Request, res: Response) => Promise<Response<any, Record<string, any>>>;
export declare const payExpenseDueHandler: (req: Request, res: Response) => Promise<Response<any, Record<string, any>>>;
export declare const deleteExpenseHandler: (req: Request, res: Response) => Promise<Response<any, Record<string, any>>>;
export declare const getAccountsOverviewHandler: (_req: Request, res: Response) => Promise<Response<any, Record<string, any>>>;
//# sourceMappingURL=account.controller.d.ts.map