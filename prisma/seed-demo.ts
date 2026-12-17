/**
 * DEMO DATA — fills the admin dashboard with sample customers and payments.
 *
 * Creates 80 demo CLIENT accounts (emails at the reserved domain demo.example.com — no real
 * addresses), inquiries, quotations, client projects and ~6 months of payments, with
 * exactly ₹33,000 earned "today" (IST).
 *
 * Re-runnable: every run first deletes the previous demo rows (users @demo.example.com and
 * everything attached to them), then recreates them with today's dates.
 *
 *   npm run db:seed:demo            # create / refresh demo data
 *   npm run db:seed:demo -- --clear # only remove demo data
 *
 * Do not run against a production database that real customers see.
 */
import { PrismaClient, type ClientProjectStatus, type InquiryStatus, type PaymentProvider, type PaymentStatus } from "@prisma/client";

const db = new PrismaClient();
const DOMAIN = "demo.example.com";
const CUSTOMERS = 80;
const TODAY_TOTAL_RUPEES = 33_000;

// Deterministic PRNG so every run looks the same.
let seed = 20261217;
const rand = () => ((seed = (seed * 1664525 + 1013904223) % 2 ** 32) / 2 ** 32);
const pick = <T,>(a: readonly T[]) => a[Math.floor(rand() * a.length)];
const int = (min: number, max: number) => Math.floor(rand() * (max - min + 1)) + min;

const FIRST = ["Aarav", "Vivaan", "Aditya", "Arjun", "Reyansh", "Ishaan", "Kabir", "Rohan", "Ananya", "Diya", "Saanvi", "Aadhya", "Kiara", "Meera", "Riya", "Priya", "Neha", "Pooja", "Rahul", "Amit", "Sneha", "Karan", "Nikhil", "Tanvi", "Sourav", "Debika", "Arnab", "Payel", "Rituparna", "Subhajit", "Farhan", "Zoya", "Imran", "Sara", "Daniel", "Emily", "Liam", "Olivia", "Noah", "Ava"];
const LAST = ["Sharma", "Verma", "Gupta", "Mehta", "Iyer", "Nair", "Reddy", "Das", "Banerjee", "Chatterjee", "Mukherjee", "Bose", "Sen", "Ghosh", "Roy", "Kapoor", "Malhotra", "Singh", "Khan", "Patel", "Joshi", "Rao", "Pillai", "Smith", "Brown"];
const COMPANIES = ["Studio", "Labs", "Foods", "Retail", "Tech", "Ventures", "Clinic", "Academy", "Travels", "Realty"];
const WORK = [
  ["E-commerce website", "E-commerce"],
  ["Business landing page", "Frontend"],
  ["Admin dashboard", "Full Stack"],
  ["REST API & backend", "Backend"],
  ["Booking platform", "Full Stack"],
  ["Portfolio website", "Frontend"],
  ["Payment gateway integration", "Backend"],
  ["Mobile-friendly redesign", "Frontend"],
] as const;

const DAY = 86_400_000;
const IST = 330 * 60_000;
function startOfTodayIST() {
  const now = new Date(Date.now() + IST);
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()) - IST);
}

async function clear() {
  const users = await db.user.findMany({ where: { email: { endsWith: `@${DOMAIN}` } }, select: { id: true } });
  const ids = users.map((u) => u.id);
  if (!ids.length) return 0;
  await db.$transaction([
    db.invoice.deleteMany({ where: { userId: { in: ids } } }),
    db.payment.deleteMany({ where: { userId: { in: ids } } }),
    db.clientProject.deleteMany({ where: { clientId: { in: ids } } }),
    db.quotation.deleteMany({ where: { clientId: { in: ids } } }),
    db.inquiry.deleteMany({ where: { OR: [{ userId: { in: ids } }, { email: { endsWith: `@${DOMAIN}` } }] } }),
    db.notification.deleteMany({ where: { userId: { in: ids } } }),
    db.user.deleteMany({ where: { id: { in: ids } } }),
  ]);
  return ids.length;
}

