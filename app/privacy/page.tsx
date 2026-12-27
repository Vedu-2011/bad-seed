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
const AI_NOTICE = "https://privacy.claude.com/en/articles/7996866-how-long-do-you-store-my-organization-s-data";
const TEST_HOST_NOTICE = "https://www.netlify.com/privacy/";
const COUNTER_NOTICE = "https://upstash.com/trust/privacy";

/* Every line here is something the code does. tests/privacy-page.test.ts fails if the code starts doing something this page doesn't say. */
export default function Privacy() {
  return (
    <>
      <PreloadFonts />
      <h1>Privacy</h1>
      <p className="lead">There are no accounts, no ads and no tracking. The plant list you paste goes to my site to be checked, and I don't save it. What you type in the chat goes to my server, and to Anthropic when the chat's AI is on. The extension sends nothing.</p>
      <p className="note">Last updated December 26, 2026.</p>

      <h2>When you paste a list</h2>
      <p>Your list and your state are put in the address of the answer page. That address goes to my site's server, which checks the names and sends back the answers. My code doesn't save the list, and no AI service or other company is asked about it, unless you open the chat on the answer page and ask it something. Then the list goes with your question.</p>
      <p>Because the list is in the address, it stays in your browser history, and anyone you send the link to can read it. It can also be in my host's records of page visits (more on that below). So paste plant names only. Leave out your name, address or order details.</p>
      <p>When I can't tell, you can type a plant's name in the small box under the answer. Your browser gets my list of plant names, the same file for everyone, and checks the name on your device. What you type in that box isn't sent to my server and isn't saved.</p>

      <h2 id="chat">When you use the chat</h2>
      <p>The chat is the round button at the bottom of each page. Nothing is sent until you press send or tap one of its questions. Then your message goes to my server with the last few messages of the chat, the state you picked, the plant list in the chat, that list as it was before the last change (so “undo” works) and the address of the page you are on.</p>
      <p>The chat's AI can be on or off. When it's off, my own rules read your message and nothing goes to Anthropic. When it's on, my server passes your message and those other things, but not the older list, to Anthropic, whose Claude AI picks what to look up. Either way my code checks the plants and writes every word of the reply, and it doesn't save your messages or your list on the server or in a log. What Anthropic keeps, and for how long, is up to its own policy: <a href={AI_NOTICE} target="_blank" rel="noreferrer">read how long it keeps things</a>. Leave names, addresses and anything private out of the chat.</p>
      <p>The chat stays in this browser tab, so it is still there when you open another page of the site. It is gone when you close the tab, and the Clear button in the chat wipes it right away.</p>
      <p>Once the chat's AI is on, scrambled visitor counts are stored at Upstash. To stop anyone from running up the bill, my server counts questions while the AI is on. For that it keeps a scrambled form of your IP address in a small database run by <a href={COUNTER_NOTICE} target="_blank" rel="noreferrer">Upstash</a>, made with a random key that changes every day. Next to it are the number of questions that day and the time of the last one. It doesn't show the address itself, but that day's key is stored there too. My code deletes it the next time someone asks the AI on a later day, and the old key with it.</p>

      <h2>The company that runs the server</h2>
      <p>This site is hosted by Vercel. Like any host, Vercel gets your IP address, the kind of browser you use and the address of each page you open, so it can send you the page and keep the site running. It keeps short-term records of page visits, which I can look at to fix problems. How long Vercel keeps things is up to Vercel: <a href={HOST_NOTICE} target="_blank" rel="noreferrer">read its privacy notice</a>. I sometimes put a test copy of this site on Netlify, at an address that ends in netlify.app. There, Netlify gets those things instead, and the question counter is kept in Netlify's storage, not Upstash: <a href={TEST_HOST_NOTICE} target="_blank" rel="noreferrer">read Netlify's privacy statement</a>.</p>

      <h2>What stays on your device</h2>
      <p>The site doesn't use cookies. It saves a few things in your browser, and only until you close the tab: the chat and its plant list, the state you picked in it, the address of your last answer page, and whether you opened the chat or closed its hello message. What else stays is what your browser keeps for any site: your history, and copies of pages and pictures so they open faster.</p>
      <p>The site only puts something on your clipboard when you press a copy button. It never reads your clipboard. There is nowhere to upload a photo or a file.</p>

      <h2>The extension</h2>
      <p>The extension reads the page you have open only when you press “Check this page”. It looks at the plant name and the words around it, on your computer, and checks them against lists that came with the download. It sends nothing to me or to anyone else.</p>
      <p>It saves one thing in Chrome on your computer: the state you picked. It doesn't keep a history of the pages you check. The card sits on top of the shop's page. The shop can tell it is there, and a shop that tried hard could work out what it says, including your state, and could see the keys you press while you type in it.</p>

      <h2>Reports to a state office</h2>
      <p>“Report this listing” writes a draft on your screen. I never send it and I never see it. If you open it in your email app, it goes from your own email address, and the office you send it to will see that address. In the extension, the draft includes the address of the shop page. You can read and change every word first.</p>

      <h2>Links to other sites</h2>
      <p>Links go to places like state offices, the USDA and the studies I used. Once you are on their site, their rules apply. They may see that you came from Bad Seed, but not the list you pasted.</p>

      <h2>If you are young</h2>
      <p>Bad Seed never asks for your name, age, school or email. If you are a kid, ask a grown-up before you send a report or post on GitHub.</p>

      <h2>How to remove your information</h2>
      <p>I have no saved lists or accounts to delete. To remove what is on your own device, clear the page from your browser history, and press Clear in the chat or close the tab. To remove the state the extension saved, remove the extension from Chrome.</p>

      <h2>Questions</h2>
      <p>Ask on <a href={ISSUES} target="_blank" rel="noreferrer">the project's GitHub page</a>. You need a GitHub account, and anyone can read what you post there, so leave out anything private.</p>
      <p>If what the site does changes, I will change this page and the date at the top. <Link href="/method">How I check plants</Link></p>
    </>
  );
}
