import Link from "next/link";

export default function Home() {
  return (
    <section className="card hero">
      <h1>Need a medicine right now?</h1>
      <p>
        Tell us what you need. Nearby pharmacies see your request at once, and the first one that
        has it says yes.
      </p>
      <Link href="/request" className="btn">Ask nearby pharmacies</Link>
      <ol className="steps">
        <li>Type the medicine and your area</li>
        <li>Pick pickup or delivery</li>
        <li>A pharmacy that has it accepts</li>
      </ol>
    </section>
  );
}
