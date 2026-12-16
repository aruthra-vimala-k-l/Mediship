import { NextResponse } from "next/server";
import { createRequest, getRequest, listOpen, type Mode } from "@/lib/store";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (id) {
    const r = getRequest(id);
    return r ? NextResponse.json(r) : NextResponse.json({ error: "not_found" }, { status: 404 });
  }
  return NextResponse.json(listOpen(searchParams.get("area") ?? undefined));
}

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const medicine = String(body?.medicine ?? "").trim().slice(0, 80);
  const area = String(body?.area ?? "").trim().slice(0, 60);
  const quantity = Math.min(Math.max(Number(body?.quantity) || 1, 1), 20);
  const mode: Mode = body?.mode === "delivery" ? "delivery" : "pickup";
  if (!medicine || !area) {
    return NextResponse.json({ error: "medicine and area are required" }, { status: 400 });
  }
  return NextResponse.json(createRequest({ medicine, quantity, mode, area }), { status: 201 });
}
