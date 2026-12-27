import { pageMeta } from "@/lib/site";
import { PreloadFonts } from "@/components/design/PreloadFonts";
import Link from "next/link";
import { aiOn } from "@/lib/ai-reader/surfaces";

export const metadata = pageMeta({
  path: "/privacy",
  title: "Privacy — Bad Seed",
  description: "What the Bad Seed site and extension read, where it goes, and what stays on your computer.",
});

const ISSUES = "https://github.com/Vedu-2011/bad-seed/issues";
const AI_NOTICE = "https://www.anthropic.com/legal/privacy";
const HOST_NOTICE = "https://vercel.com/legal/privacy-notice";

/* Every line here is something the code does. tests/privacy-page.test.ts fails if the code starts doing something this page doesn't say. */
export default function Privacy() {
  const paste = aiOn("paste"), extension = aiOn("extension"), ai = paste || extension;
  return (
    <>
      <PreloadFonts />
      <h1>Privacy</h1>
      <p className="lead">There are no accounts, no ads and no tracking. The plant list you paste goes to my site to be checked, and I don't save the list. {paste && "If you ask AI to read a line, my site keeps the AI's answer for 30 days. "}{extension ? "The extension sends a plant's title only if you ask AI to read it." : "The extension sends nothing."}</p>
      <p className="note">Last updated {ai ? "December 27" : "December 25"}, 2026.</p>

      <h2>When you paste a list</h2>
      <p>Your list and your state are put in the address of the answer page. That address goes to my site's server, which checks the names and sends back the answers.{paste && " If AI reads a line, the plant it found is added to that address too, with a short code that shows my server checked it."} My code doesn't save the list{paste ? ". No AI sees it unless you press the AI button." : ", and no AI service or other company is asked about it."}</p>
      <p>Because the list is in the address, it stays in your browser history, and anyone you send the link to can read it. It can also be in my host's records of page visits (more on that below). So paste plant names only. Leave out your name, address or order details.</p>
      <p>When I can't tell, you can type a plant's name in the small box under the answer. Your browser gets my list of plant names, the same file for everyone, and checks the name on your device. What you type in that box isn't sent to my server and isn't saved.</p>

      {ai && (
        <>
          <h2>When you let AI read a title</h2>
          <p>{paste && "If I can't read a line of your list (of up to 300 characters) and the AI reader is on, the answer page may have a button to let AI try. "}{extension && "If the extension can't read a plant's title, its popup may have a button to let AI try (on my demo shop, the button is on the card). "}Nothing goes to AI until you press it. Then {paste && extension ? "those lines, or the title," : paste ? "those lines, as you pasted them," : "the title"} {paste ? "go" : "goes"} to my server. If the AI reader is on, my server has no saved answer for {paste ? "them" : "it"} and today&apos;s limits aren&apos;t used up, it sends {paste ? "them" : "it"} to Anthropic, the company that makes the AI (Claude). Your state, the shop&apos;s address and your IP address are not sent to Anthropic. How long Anthropic keeps things is up to Anthropic: <a href={AI_NOTICE} target="_blank" rel="noreferrer">read its privacy policy</a>. When the AI reader is off, nothing goes to Anthropic.</p>
          <p>My server saves the AI&apos;s answer for 30 days, so a title it has given a usable answer for isn&apos;t asked again in that time. It is filed under a code made from the title. The answer has the plant names and the words of the title they came from, which can be the whole title. I don&apos;t save who asked. If you typed something about yourself in {paste ? "the line" : "the title"}, the AI could copy it into those words, so {paste ? "paste plant names only" : "check the title before you send it"}. Someone who sends the exact same title could notice that it was asked before, but not who asked.</p>
          <p>To keep one person from using up the AI, my server counts how many titles came from your internet address today, and what they cost. It saves a scrambled form of the address, not the address itself, and the count is deleted within 2 days. The scramble is made with a secret that isn't in that database, so the database alone can't show whose count it is. The answers and counts sit in a database run by Upstash.</p>
        </>
      )}

      <h2>The company that runs the server</h2>
      <p>This site is hosted by Vercel. Like any host, Vercel gets your IP address, the kind of browser you use and the address of each page you open, so it can send you the page and keep the site running. It keeps short-term records of page visits, which I can look at to fix problems. How long Vercel keeps things is up to Vercel: <a href={HOST_NOTICE} target="_blank" rel="noreferrer">read its privacy notice</a>.</p>

      <h2>What stays on your device</h2>
      <p>The site doesn't use cookies, and it doesn't save anything in your browser. What stays is what your browser keeps for any site: your history, and copies of pages and pictures so they open faster.</p>
      <p>The site only puts something on your clipboard when you press a copy button. It never reads your clipboard. There is nowhere to upload a photo or a file.</p>

      <h2>The extension</h2>
      <p>The extension reads the page you have open only when you press “Check this page”{extension && ", and once more if you press “Check” on a plant AI read"}. It looks through the page for the plant's name, on your computer, and checks that name against lists that came with the download. {extension ? "It sends nothing by itself. If you press “Let AI read the title”, the title goes to my server, and from there it may go on to Anthropic, as it says above. A title of more than 300 characters is never sent." : "It sends nothing to me or to anyone else."}</p>
      <p>It saves one thing in Chrome on your computer: the state picked in its menu. It doesn't keep a history of the pages you check. The card sits on top of the shop's page. The shop can tell it is there, and a shop that tried hard could work out what it says, including your state, and could see the keys you press while you type in it.</p>

      <h2>Reports to a state office</h2>
      <p>“Report this listing” writes a draft on your screen. I never send it and I never see it. If you open it in your email app, it goes from your own email address, and the office you send it to will see that address. In the extension, the draft includes the address of the shop page. You can read every word before you send it, and change any of it.</p>

      <h2>Links to other sites</h2>
      <p>Links go to places like state offices, the USDA and the studies I used. Once you are on their site, their rules apply. They may see that you came from Bad Seed, but not the list you pasted.</p>

      <h2>If you are young</h2>
      <p>Bad Seed never asks for your name, age, school or email. If you are a kid, ask a grown-up before you send a report or post on GitHub.</p>

      <h2>How to remove your information</h2>
      <p>I have no saved lists or accounts to delete.{ai && " AI answers and counts delete themselves. I don't save who asked."} To remove what is on your own device, clear the page from your browser history. To remove the state the extension saved, remove the extension from Chrome.</p>

      <h2>Questions</h2>
      <p>Ask on <a href={ISSUES} target="_blank" rel="noreferrer">the project's GitHub page</a>. You need a GitHub account, and anyone can read what you post there, so leave out anything private.</p>
      <p>If what the site does changes, I will change this page and the date at the top. <Link href="/method">How I check plants</Link></p>
    </>
  );
}