async function main() {
  const removed = await clear();
  console.log(`• removed ${removed} previous demo customers`);
  if (process.argv.includes("--clear")) return;

  const today = startOfTodayIST();
  const now = Date.now();
  const sinceMidnight = Math.max(60_000, now - today.getTime());
  const stamp = Date.now().toString(36).toUpperCase();
  let seq = 0;
  const ref = (p: string) => `${p}-DEMO-${stamp}-${String(++seq).padStart(4, "0")}`;

  // Today's earnings: split ₹33,000 across five payments.
  const todaySplit = [8_000, 6_500, 7_500, 4_000, 7_000];
  if (todaySplit.reduce((a, b) => a + b, 0) !== TODAY_TOTAL_RUPEES) throw new Error("today split must total ₹33,000");

  const used = new Set<string>();
  let todayIdx = 0;
  let payments = 0;

  for (let i = 0; i < CUSTOMERS; i++) {
    let first: string, last: string, email: string;
    do {
      first = pick(FIRST);
      last = pick(LAST);
      email = `${first}.${last}${int(1, 99)}@${DOMAIN}`.toLowerCase();
    } while (used.has(email));
    used.add(email);
    const name = `${first} ${last}`;
    // Sign-ups spread over the last ~6 months, more recent ones a bit more frequent.
    const joined = new Date(now - Math.floor(rand() ** 1.4 * 175 * DAY) - int(1, 20) * 3_600_000);

    const user = await db.user.create({ data: { name, email, emailVerified: joined, role: "CLIENT", createdAt: joined } });

    const [title, category] = pick(WORK);
    const inquiryStatus: InquiryStatus = pick(["NEW", "REVIEWED", "DISCUSSION", "PROPOSAL_SENT", "ACCEPTED", "IN_PROGRESS", "COMPLETED", "COMPLETED", "REJECTED"] as const);
    const inquiry = await db.inquiry.create({
      data: {
        reference: ref("SG"),
        userId: user.id,
        fullName: name,
        email,
        phone: `+91 9${int(100000000, 999999999)}`,
        company: rand() < 0.6 ? `${last} ${pick(COMPANIES)}` : null,
        title,
        category,
        description: `Demo inquiry: ${title.toLowerCase()} for ${name}.`,
        budget: pick(["₹10k – ₹25k", "₹25k – ₹50k", "₹50k – ₹1L", "₹1L+"]),
        status: inquiryStatus,
        createdAt: joined,
      },
    });

    // ~75% of customers buy something (every one of the first five pays today).
    const paysToday = todayIdx < todaySplit.length && i % 7 === 3;
    if (!paysToday && rand() > 0.75) continue;

    const totalRupees = int(15, 120) * 1_000;
    const quotation = await db.quotation.create({
      data: {
        number: ref("Q"),
        inquiryId: inquiry.id,
        clientId: user.id,
        title,
        scope: `Demo scope for ${title.toLowerCase()}.`,
        currency: "INR",
        subtotal: totalRupees * 100,
        total: totalRupees * 100,
        status: "ACCEPTED",
        sentAt: joined,
        acceptedAt: new Date(joined.getTime() + DAY),
        createdAt: joined,
        items: { create: [{ description: title, unitPrice: totalRupees * 100, amount: totalRupees * 100 }] },
      },
    });

    const projectStatus: ClientProjectStatus = pick(["IN_PROGRESS", "IN_PROGRESS", "COMPLETED", "COMPLETED", "NOT_STARTED", "ON_HOLD", "CANCELLED"] as const);
    await db.clientProject.create({
      data: {
        quotationId: quotation.id,
        clientId: user.id,
        name: `${title} — ${last}`,
        status: projectStatus,
        progress: projectStatus === "COMPLETED" ? 100 : projectStatus === "NOT_STARTED" ? 0 : int(10, 90),
        startDate: new Date(joined.getTime() + 2 * DAY),
        completedAt: projectStatus === "COMPLETED" ? new Date(Math.min(now - DAY, joined.getTime() + 30 * DAY)) : null,
        createdAt: joined,
      },
    });

    // Up to three milestones, each with one payment attempt.
    const parts = paysToday ? 1 : int(1, 3);
    for (let m = 0; m < parts; m++) {
      const provider: PaymentProvider = rand() < 0.8 ? "RAZORPAY" : "STRIPE";
      let amountRupees = Math.round(totalRupees / parts / 500) * 500 || 500;
      let status: PaymentStatus;
      let paidAt: Date | null;
      if (paysToday) {
        amountRupees = todaySplit[todayIdx++];
        status = "PAID";
        paidAt = new Date(today.getTime() + Math.floor(((todayIdx) / (todaySplit.length + 1)) * sinceMidnight));
      } else {
        status = pick(["PAID", "PAID", "PAID", "PAID", "PAID", "PAID", "FAILED", "PENDING", "REFUNDED"] as const);
        // Paid after sign-up, never today (today's total is fixed above).
        const earliest = joined.getTime() + DAY * (m + 1);
        const latest = today.getTime() - 60_000;
        const span = latest - earliest;
        const at = span > DAY ? earliest + Math.floor(rand() * span) : latest - Math.floor(rand() * 3 * DAY);
        paidAt = status === "PAID" || status === "REFUNDED" ? new Date(at) : null;
      }
      const amount = amountRupees * 100;
      const milestone = await db.milestone.create({
        data: {
          quotationId: quotation.id,
          title: m === 0 ? "Advance" : m === parts - 1 ? "Final payment" : `Milestone ${m}`,
          kind: m === 0 ? "ADVANCE" : m === parts - 1 ? "FINAL" : "MILESTONE",
          amount,
          order: m,
          status: status === "PAID" || status === "REFUNDED" ? "PAID" : "PENDING",
          paidAt,
        },
      });
      await db.payment.create({
        data: {
          userId: user.id,
          milestoneId: milestone.id,
          provider,
          providerOrderId: ref(provider === "RAZORPAY" ? "order" : "cs"),
          providerPaymentId: paidAt ? ref(provider === "RAZORPAY" ? "pay" : "pi") : null,
          amount,
          currency: "INR",
          status,
          failureReason: status === "FAILED" ? "Demo: card declined" : null,
          refundedAmount: status === "REFUNDED" ? amount : 0,
          paidAt,
          createdAt: paidAt ?? new Date(joined.getTime() + DAY),
        },
      });
      payments++;
    }
  }

  const check = await db.payment.aggregate({ where: { user: { email: { endsWith: `@${DOMAIN}` } }, status: "PAID", paidAt: { gte: today } }, _sum: { amount: true } });
  console.log(`✓ ${CUSTOMERS} demo customers, ${payments} payments`);
  console.log(`✓ today's demo earnings: ₹${((check._sum.amount ?? 0) / 100).toLocaleString("en-IN")}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
