import { NextResponse } from "next/server";
import { getDb } from "@/lib/db/schema";

const startedAt = Date.now();

export async function GET() {
  try {
    const db = getDb();
    const row = db.prepare("SELECT 1 as ok").get() as { ok: number } | undefined;
    if (!row || row.ok !== 1) {
      return NextResponse.json({ status: "degraded" }, { status: 503 });
    }
    return NextResponse.json({
      status: "ok",
      service: "no-bluff",
      runtime: process.env.VERCEL ? "vercel-serverless-tmp" : "local-node",
      uptimeSeconds: Math.round((Date.now() - startedAt) / 1000),
      timestamp: new Date().toISOString(),
    });
  } catch {
    return NextResponse.json({ status: "error" }, { status: 500 });
  }
}
