import type { Metadata } from "next";
import Link from "next/link";
import { Flower2 } from "lucide-react";
import "@fontsource-variable/plus-jakarta-sans/index.css";
import "@fontsource-variable/playfair-display/index.css";
import { Install } from "@/components/install";
import Image from "next/image";
import { InstagramLink } from "@/components/ui";
import { Navigation } from "@/components/navigation";
import { localDemo } from "@/lib/demo";
import "./globals.css";

export const metadata: Metadata = {
  title: "D'Crafts | Handmade flowers",
  description: "Handmade chenille flowers and bouquets in the Philippines.",
};
export default function RootLayout({ children }: LayoutProps<"/">) {
  if (process.env.VERCEL_ENV === "preview" && !process.env.NEXT_PUBLIC_SUPABASE_URL)
    return (
      <html lang="en">
        <body>
          <main className="mx-auto grid min-h-screen max-w-7xl items-center gap-8 p-6 md:grid-cols-2 md:p-12">
            <div>
              <p className="brand"><Flower2 aria-hidden="true" /> D’Crafts</p>
              <h1 className="my-6 text-5xl">Handmade flowers that stay in bloom</h1>
              <p className="mb-6">We make chenille bouquets by hand in the Philippines. Online ordering opens soon. Visit our studio on Instagram for colors and availability.</p>
              <InstagramLink className="button primary" />
            </div>
            <Image src="/images/bouquet-mixed-garden.webp" alt="A mixed bouquet of handmade chenille flowers" width={900} height={1100} className="w-full rounded-3xl object-cover" preload />
          </main>
        </body>
      </html>
    );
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
