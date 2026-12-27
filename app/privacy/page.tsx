import { pageMeta } from "@/lib/site";
import { PreloadFonts } from "@/components/design/PreloadFonts";
import Link from "next/link";

export const metadata = pageMeta({
  path: "/privacy",
  title: "Privacy — Bad Seed",
  description: "What the Bad Seed site and extension read, where it goes, and what stays on your computer.",
});

const ISSUES = "https://github.com/Vedu-2011/bad-seed/issues";
const HOST_NOTICE = "https://vercel.com/legal/privacy-notice";

/* Every line here is something the code does. tests/privacy-page.test.ts fails if the code starts doing something this page doesn't say. */
export default function Privacy() {
  return (
    <>
      <PreloadFonts />
      <h1>Privacy</h1>
      <p className="lead">There are no accounts, no ads and no tracking. The plant list you paste goes to my site to be checked, and I don't save it. The extension sends nothing.</p>
      <p className="note">Last updated December 27, 2026.</p>

      <h2>When you paste a list</h2>
      <p>Your list and your state are put in the address of the answer page. That address goes to my site's server, which checks the names and sends back the answers. My code doesn't save the list, and no AI service or other company is asked about it.</p>
      <p>Because the list is in the address, it stays in your browser history, and anyone you send the link to can read it. It can also be in my host's records of page visits (more on that below). So paste plant names only. Leave out your name, address or order details.</p>
      <p>When I can't tell, or I guess the wrong plant, you can type a plant's name in the small box under the question. Your browser gets my list of plant names, the same file for everyone, and checks the name on your device. What you type in that box isn't sent to my server and isn't saved.</p>

      <h2>The company that runs the server</h2>
      <p>This site is hosted by Vercel. Like any host, Vercel gets your IP address, the kind of browser you use and the address of each page you open, so it can send you the page and keep the site running. It keeps short-term records of page visits, which I can look at to fix problems. How long Vercel keeps things is up to Vercel: <a href={HOST_NOTICE} target="_blank" rel="noreferrer">read its privacy notice</a>.</p>

      <h2>What stays on your device</h2>
      <p>The site doesn't use cookies, and it doesn't save anything in your browser. What stays is what your browser keeps for any site: your history, and copies of pages and pictures so they open faster.</p>
      <p>The site only puts something on your clipboard when you press a copy button. It never reads your clipboard. There is nowhere to upload a photo or a file.</p>

      <h2>The extension</h2>
      <p>The extension reads the page you have open only when you press “Check this page”. It looks at the plant name and the words around it, on your computer, and asks if it has the right plant. Then it checks that plant against lists that came with the download. It sends nothing to me or to anyone else.</p>
      <p>It saves one thing in Chrome on your computer: the state you picked. It doesn't keep a history of the pages you check. The card sits on top of the shop's page. The shop can tell it is there, and a shop that tried hard could work out what it says, including your state, and could see the keys you press while you type in it.</p>

      <h2>Reports to a state office</h2>
      <p>“Report this listing” writes a draft on your screen. I never send it and I never see it. If you open it in your email app, it goes from your own email address, and the office you send it to will see that address. In the extension, the draft includes the address of the shop page. You can read and change every word first.</p>

      <h2>Links to other sites</h2>
      <p>Links go to places like state offices, the USDA and the studies I used. Once you are on their site, their rules apply. They may see that you came from Bad Seed, but not the list you pasted.</p>

      <h2>If you are young</h2>
      <p>Bad Seed never asks for your name, age, school or email. If you are a kid, ask a grown-up before you send a report or post on GitHub.</p>

      <h2>How to remove your information</h2>
      <p>I have no saved lists or accounts to delete. To remove what is on your own device, clear the page from your browser history. To remove the state the extension saved, remove the extension from Chrome.</p>

      <h2>Questions</h2>
      <p>Ask on <a href={ISSUES} target="_blank" rel="noreferrer">the project's GitHub page</a>. You need a GitHub account, and anyone can read what you post there, so leave out anything private.</p>
      <p>If what the site does changes, I will change this page and the date at the top. <Link href="/method">How I check plants</Link></p>
    </>
  );
}
