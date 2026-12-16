import { NextResponse } from "next/server";
import { accept } from "@/lib/store";

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const id = String(body?.id ?? "");
  const pharmacy = String(body?.pharmacy ?? "").trim().slice(0, 60);
  if (!id || !pharmacy) {
    return NextResponse.json({ error: "id and pharmacy are required" }, { status: 400 });
  }
  const res = accept(id, pharmacy);
  if (res.ok) return NextResponse.json(res.request);
  return NextResponse.json({ error: res.reason }, { status: res.reason === "taken" ? 409 : 404 });
}
