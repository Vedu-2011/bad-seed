import type { Metadata } from "next";
import Link from "next/link";
import { loadBundle } from "@/lib/data";
import { formatAsOf } from "@/lib/copy";
import "./globals.css";

export const metadata: Metadata = {
  title: "Bad Seed — is this plant banned where you live?",
  description: "Paste a plant list or shop with the extension. Bad Seed checks each plant against your state's noxious and invasive lists.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const b = loadBundle();
  return (
    <html lang="en">
      <head>
        <link rel="icon" href="/design/favicon.svg" type="image/svg+xml" />
      </head>
      <body>
        <header className="top">
          <Link href="/" className="mark">Bad Seed</Link>
          <nav aria-label="Main">
            <Link href="/audit">Shop audit</Link>
            <Link href="/method">How it works</Link>
            <Link href="/extension" className="pill">Get the extension</Link>
          </nav>
        </header>
        {b.is_sample && <p className="sample" role="note">SAMPLE DATA — these lists are made up for testing. Not real law.</p>}
        <main>{children}</main>
        <footer>
          <p>Lists checked: {b.is_sample ? "SAMPLE data" : formatAsOf(b.as_of)}. <Link href="/method#sources">Sources</Link></p>
          <p>Not legal advice. Check with your state agriculture office before you buy or sell.</p>
        </footer>
      </body>
    </html>
  );
}
