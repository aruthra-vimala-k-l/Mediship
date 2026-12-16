export type Mode = "pickup" | "delivery";
export type Status = "open" | "accepted";

export type MedRequest = {
  id: string;
  medicine: string;
  quantity: number;
  mode: Mode;
  area: string;
  status: Status;
  acceptedBy?: string;
  createdAt: number;
  acceptedAt?: number;
};

// v1 keeps requests in server memory so the loop can be tried with zero setup.
// Next step: swap this for a real database (see README).
const g = globalThis as unknown as { __mediship?: Map<string, MedRequest> };
const db = (g.__mediship ??= new Map<string, MedRequest>());

const EXPIRY_MS = 30 * 60 * 1000;

function prune() {
  const now = Date.now();
  for (const [id, r] of db) if (now - r.createdAt > EXPIRY_MS) db.delete(id);
}

export function createRequest(
  input: Pick<MedRequest, "medicine" | "quantity" | "mode" | "area">,
): MedRequest {
  prune();
  const r: MedRequest = {
    ...input,
    id: crypto.randomUUID().slice(0, 8),
    status: "open",
    createdAt: Date.now(),
  };
  db.set(r.id, r);
  return r;
}

export function getRequest(id: string) {
  prune();
  return db.get(id);
}

export function listOpen(area?: string) {
  prune();
  return [...db.values()]
    .filter((r) => r.status === "open")
    .filter((r) => !area || r.area.toLowerCase() === area.toLowerCase())
    .sort((a, b) => b.createdAt - a.createdAt);
}

// First pharmacy to accept wins.
export function accept(id: string, pharmacy: string) {
  const r = db.get(id);
  if (!r) return { ok: false as const, reason: "not_found" };
  if (r.status === "accepted") return { ok: false as const, reason: "taken", request: r };
  r.status = "accepted";
  r.acceptedBy = pharmacy;
  r.acceptedAt = Date.now();
  return { ok: true as const, request: r };
}
