"use client";
import type { ReactNode } from "react";
import { usePathname } from "next/navigation";
import { PreloadFonts } from "./PreloadFonts";

/** The menu and footer every page shares. The home page has its own, so it gets only the page. */
export function SiteFrame({ checked, isSample, children }: { checked: string; isSample: boolean; children: ReactNode }) {
  const isHome = usePathname() === "/";
  const banner = isSample && <p className="sample" role="note">SAMPLE DATA — these lists are made up for testing. Not real law.</p>;
  if (isHome) return <>{banner}{children}</>;
  return (
    <>
      <PreloadFonts />
      <header className="top">
        {/* Plain links on purpose: a full page load clears the demo card that the extension script adds. */}
        <a href="/" className="mark"><i aria-hidden="true" />Bad Seed</a>
        <nav aria-label="Main">
          <a href="/audit"><span className="wide">Shop </span><span className="core">audit</span></a>
          <a href="/method">How it works</a>
          <a href="/extension"><span className="wide">Get the </span><span className="core">extension</span></a>
        </nav>
      </header>
      {banner}
      <main>{children}</main>
      <footer className="foot">
        <p>Lists checked: {isSample ? "SAMPLE data" : checked}. <a href="/method#sources">Sources</a> · <a href="/privacy">Privacy</a></p>
        <p>Not legal advice. Check with your state agriculture office before you buy or sell.</p>
      </footer>
    </>
  );
}
