import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentSession } from "@/lib/auth/session";
import { computeRealityCheck } from "@/lib/matching/reality-check";

const RealityCheckSchema = z.object({
  seekingGenders: z.array(z.string()).default(["Homme"]),
  minAge: z.number().min(18).max(99).default(25),
  maxAge: z.number().min(18).max(99).default(40),
  minHeightCm: z.number().nullable().optional(),
  maxHeightCm: z.number().nullable().optional(),
  minIncomeBracket: z.string().nullable().optional(),
  ignoreIncome: z.boolean().default(true),
  desiredSport: z.string().nullable().optional(),
  desiredTobacco: z.string().nullable().optional(),
  desiredBodyTypes: z.array(z.string()).optional(),
  desiredGoals: z.array(z.enum(["LIGHT", "STEADY", "MARRIAGE_FAMILY"])).optional(),
  singlesOnly: z.boolean().default(true),
});

export async function POST(req: Request) {
  const session = await getCurrentSession();
  if (!session) {
    return NextResponse.json({ error: "Non authentifié." }, { status: 401 });
  }

  try {
    const body = await req.json();
    const parsed = RealityCheckSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Critères statistiques invalides." }, { status: 400 });
    }
    const result = computeRealityCheck(parsed.data);
    return NextResponse.json(result);
  } catch {
    return NextResponse.json({ error: "Impossible de calculer la réalité statistique." }, { status: 500 });
  }
}
