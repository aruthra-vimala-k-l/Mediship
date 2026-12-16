"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";

export default function RequestPage() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setErr("");
    const f = new FormData(e.currentTarget);
    const res = await fetch("/api/requests", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        medicine: f.get("medicine"),
        quantity: f.get("quantity"),
        mode: f.get("mode"),
        area: f.get("area"),
      }),
    });
    if (!res.ok) {
      setErr("Please fill in the medicine and your area.");
      setBusy(false);
      return;
    }
    const r = await res.json();
    router.push(`/track?id=${r.id}`);
  }

  return (
    <form className="card" onSubmit={submit}>
      <h1>What do you need?</h1>
      <label>Medicine or item
        <input name="medicine" placeholder="e.g. paracetamol 650, waterproof bandage" required />
      </label>
      <label>Quantity
        <input name="quantity" type="number" min={1} max={20} defaultValue={1} />
      </label>
      <label>Your area
        <input name="area" placeholder="e.g. Velachery" required />
      </label>
      <fieldset>
        <legend>How do you want it?</legend>
        <label className="inline"><input type="radio" name="mode" value="pickup" defaultChecked /> Pickup</label>
        <label className="inline"><input type="radio" name="mode" value="delivery" /> Delivery</label>
      </fieldset>
      <p className="note">Over-the-counter only in v1. Don't enter prescription details here.</p>
      {err && <p className="err">{err}</p>}
      <button className="btn" disabled={busy}>{busy ? "Sending..." : "Send to nearby pharmacies"}</button>
    </form>
  );
}
