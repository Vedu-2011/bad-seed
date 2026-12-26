import type { Metadata } from "next";
import { loadBundle } from "@/lib/data";
import { readWords } from "@/lib/copy";
import { SiteFrame } from "@/components/design/SiteFrame";
import { Helper } from "@/components/helper/Helper";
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
        <SiteFrame checked={readWords(b.entries, b.as_of)} isSample={b.is_sample}>{children}</SiteFrame>
        <Helper />
      </body>
    </html>
  );
}
