import nodemailer from "nodemailer";
function escapeHtml(value) {
    return value
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
}
function resolveFrontendUrl() {
    return (process.env.FRONTEND_URL ||
        process.env.APP_URL ||
        "https://abdullah-haroon-school-frontend.vercel.app")
        .trim()
        .replace(/\/+$/, "");
}
function buildVerificationEmailContent({ to, name, otp, expiresInSeconds = 60, }) {
    const frontendUrl = resolveFrontendUrl();
    const verifyLink = `${frontendUrl}/login?verify=1&email=${encodeURIComponent(to)}`;
    const safeName = escapeHtml(name || "User");
    const safeOtp = escapeHtml(otp);
    const safeLink = escapeHtml(verifyLink);
    const expiryLabel = expiresInSeconds === 60 ? "1 minute" : `${expiresInSeconds} seconds`;
    const subject = `Verify Your Account — ${otp} | Lady Nusrat Haroon School`;
    const text = [
        `Assalam-o-Alaikum ${name || "User"},`,
        "",
        "Thank you for creating an account on the Lady Nusrat Haroon School Portal.",
        "",
        `Your 6-digit verification code is: ${otp}`,
        `This code expires in ${expiryLabel}.`,
        "",
        `Open the verification page: ${verifyLink}`,
        "",
        "If you did not create this account, you can safely ignore this email.",
    ].join("\n");
    const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Verify Your Account</title>
</head>
<body style="margin:0;padding:24px;background:#f8fafc;font-family:Arial,Helvetica,sans-serif;color:#0f172a;">
  <div style="max-width:480px;margin:0 auto;background:#ffffff;border:1px solid #e2e8f0;border-radius:16px;padding:28px;">
    <div style="text-align:center;margin-bottom:20px;">
      <div style="display:inline-block;width:48px;height:48px;line-height:48px;border-radius:12px;background:#0f766e;color:#ffffff;font-weight:900;font-size:15px;">LNH</div>
      <h1 style="margin:12px 0 4px;font-size:20px;color:#0f172a;">Lady Nusrat Haroon School</h1>
      <p style="margin:0;font-size:12px;color:#64748b;">Account Email Verification</p>
    </div>

    <p style="font-size:14px;line-height:1.6;margin:0 0 14px;">Hello <strong>${safeName}</strong>,</p>
    <p style="font-size:14px;line-height:1.6;margin:0 0 18px;">
      Enter the 6-digit verification code below to verify your email address.
      <strong>This code expires in ${expiryLabel}.</strong>
    </p>

    <div style="text-align:center;background:#f1f5f9;border:1px dashed #94a3b8;border-radius:12px;padding:18px;margin:0 0 20px;">
      <div style="font-size:32px;font-weight:900;letter-spacing:10px;font-family:monospace;color:#0f766e;">${safeOtp}</div>
      <div style="font-size:11px;color:#be123c;font-weight:bold;margin-top:8px;">Valid for ${expiryLabel} only</div>
    </div>

    <div style="text-align:center;margin:0 0 20px;">
      <a href="${safeLink}" style="display:inline-block;background:#059669;color:#ffffff;text-decoration:none;font-weight:bold;font-size:13px;padding:12px 22px;border-radius:10px;">
        Open Verification Page
      </a>
    </div>

    <p style="font-size:11px;color:#64748b;line-height:1.5;margin:0;border-top:1px solid #e2e8f0;padding-top:14px;">
      If the button does not open, copy this link into your browser:<br />
      <a href="${safeLink}" style="color:#0f766e;word-break:break-all;">${safeLink}</a>
    </p>
  </div>
</body>
</html>`;
    return { subject, text, html };
}
/**
 * Send verification email via Resend HTTPS API (if RESEND_API_KEY is configured)
 * or SMTP via Nodemailer (if SMTP_HOST, SMTP_USER, SMTP_PASS are configured).
 */
export async function sendVerificationEmail(params) {
    const { subject, text, html } = buildVerificationEmailContent(params);
    const resendKey = (process.env.RESEND_API_KEY || "").trim();
    const smtpHost = (process.env.SMTP_HOST || "").trim();
    const smtpUser = (process.env.SMTP_USER || "").trim();
    const smtpPass = (process.env.SMTP_PASS || "").trim();
    const emailFrom = (process.env.EMAIL_FROM ||
        smtpUser ||
        "onboarding@resend.dev").trim();
    if (resendKey) {
        try {
            const response = await fetch("https://api.resend.com/emails", {
                method: "POST",
                headers: {
                    Authorization: `Bearer ${resendKey}`,
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({
                    from: emailFrom,
                    to: [params.to],
                    subject,
                    text,
                    html,
                }),
            });
            if (!response.ok) {
                const bodyText = await response.text().catch(() => "");
                console.error("Resend email delivery failed:", response.status, bodyText);
                return {
                    sent: false,
                    provider: "resend",
                    error: `Email delivery failed (HTTP ${response.status}).`,
                };
            }
            return { sent: true, provider: "resend" };
        }
        catch (error) {
            console.error("Resend email error:", error);
            return {
                sent: false,
                provider: "resend",
                error: error?.message || "Email delivery error.",
            };
        }
    }
    if (smtpHost && smtpUser && smtpPass) {
        try {
            const smtpPort = Number.parseInt(process.env.SMTP_PORT || "587", 10) || 587;
            const smtpSecure = process.env.SMTP_SECURE === "true" || smtpPort === 465;
            const transporter = nodemailer.createTransport({
                host: smtpHost,
                port: smtpPort,
                secure: smtpSecure,
                auth: {
                    user: smtpUser,
                    pass: smtpPass,
                },
            });
            await transporter.sendMail({
                from: emailFrom,
                to: params.to,
                subject,
                text,
                html,
            });
            return { sent: true, provider: "smtp" };
        }
        catch (error) {
            console.error("SMTP email delivery failed:", error);
            return {
                sent: false,
                provider: "smtp",
                error: error?.message || "SMTP delivery error.",
            };
        }
    }
    console.warn("Email verification service not configured: set RESEND_API_KEY or SMTP_HOST/SMTP_USER/SMTP_PASS.");
    return {
        sent: false,
        provider: "none",
        error: "Email delivery provider is not configured on the server.",
    };
}
//# sourceMappingURL=email.service.js.map