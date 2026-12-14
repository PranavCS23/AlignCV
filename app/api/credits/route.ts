import { NextRequest, NextResponse } from "next/server";
import { FREE_CREDITS, creditResponseHeaders, getRemainingCredits } from "@/lib/credits";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  const remaining = getRemainingCredits(request);
  return NextResponse.json(
    { remaining, total: FREE_CREDITS, plan: "free-testing", persistence: "signed-browser-cookie" },
    { headers: creditResponseHeaders(remaining) }
  );
}
