"use client";
import { useEffect, useState } from "react";
import type { MedRequest } from "@/lib/store";

export default function PharmacyPage() {
  const [name, setName] = useState("");
  const [area, setArea] = useState("");
  const [ready, setReady] = useState(false);
  const [items, setItems] = useState<MedRequest[]>([]);
  const [msg, setMsg] = useState("");

  useEffect(() => {
    setName(localStorage.getItem("ms_name") ?? "");
    setArea(localStorage.getItem("ms_area") ?? "");
    setReady(!!localStorage.getItem("ms_name") && !!localStorage.getItem("ms_area"));
  }, []);

  useEffect(() => {
    if (!ready) return;
    let stop = false;
    async function load() {
      const res = await fetch(`/api/requests?area=${encodeURIComponent(area)}`);
      if (!stop && res.ok) setItems(await res.json());
    }
    load();
    const t = setInterval(load, 2000);
    return () => { stop = true; clearInterval(t); };
  }, [ready, area]);

  function save(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim() || !area.trim()) return;
    localStorage.setItem("ms_name", name.trim());
    localStorage.setItem("ms_area", area.trim());
    setReady(true);
  }

  async function take(id: string) {
    const res = await fetch("/api/requests/accept", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, pharmacy: name }),
    });
    setMsg(res.ok ? "Accepted. The customer can see your shop name." : "Someone else got there first.");
    setItems((x) => x.filter((i) => i.id !== id));
  }

  if (!ready) {
    return (
      <form className="card" onSubmit={save}>
        <h1>Pharmacy inbox</h1>
        <label>Shop name<input value={name} onChange={(e) => setName(e.target.value)} required /></label>
        <label>Area you serve<input value={area} onChange={(e) => setArea(e.target.value)} required /></label>
        <button className="btn">See live requests</button>
      </form>
    );
  }

  return (
    <section className="card">
      <h1>Live requests in {area}</h1>
      <p className="note">{name} · only accept what you have in stock right now.</p>
      {msg && <p className="ok">{msg}</p>}
      {items.length === 0 && <p className="pulse">No open requests. This updates by itself.</p>}
      <ul className="list">
        {items.map((i) => (
          <li key={i.id}>
            <div><strong>{i.quantity} x {i.medicine}</strong><br /><span className="note">{i.mode}</span></div>
            <button className="btn small" onClick={() => take(i.id)}>I have it</button>
          </li>
        ))}
      </ul>
      <button className="link" onClick={() => { localStorage.clear(); setReady(false); }}>Change shop</button>
    </section>
  );
}
