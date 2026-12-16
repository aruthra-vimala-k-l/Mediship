"use client";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import type { MedRequest } from "@/lib/store";

function Track() {
  const id = useSearchParams().get("id");
  const [r, setR] = useState<MedRequest | null>(null);
  const [missing, setMissing] = useState(false);

  useEffect(() => {
    if (!id) return;
    let stop = false;
    async function poll() {
      const res = await fetch(`/api/requests?id=${id}`);
      if (stop) return;
      if (res.status === 404) return setMissing(true);
      const data: MedRequest = await res.json();
      setR(data);
      if (data.status === "open") setTimeout(poll, 2000);
    }
    poll();
    return () => { stop = true; };
  }, [id]);

  if (!id || missing) return <section className="card"><h1>Request not found</h1><p>It may have expired.</p></section>;
  if (!r) return <section className="card"><p>Loading...</p></section>;

  return (
    <section className="card">
      <h1>{r.quantity} x {r.medicine}</h1>
      <p className="note">{r.area} · {r.mode}</p>
      {r.status === "open" ? (
        <p className="pulse">Waiting for a nearby pharmacy to accept...</p>
      ) : (
        <div className="ok">
          <strong>{r.acceptedBy}</strong> has it and accepted your request.
          <p>{r.mode === "pickup" ? "Head over to pick it up." : "They'll arrange delivery."}</p>
        </div>
      )}
    </section>
  );
}

export default function TrackPage() {
  return <Suspense><Track /></Suspense>;
}
