import Link from "next/link";
import manifest from "@/extension/manifest.json";
import { PreloadFonts } from "@/components/design/PreloadFonts";
import s from "./privacy.module.css";

export const metadata = {
  title: "Privacy — Bad Seed",
  description: "What the Bad Seed extension and website read, keep and send.",
};

/** The main claims are checked against the code by tests/extension-store.test.ts. Change the code first, then this page and the date. */
const LAST_CHANGED = "December 23, 2026";
const ISSUES_URL = "https://github.com/Vedu-2011/bad-seed/issues";

/** One reason per permission in the manifest. A permission with no reason here fails the test. */
const WHY: Record<string, string> = {
  activeTab: "lets it read the page you have open, only after you click the Bad Seed icon. It can't see your other tabs.",
  scripting: "lets it put the answer card on that page.",
  storage: "lets it remember the state you picked.",
};

export default function Privacy() {
  return (
    <>
      <PreloadFonts />
      <h1>What the extension reads, keeps and sends</h1>
      <p className={`lead ${s.intro}`}>There are no accounts, ads or trackers. I don't sell or share your data. The website works differently, so it has its own part below.</p>
      <dl className={`packet ${s.label}`}>
        <div><dt>Reads</dt><dd>The shop page you have open, when you press “Check this page”.</dd></div>
        <div><dt>Keeps</dt><dd>The state in the picker. It stays in your browser.</dd></div>
        <div><dt>Sends</dt><dd>Nothing. The plant lists are inside the extension, so it checks the page on your computer.</dd></div>
      </dl>

      <h2>The extension reads one page</h2>
      <p>It does nothing until you click its icon and press “Check this page”. Then it reads:</p>
      <ul>
        <li>the product's name, from the page's title, main heading and product details</li>
        <li>the botanical name, if the page has one. It looks through the page's text for a line like “Botanical name”, and at the headings and links around it to skip other products</li>
        <li>the page's full address, so “Report this listing” can put it in your draft</li>
        <li>what you type in that draft, so the email link and “Copy draft” match it</li>
      </ul>
      <p>It uses them to build the card and the draft, and doesn't save them. The card sits on the shop's page, so the shop's own code could see it: the plant, the answer, your state and the report draft, with anything you type in it. Press “Close” to take it off.</p>

      <h2>It keeps your state</h2>
      <p>The state in the picker is saved in Chrome on that computer. It is California until you change it. It is not synced to your Google account. Remove the extension and Chrome deletes it.</p>

      <h2>It sends nothing by itself</h2>
      <p>The extension never contacts me or anyone else. Something leaves only when you choose to:</p>
      <ul>
        <li>“Open in my email app” hands the draft to your email app. You decide whether to send it.</li>
        <li>“Copy swap” and “Copy draft” put text on your clipboard.</li>
        <li>A link, like a list's source, opens that website, which sees your visit like any other. The link doesn't tell it which shop page you came from.</li>
      </ul>

      <h2>What it asks Chrome for</h2>
      <ul>
        {manifest.permissions.map((p) => <li key={p}><strong>{p}</strong> {WHY[p]}</li>)}
      </ul>

      <h2>This website is different</h2>
      <p>If you paste a plant list here, the list and your state go to my website's server, inside the page's address, so it can check them. My code doesn't save them. Vercel, the company that hosts the site, keeps its own logs of visits, which can include page addresses and your IP address. I can open some of those logs too. The address also stays in your browser's history.</p>
      <p>The site sets no cookies. The home page notes in your browser tab that you saw the opening and how far you scrolled. It also looks at the name of your graphics chip to decide whether to show the 3D pod. Neither is sent to me. The <Link href="/demo-shop">demo shop</Link> checks plants on your computer, like the extension.</p>

      <h2>For the Chrome Web Store</h2>
      <p>In the store's words, the extension handles website content (the page details above), location (only the state in the picker) and personal information (only if you type some in the report draft, like your name). I use them to check the plant and write your draft, and for nothing else. I never see them.</p>
      <p>The use of information received from Google APIs will adhere to the <a href="https://developer.chrome.com/docs/webstore/program-policies/limited-use" target="_blank" rel="noreferrer">Chrome Web Store User Data Policy</a>, including the Limited Use requirements.</p>
      <p>If the extension comes from the store, Google handles the download and shows me totals, like how many people installed it.</p>

      <h2>Questions or changes</h2>
      <p>Ask me <a href={ISSUES_URL} target="_blank" rel="noreferrer">on GitHub</a>. Anyone can read what you write there. If any of this changes, I'll change this page too.</p>
      <p className="note">Last changed {LAST_CHANGED}.</p>
    </>
  );
}
