export interface SendVerificationEmailParams {
    to: string;
    name: string;
    otp: string;
    expiresInSeconds?: number;
}
export interface EmailSendResult {
    sent: boolean;
    provider: "resend" | "smtp" | "none";
    error?: string;
}
/**
 * Send verification email via Resend HTTPS API (if RESEND_API_KEY is configured)
 * or SMTP via Nodemailer (if SMTP_HOST, SMTP_USER, SMTP_PASS are configured).
 */
export declare function sendVerificationEmail(params: SendVerificationEmailParams): Promise<EmailSendResult>;
//# sourceMappingURL=email.service.d.ts.map