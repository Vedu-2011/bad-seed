import type { Metadata } from "next";
import { loadBundle, newestRead } from "@/lib/data";
import { formatAsOf } from "@/lib/copy";
import "./globals.css";

export const metadata: Metadata = {
  title: "Bad Seed — is this plant banned where you live?",
  description: "Paste a plant list or shop with the extension. Bad Seed checks each plant against your state's noxious and invasive lists.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const b = loadBundle();
  return (
    <html lang="en" suppressHydrationWarning>{/* the home page adds a class before React starts */}
      <head>
        {/* the headline font first, so the big number does not jump when it arrives */}
        <link rel="preload" href="/design/fonts/bricolage-latin.woff2" as="font" type="font/woff2" crossOrigin="anonymous" />
        <link rel="icon" href="/design/favicon.svg" type="image/svg+xml" />
      </head>
      <body>
        <header className="top">
          {/* Plain links on purpose: a full page load clears the demo card that the extension script adds. */}
          <a href="/" className="mark">Bad Seed</a>
          <nav aria-label="Main">
            <a href="/audit"><span className="wide">Shop </span><span className="core">audit</span></a>
            <a href="/method">How it works</a>
            <a href="/extension" className="pill"><span className="wide">Get the </span><span className="core">extension</span></a>
          </nav>
        </header>
        {b.is_sample && <p className="sample" role="note">SAMPLE DATA — these lists are made up for testing. Not real law.</p>}
        <main>{children}</main>
        <footer>
          <p>Lists checked: {b.is_sample ? "SAMPLE data" : formatAsOf(newestRead(b.as_of))}. <a href="/method#sources">Sources</a></p>
          <p>Not legal advice. Check with your state agriculture office before you buy or sell.</p>
        </footer>
      </body>
    </html>
  );
}
