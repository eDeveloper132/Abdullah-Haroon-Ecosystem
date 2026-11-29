import { type Document, type Model } from "mongoose";
export interface IAuditLog extends Document {
    action: string;
    action_category: string;
    entity_type: string;
    entity_id: string;
    student_gr?: string;
    student_name?: string;
    class_name?: string;
    amount?: number;
    operator_name: string;
    operator_id: string;
    description: string;
    severity?: "Info" | "Success" | "Warning" | "Critical";
    details?: Record<string, any>;
    created_date: string;
    created_time: string;
    createdAt: Date;
    updatedAt: Date;
}
export declare const AuditLog: Model<IAuditLog>;
export default AuditLog;
//# sourceMappingURL=audit.model.d.ts.map