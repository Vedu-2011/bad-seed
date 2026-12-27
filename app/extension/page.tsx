import { pageMeta } from "@/lib/site";
import { PreloadFonts } from "@/components/design/PreloadFonts";
import Link from "next/link";
import { loadStates } from "@/lib/data";
import { countStates } from "@/lib/states";

export const metadata = pageMeta({
  path: "/extension",
  title: "Get the Bad Seed extension",
  description: "A Chrome extension that reads the plant page you are on, asks if it has the right plant, and shows which lists in your state name that plant, with the source.",
});

export default function Extension() {
  const states = countStates(loadStates());
  return (
    <>
      <PreloadFonts />
      <h1>The Bad Seed extension</h1>
      <p className="lead">Open a plant page at a shop. Click the icon. A small card asks if it has the right plant. Say yes, and it tells you which lists in your state name it, with the source. It can also swap it for a native plant or start a report you send yourself.</p>
      <p><a className="btn pill" href="/bad-seed-extension.zip" download>Download the extension (zip)</a></p>
      <h2>Install in 4 steps, on a computer</h2>
      <ol>
        <li>Unzip the file.</li>
        <li>In Chrome, open <code>chrome://extensions</code> and turn on Developer mode.</li>
        <li>Click “Load unpacked” and choose the unzipped folder.</li>
        <li>Open a plant page. Click the puzzle piece at the top right of Chrome, then Bad Seed. Pick your state and press “Check this page”. If the card asks “Is this the plant?”, say yes only if it names the right one.</li>
      </ol>
      <p>No install, or on a phone? <Link href="/demo-shop">Try the card on the made-up demo shop.</Link></p>
      <h2>Privacy</h2>
      <p>It only reads the page you have open, on your computer. It never opens other pages, clicks, or adds to a cart. It sends nothing anywhere. “Report this listing” only writes a draft; you send it yourself. <Link href="/privacy">The whole privacy page</Link></p>
      <p className="note">Lists: the federal noxious weed list plus {states}, with the source and the day I read it on every flagged answer. <Link href="/method">How I decide</Link></p>
    </>
  );
}
