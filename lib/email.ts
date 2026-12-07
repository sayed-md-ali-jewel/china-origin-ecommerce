import nodemailer from "nodemailer";
import { BRAND } from "./constants";

interface SendEmailOptions {
  to: string;
  subject: string;
  html: string;
  text?: string;
}

export async function sendEmail({ to, subject, html, text }: SendEmailOptions) {
  const host = process.env.SMTP_HOST;
  const port = parseInt(process.env.SMTP_PORT || "587", 10);
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;
  const from = process.env.EMAIL_FROM || `"${BRAND.name}" <concierge@auraapparel.com>`;

  // If no SMTP credentials provided, log the email gracefully in development
  if (!host || !user || !pass) {
    console.log("==========================================");
    console.log(`[TRANSACTIONAL EMAIL - MOCK TRANSMISSION]`);
    console.log(`To: ${to}`);
    console.log(`From: ${from}`);
    console.log(`Subject: ${subject}`);
    console.log(`Body:\n${text || html.replace(/<[^>]*>?/gm, "")}`);
    console.log("==========================================");
    return { success: true, mocked: true };
  }

  try {
    const transporter = nodemailer.createTransport({
      host,
      port,
      secure: port === 465,
      auth: { user, pass },
    });

    const info = await transporter.sendMail({
      from,
      to,
      subject,
      text: text || html.replace(/<[^>]*>?/gm, ""),
      html,
    });

    return { success: true, messageId: info.messageId };
  } catch (error) {
    console.error("Nodemailer transmission error:", error);
    return { success: false, error };
  }
}

export function buildOrderStatusEmail(orderNumber: string, status: string, customerName: string) {
  return `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 24px; border: 1px solid #eaeaea; border-radius: 8px;">
      <h2 style="color: #121212; border-bottom: 2px solid #b88e5a; padding-bottom: 8px;">${BRAND.name} Order Update</h2>
      <p>Dear ${customerName},</p>
      <p>Your order <strong>#${orderNumber}</strong> has been updated to:</p>
      <div style="background-color: #f7f5f0; padding: 16px; border-left: 4px solid #b88e5a; margin: 16px 0; font-size: 18px; font-weight: bold; text-transform: uppercase;">
        Status: ${status}
      </div>
      <p>You can track your order progress in your account dashboard at any time.</p>
      <p>Thank you for choosing ${BRAND.name}.</p>
      <hr style="border: none; border-top: 1px solid #eee; margin: 24px 0;" />
      <p style="font-size: 12px; color: #888;">${BRAND.name} &bull; ${BRAND.address} &bull; ${BRAND.email}</p>
    </div>
  `;
}

export function buildQuoteNotificationEmail(quoteNumber: string, status: string, companyName: string, quotedPrice?: number) {
  return `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 24px; border: 1px solid #eaeaea; border-radius: 8px;">
      <h2 style="color: #121212; border-bottom: 2px solid #b88e5a; padding-bottom: 8px;">${BRAND.name} Wholesale Quotation Notice</h2>
      <p>Attention: ${companyName},</p>
      <p>There is an update on your Bulk Quotation Request <strong>#${quoteNumber}</strong>.</p>
      <div style="background-color: #f7f5f0; padding: 16px; border-left: 4px solid #b88e5a; margin: 16px 0;">
        <p style="margin: 0; font-size: 16px; font-weight: bold;">Status: <span style="text-transform: uppercase;">${status}</span></p>
        ${quotedPrice ? `<p style="margin: 8px 0 0 0; font-size: 18px; color: #b88e5a; font-weight: bold;">Total Quoted Price: ${BRAND.currency}${quotedPrice.toLocaleString()}</p>` : ""}
      </div>
      <p>Please log in to your account or review your quotation page to accept, negotiate, or convert this quote into an order.</p>
      <p>Best regards,<br/>B2B Corporate Wholesale Team<br/>${BRAND.name}</p>
    </div>
  `;
}

