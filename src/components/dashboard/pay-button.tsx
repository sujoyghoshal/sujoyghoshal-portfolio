"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";

type RazorpayOptions = Record<string, unknown> & { handler: (r: RazorpayResponse) => void };
type RazorpayResponse = { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string };
declare global {
  interface Window {
    Razorpay?: new (o: RazorpayOptions) => { open: () => void; on: (ev: string, cb: (r: { error: { description: string } }) => void) => void };
  }
}

function loadRazorpay() {
  return new Promise<void>((resolve, reject) => {
    if (window.Razorpay) return resolve();
    const s = document.createElement("script");
    s.src = "https://checkout.razorpay.com/v1/checkout.js";
    s.onload = () => resolve();
    s.onerror = () => reject(new Error("Could not load Razorpay Checkout."));
    document.body.appendChild(s);
  });
}

async function post<T>(url: string, body: unknown): Promise<T> {
  const res = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error ?? "Request failed");
  return data as T;
}

/** Only the milestone ID is sent — the server decides the amount. */
export function PayButton({ milestoneId, providers, label }: { milestoneId: string; providers: ("RAZORPAY" | "STRIPE")[]; label: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ tone: "error" | "ok"; text: string } | null>(null);

  async function payRazorpay() {
    setBusy("RAZORPAY");
    setMsg(null);
    try {
      await loadRazorpay();
      const o = await post<{ keyId: string; orderId: string; amount: number; currency: string; name: string; description: string; prefill: Record<string, string> }>(
        "/api/payments/razorpay/order",
        { milestoneId },
      );
      const rzp = new window.Razorpay!({
        key: o.keyId,
        order_id: o.orderId,
        amount: o.amount,
        currency: o.currency,
        name: o.name,
        description: o.description,
        prefill: o.prefill,
        theme: { color: "#0a0a0a" },
        modal: {
          ondismiss: () => {
            setBusy(null);
            post("/api/payments/razorpay/failed", { orderId: o.orderId, reason: "Checkout closed" }).catch(() => {});
          },
        },
        handler: async (r: RazorpayResponse) => {
          try {
            const v = await post<{ status: string }>("/api/payments/razorpay/verify", r);
            setMsg({ tone: "ok", text: v.status === "PAID" ? "Payment successful — your invoice is ready." : "Payment is processing. We'll update you shortly." });
            router.refresh();
          } catch (e) {
            setMsg({ tone: "error", text: (e as Error).message });
          } finally {
            setBusy(null);
          }
        },
      });
      rzp.on("payment.failed", (r) => {
        setMsg({ tone: "error", text: r.error.description || "Payment failed." });
        post("/api/payments/razorpay/failed", { orderId: o.orderId, reason: r.error.description }).catch(() => {});
      });
      rzp.open();
    } catch (e) {
      setMsg({ tone: "error", text: (e as Error).message });
      setBusy(null);
    }
  }

  async function payStripe() {
    setBusy("STRIPE");
    setMsg(null);
    try {
      const { url } = await post<{ url: string }>("/api/payments/stripe/checkout", { milestoneId });
      window.location.assign(url);
    } catch (e) {
      setMsg({ tone: "error", text: (e as Error).message });
      setBusy(null);
    }
  }

  if (!providers.length) return <p className="text-xs text-muted">Online payment isn&apos;t configured yet — we&apos;ll send payment details by email.</p>;

  return (
    <div className="flex flex-col items-end gap-2">
      <div className="flex flex-wrap justify-end gap-2">
        {providers.includes("RAZORPAY") && (
          <Button size="sm" onClick={payRazorpay} disabled={!!busy}>
            {busy === "RAZORPAY" && <Loader2 className="animate-spin" />} {label} · Razorpay
          </Button>
        )}
        {providers.includes("STRIPE") && (
          <Button size="sm" variant={providers.includes("RAZORPAY") ? "outline" : "primary"} onClick={payStripe} disabled={!!busy}>
            {busy === "STRIPE" && <Loader2 className="animate-spin" />} {label} · {providers.includes("RAZORPAY") ? "Card (Stripe)" : "Stripe"}
          </Button>
        )}
      </div>
      {msg && <p className={`text-xs ${msg.tone === "error" ? "text-red-500" : "text-emerald-500"}`}>{msg.text}</p>}
    </div>
  );
}
