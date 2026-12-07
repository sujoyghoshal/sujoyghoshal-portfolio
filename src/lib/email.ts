import "server-only";
import { Resend } from "resend";
import nodemailer from "nodemailer";
import type { Transporter } from "nodemailer";
import { env, integrations, preferSmtp } from "./env";

type Mail = { to: string; subject: string; html: string; text?: string; replyTo?: string };

const FROM = process.env.EMAIL_FROM || "Sujoy Ghoshal <onboarding@resend.dev>";

let smtp: Transporter | null = null;

/**
 * Sends an email via Resend, else SMTP. In development with neither configured it logs the
 * message (so verification links still work locally). In production it throws, so failures are visible.
 */
export async function sendMail(mail: Mail, { confidential = false } = {}) {
  if (integrations.resend && !preferSmtp) {
    const resend = new Resend(process.env.RESEND_API_KEY);
    const { error } = await resend.emails.send({ from: FROM, ...mail });
    if (error) throw new Error(`Resend: ${error.message}`);
    return;
  }
  if (integrations.smtp) {
    smtp ??= nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT || 587),
      secure: Number(process.env.SMTP_PORT) === 465,
      requireTLS: (env.isProd || process.env.SMTP_HOST === "smtp.resend.com") && Number(process.env.SMTP_PORT) !== 465,
      auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASSWORD } : undefined,
      disableFileAccess: true,
      disableUrlAccess: true,
    });
    await smtp.sendMail({ from: FROM, ...mail });
    return;
  }
  // EMAIL_LOG_ONLY=true lets staging / local production builds run without an email provider.
  if (confidential || (env.isProd && process.env.EMAIL_LOG_ONLY !== "true")) throw new Error("No email provider configured.");
  console.info(`\n[email:dev] To: ${mail.to}\nSubject: ${mail.subject}\n${mail.text ?? mail.html.replace(/<[^>]+>/g, " ")}\n`);
}

/** Never let a mail failure break the user-facing action; log it instead. */
export async function sendMailSafe(mail: Mail, options?: { confidential: boolean }) {
  try {
    await sendMail(mail, options);
    return true;
  } catch (e) {
    if (options?.confidential) console.error("[email] Authentication email delivery failed.");
    else console.error("[email] send failed:", (e as Error).message);
    return false;
  }
}

const esc = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

export function layout(title: string, bodyHtml: string, cta?: { label: string; href: string }) {
  return `<!doctype html><html><body style="margin:0;background:#050505;font-family:Inter,Segoe UI,Arial,sans-serif;color:#fff">
  <table width="100%" cellpadding="0" cellspacing="0" style="padding:40px 16px"><tr><td align="center">
  <table width="560" cellpadding="0" cellspacing="0" style="max-width:560px;background:#101010;border:1px solid #292929;border-radius:16px;padding:40px">
  <tr><td style="font-size:13px;letter-spacing:.2em;text-transform:uppercase;color:#A1A1AA">Sujoy Ghoshal</td></tr>
  <tr><td style="padding-top:24px;font-size:24px;font-weight:700;line-height:1.3">${esc(title)}</td></tr>
  <tr><td style="padding-top:16px;font-size:15px;line-height:1.7;color:#d4d4d8">${bodyHtml}</td></tr>
  ${cta ? `<tr><td style="padding-top:28px"><a href="${cta.href}" style="display:inline-block;background:#fff;color:#000;text-decoration:none;font-weight:600;padding:12px 22px;border-radius:999px">${esc(cta.label)}</a></td></tr>` : ""}
  <tr><td style="padding-top:36px;font-size:12px;color:#71717a">Building Digital Experiences That Drive Results.</td></tr>
  </table></td></tr></table></body></html>`;
}

export { esc };
