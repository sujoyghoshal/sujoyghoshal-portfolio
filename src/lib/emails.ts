import "server-only";
import { env } from "./env";
import { esc, layout, sendMailSafe } from "./email";

export function verifyEmail(to: string, token: string) {
  const href = `${env.siteUrl}/verify-email?token=${encodeURIComponent(token)}`;
  return sendMailSafe({
    to,
    subject: "Verify your email",
    html: layout("Confirm your email address", "Click the button below to verify your email. The link expires in 24 hours.", { label: "Verify email", href }),
    text: `Verify your email: ${href}`,
  }, { confidential: true });
}

export function resetPasswordEmail(to: string, token: string) {
  const href = `${env.siteUrl}/reset-password?token=${encodeURIComponent(token)}`;
  return sendMailSafe({
    to,
    subject: "Reset your password",
    html: layout("Reset your password", "We received a request to reset your password. This link expires in 1 hour. If you didn't ask for this, you can ignore this email.", { label: "Reset password", href }),
    text: `Reset your password: ${href}`,
  }, { confidential: true });
}

export function loginCodeEmail(to: string, code: string) {
  return sendMailSafe({
    to,
    subject: "Your sign-in code",
    html: layout("Your sign-in code", `<strong>${esc(code)}</strong><br/>This code expires in 5 minutes. If you did not request it, ignore this email.`),
    text: `Your sign-in code is ${code}. It expires in 5 minutes. If you did not request it, ignore this email.`,
  }, { confidential: true });
}

export function inquiryConfirmationEmail(to: string, name: string, reference: string, title: string) {
  return sendMailSafe({
    to,
    subject: `We received your project request · ${reference}`,
    html: layout(
      `Thanks, ${name.split(" ")[0]} — we've got it.`,
      `Your project request <b>“${esc(title)}”</b> has been received.<br/><br/>Your inquiry ID is <b style="font-family:monospace;font-size:16px">${esc(reference)}</b>. We usually reply within 24–48 hours.<br/><br/>Create a free account with this email to track the status of your request.`,
      { label: "Track your inquiry", href: `${env.siteUrl}/register?email=${encodeURIComponent(to)}` },
    ),
  });
}

export function adminInquiryEmail(inquiry: { id: string; reference: string; fullName: string; email: string; title: string; budget: string; category: string }) {
  if (!env.adminNotifyEmail) return Promise.resolve(false);
  return sendMailSafe({
    to: env.adminNotifyEmail,
    replyTo: inquiry.email,
    subject: `New inquiry ${inquiry.reference}: ${inquiry.title}`,
    html: layout(
      "New project inquiry",
      `<b>${esc(inquiry.fullName)}</b> (${esc(inquiry.email)})<br/>${esc(inquiry.category)} · ${esc(inquiry.budget)}<br/><br/>“${esc(inquiry.title)}”`,
      { label: "Open in dashboard", href: `${env.siteUrl}/admin/inquiries/${inquiry.id}` },
    ),
  });
}

export function statusUpdateEmail(to: string, reference: string, statusLabel: string, message?: string | null) {
  return sendMailSafe({
    to,
    subject: `Update on ${reference}: ${statusLabel}`,
    html: layout(`Your inquiry is now “${esc(statusLabel)}”`, `${message ? esc(message) + "<br/><br/>" : ""}Inquiry ID: <b>${esc(reference)}</b>`, {
      label: "View in dashboard",
      href: `${env.siteUrl}/dashboard/inquiries`,
    }),
  });
}

export function quotationSentEmail(to: string, number: string, title: string, totalLabel: string, quotationId: string) {
  return sendMailSafe({
    to,
    subject: `Quotation ${number} — ${title}`,
    html: layout("You have a new quotation", `<b>${esc(title)}</b><br/>Total: <b>${esc(totalLabel)}</b><br/><br/>Review the scope and payment schedule, then accept to get started.`, {
      label: "Review quotation",
      href: `${env.siteUrl}/dashboard/quotations/${quotationId}`,
    }),
  });
}

export function paymentReceiptEmail(to: string, amountLabel: string, invoiceNumber: string, invoiceId: string) {
  return sendMailSafe({
    to,
    subject: `Payment received · ${invoiceNumber}`,
    html: layout("Payment received — thank you!", `We've received your payment of <b>${esc(amountLabel)}</b>. Your invoice <b>${esc(invoiceNumber)}</b> is ready to download.`, {
      label: "Download invoice",
      href: `${env.siteUrl}/api/invoices/${invoiceId}/pdf`,
    }),
  });
}
