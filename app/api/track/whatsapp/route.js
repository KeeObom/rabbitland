import { NextResponse } from "next/server";
import { hasSupabase, sb } from "@/lib/supabase";

const SOURCES = ["bubble", "order", "availability", "checkout", "training", "contact", "payment-help", "other"];
const BOTS = /bot|crawl|spider|slurp|preview|facebookexternalhit|whatsapp\//i;

export async function POST(request) {
  if (!hasSupabase) return new NextResponse(null, { status: 204 });
  if (BOTS.test(request.headers.get("user-agent") || "")) return new NextResponse(null, { status: 204 });

  let body;
  try {
    const raw = await request.text();
    if (raw.length > 2000) return new NextResponse(null, { status: 413 });
    body = JSON.parse(raw);
  } catch {
    return new NextResponse(null, { status: 400 });
  }

  const page = String(body.page || "/").slice(0, 200);
  if (!page.startsWith("/") || page.startsWith("/admin")) return new NextResponse(null, { status: 204 });
  const source = SOURCES.includes(body.source) ? body.source : "other";
  const message = String(body.message || "").slice(0, 500) || null;

  try {
    await sb("whatsapp_taps", { method: "POST", prefer: "return=minimal", body: { page, source, message } });
  } catch (err) {
    // Table not created yet (migration 004) — ignore quietly
    console.error("WhatsApp tap not saved:", err.message);
  }
  return new NextResponse(null, { status: 204 });
}
