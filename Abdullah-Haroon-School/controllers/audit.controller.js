import { fetchAuditLogs, fetchAuditStats, verifyIntegrityCheck, } from "../services/audit.service.js";
export const getAuditLogsHandler = async (req, res) => {
    try {
        const { category, action, operator, q, from_date, to_date, page, limit } = req.query;
        const result = await fetchAuditLogs({
            category: category ? String(category) : undefined,
            action: action ? String(action) : undefined,
            operator: operator ? String(operator) : undefined,
            q: q ? String(q) : undefined,
            from_date: from_date ? String(from_date) : undefined,
            to_date: to_date ? String(to_date) : undefined,
            page: page ? Number(page) : 1,
            limit: limit ? Number(limit) : 10,
        });
        res.status(200).json(result);
    }
    catch (error) {
        console.error("Error fetching audit logs:", error);
        res.status(500).json({
            success: false,
            message: error.message || "Failed to retrieve audit log entries",
        });
    }
};
export const getAuditStatsHandler = async (_req, res) => {
    try {
        const stats = await fetchAuditStats();
        res.status(200).json({
            success: true,
            stats,
        });
    }
    catch (error) {
        console.error("Error fetching audit stats:", error);
        res.status(500).json({
            success: false,
            message: error.message || "Failed to retrieve audit statistics",
        });
    }
};
export const verifyIntegrityHandler = async (_req, res) => {
    try {
        const report = await verifyIntegrityCheck();
        res.status(200).json(report);
    }
    catch (error) {
        console.error("Error verifying integrity:", error);
        res.status(500).json({
            success: false,
            message: error.message || "Failed to execute integrity verification",
        });
    }
};
//# sourceMappingURL=audit.controller.js.map