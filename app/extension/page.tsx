import Link from "next/link";

export const metadata = { title: "Get the Bad Seed extension" };

export default function Extension() {
  return (
    <>
      <h1>The Bad Seed extension</h1>
      <p className="lead">Open a plant page at a shop. Click the icon. A small card tells you if that plant is banned or on an invasive list in your state.</p>
      <p><a className="btn pill" href="/bad-seed-extension.zip" download>Download the extension (zip)</a></p>
      <h2>Install in 4 steps</h2>
      <ol>
        <li>Unzip the file.</li>
        <li>In Chrome, open <code>chrome://extensions</code> and turn on Developer mode.</li>
        <li>Click “Load unpacked” and choose the unzipped folder.</li>
        <li>Open a plant page, click the Bad Seed icon, pick your state, press “Check this page”.</li>
      </ol>
      <p>No install? <Link href="/demo-shop">Try the card on the made-up demo shop.</Link></p>
      <h2>Privacy</h2>
      <p>It only reads the page you have open, on your computer. It never opens other pages, clicks, or adds to a cart. The basic check sends nothing anywhere.</p>
      <p className="note">Lists: federal + CA, OR, WA, with dates and sources on each verdict.</p>
    </>
  );
}
