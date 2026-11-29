import { NextResponse } from "next/server";
import { aiProvider, analyzeMealImage } from "@/lib/vision";

export const runtime = "nodejs";
export const maxDuration = 120;

const ALLOWED = ["image/jpeg", "image/png", "image/webp", "image/gif"] as const;

export async function GET() {
  return NextResponse.json({ provider: aiProvider() ?? "demo" });
}

export async function POST(req: Request) {
  try {
    const { image, mediaType } = (await req.json()) as { image?: string; mediaType?: string };
    if (!image || typeof image !== "string") return NextResponse.json({ error: "Aucune image reçue." }, { status: 400 });
    const type = (ALLOWED as readonly string[]).includes(mediaType ?? "") ? (mediaType as (typeof ALLOWED)[number]) : "image/jpeg";
    const data = image.replace(/^data:[^;]+;base64,/, "");
    if (data.length > 7_000_000) return NextResponse.json({ error: "Image trop lourde (max ~5 Mo)." }, { status: 413 });
    const result = await analyzeMealImage(data, type);
    return NextResponse.json(result);
  } catch (e) {
    const message = e instanceof Error ? e.message : "Erreur inconnue";
    console.error("[analyze]", message);
    return NextResponse.json({ error: `Analyse impossible : ${message}` }, { status: 500 });
  }
}
