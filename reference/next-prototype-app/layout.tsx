import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";

export const metadata: Metadata = {
  title: "MediShip",
  description: "Need a medicine now? Ask nearby pharmacies at once.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <header className="top">
          <Link href="/" className="logo">MediShip</Link>
          <Link href="/pharmacy" className="link">I'm a pharmacy</Link>
        </header>
        <main>{children}</main>
        <footer className="foot">
          v1 prototype. Over-the-counter medicines only. Pharmacists make every dispensing decision.
        </footer>
      </body>
    </html>
  );
}
