import type { Metadata } from "next";
import Link from "next/link";
import { Flower2 } from "lucide-react";
import "@fontsource-variable/plus-jakarta-sans/index.css";
import "@fontsource-variable/playfair-display/index.css";
import { Install } from "@/components/install";
import { Navigation } from "@/components/navigation";
import { localDemo } from "@/lib/demo";
import "./globals.css";

export const metadata: Metadata = {
  title: "D'Crafts | Handmade flowers",
  description: "Handmade chenille flowers and bouquets in the Philippines.",
};
export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en">
      <body>
        <Install />
        <a className="skip" href="#content">
          Skip to content
        </a>
        {localDemo() && (
          <div className="bg-[var(--sage)] px-3 py-2 text-center text-sm text-[var(--focus)]">
            Local demo · Sample prices and orders · No real payments ·{" "}
            <Link
              className="underline underline-offset-4 font-bold"
              href="/login"
            >
              Switch demo account
            </Link>
          </div>
        )}
        <header>
          <div className="wrap bar">
            <Link className="brand" href="/">
              <Flower2 aria-hidden="true" />
              D’Crafts
            </Link>
            <Link className="mobile-shortcut" href="/favorites">
              Favorites
            </Link>
            <Navigation />
          </div>
        </header>
        <main id="content" tabIndex={-1} className="wrap">
          {children}
        </main>
        <footer className="wrap">
          D’Crafts{" "}
          <div className="footer-links">
            {[
              "about",
              "contact",
              "faq",
              "privacy",
              "terms",
              "refund-policy",
              "install",
            ].map((s) => (
              <Link key={s} href={"/" + s}>
                {s === "faq" ? "FAQ" : s.replace("-", " ")}
              </Link>
            ))}
          </div>
        </footer>
      </body>
    </html>
  );
}
