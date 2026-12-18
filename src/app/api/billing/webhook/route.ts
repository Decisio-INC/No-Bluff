import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { writeAuditLog } from "@/lib/db/repository";
import { getDb } from "@/lib/db/schema";
import { ensureSeeded } from "@/lib/db/seed";
import { generateId } from "@/lib/security/crypto";

export function verifyStripeWebhookSignature(
  rawBody: string,
  signatureHeader: string | null,
  webhookSecret: string
): boolean {
  if (!signatureHeader || !webhookSecret) return false;
  const parts = Object.fromEntries(
    signatureHeader.split(",").map((kv) => {
      const [k, v] = kv.trim().split("=");
      return [k, v];
    })
  );
  const timestamp = parts.t;
  const v1 = parts.v1;
  if (!timestamp || !v1 || !/^[0-9a-f]{64}$/i.test(v1)) return false;

  const signedPayload = `${timestamp}.${rawBody}`;
  const expected = crypto
    .createHmac("sha256", webhookSecret)
    .update(signedPayload)
    .digest("hex");

  const a = Buffer.from(v1, "hex");
  const b = Buffer.from(expected, "hex");
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export async function POST(req: Request) {
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!webhookSecret) {
    return NextResponse.json(
      { error: "STRIPE_WEBHOOK_SECRET non configuré sur cet environnement." },
      { status: 503 }
    );
  }

  const rawBody = await req.text();
  const sig = req.headers.get("stripe-signature");
  if (!verifyStripeWebhookSignature(rawBody, sig, webhookSecret)) {
    return NextResponse.json({ error: "Signature Stripe invalide." }, { status: 400 });
  }

  const event = JSON.parse(rawBody) as {
    type?: string;
    data?: {
      object?: {
        id?: string;
        amount_total?: number;
        metadata?: { userId?: string; plan?: string };
      };
    };
  };

  const db = getDb();
  ensureSeeded(db);
  const now = new Date().toISOString();

  if (event.type === "checkout.session.completed") {
    const userId = event.data?.object?.metadata?.userId;
    const plan = event.data?.object?.metadata?.plan;
    if (userId && (plan === "PREMIUM" || plan === "GOLD")) {
      const dailyLimit = plan === "GOLD" ? 150 : 50;
      db.prepare(
        "UPDATE subscriptions SET plan = ?, status = 'ACTIVE', daily_likes_limit = ?, updated_at = ? WHERE user_id = ?"
      ).run(plan, dailyLimit, now, userId);
      db.prepare(
        `INSERT INTO payments (id, user_id, amount_cents, currency, kind, status, provider_ref, invoice_number, created_at)
         VALUES (?, ?, ?, 'EUR', 'SUBSCRIPTION', 'SUCCEEDED', ?, ?, ?)`
      ).run(
        generateId("pay"),
        userId,
        Number(event.data?.object?.amount_total || (plan === "GOLD" ? 2990 : 1490)),
        event.data?.object?.id || null,
        `STRIPE-${Date.now().toString().slice(-6)}`,
        now
      );
      writeAuditLog(db, "stripe-webhook", "STRIPE_SUBSCRIPTION_ACTIVATED", "USER", userId, {
        plan,
      });
    }
  } else if (event.type === "customer.subscription.deleted") {
    const userId = event.data?.object?.metadata?.userId;
    if (userId) {
      db.prepare(
        "UPDATE subscriptions SET plan = 'FREE', status = 'CANCELED', daily_likes_limit = 10, updated_at = ? WHERE user_id = ?"
      ).run(now, userId);
      writeAuditLog(db, "stripe-webhook", "STRIPE_SUBSCRIPTION_CANCELED", "USER", userId);
    }
  }

  return NextResponse.json({ received: true });
}
