import "server-only";
import { db } from "../db";
import { PaymentError } from "../api";
import { MIN_CHARGE } from "../pricing";
import { getSettings } from "../settings";
import { integrations } from "../env";

/**
 * Loads the milestone the user wants to pay and enforces every rule server-side.
 * The amount charged ALWAYS comes from the database row returned here.
 */
export async function payableMilestone(userId: string, milestoneId: string, provider: "RAZORPAY" | "STRIPE") {
  if (typeof milestoneId !== "string" || milestoneId.length > 40) throw new PaymentError("Invalid request.");
  const m = await db.milestone.findUnique({ where: { id: milestoneId }, include: { quotation: { include: { client: true } } } });
  if (!m || m.quotation.clientId !== userId) throw new PaymentError("Milestone not found.");
  if (m.quotation.status !== "ACCEPTED") throw new PaymentError("Accept the quotation before paying.");
  if (m.status === "PAID") throw new PaymentError("This milestone is already paid.");

  const earlierUnpaid = await db.milestone.count({ where: { quotationId: m.quotationId, order: { lt: m.order }, status: "PENDING" } });
  if (earlierUnpaid > 0) throw new PaymentError("Please pay earlier milestones first.");
  const inFlight = await db.payment.findFirst({ where: { milestoneId: m.id, status: "PROCESSING" } });
  if (inFlight) throw new PaymentError("A payment for this milestone is already being processed. Please wait a minute.");

  if (m.amount < MIN_CHARGE[m.quotation.currency]) throw new PaymentError("Amount is below the provider minimum.");

  const { general } = await getSettings();
  if (provider === "RAZORPAY" && !(integrations.razorpay && general.razorpayEnabled)) throw new PaymentError("Razorpay is not available.");
  if (provider === "STRIPE" && !(integrations.stripe && general.stripeEnabled)) throw new PaymentError("Stripe is not available.");
  return m;
}

export async function availableProviders(currency: "INR" | "USD") {
  const { general } = await getSettings();
  const out: ("RAZORPAY" | "STRIPE")[] = [];
  // Razorpay for INR (Indian customers); Stripe for international (USD). Razorpay also accepts USD if enabled on the account.
  if (integrations.razorpay && general.razorpayEnabled && currency === "INR") out.push("RAZORPAY");
  if (integrations.stripe && general.stripeEnabled) out.push("STRIPE");
  if (integrations.razorpay && general.razorpayEnabled && currency === "USD" && !out.includes("STRIPE")) out.push("RAZORPAY");
  return out;
}
