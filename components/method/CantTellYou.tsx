import { countRow, readerRow, SCORES } from "@/lib/scores";
import s from "@/app/method/method.module.css";

const open = countRow("audit-open"), soldOut = countRow("audit-sold-out"), shops = countRow("audit-shops").rate.of;
const last = readerRow("newest200-fixed-box"), auditShops = SCORES.notes.newest_test.shops, asked = SCORES.ask_first;

/** The limits behind every score and count on /method, in one place. Audit numbers come from the score file, so a new audit updates them. */
export function CantTellYou() {
  return (
    <section className={s.expert} aria-labelledby="cant-tell-you">
      <h2 id="cant-tell-you">What this can't tell you</h2>
      <ul>
        <li><strong>If my answer keys are right.</strong> AI wrote the answers for the first 100 real titles. For every real set after that, code took them from the scientific name each shop prints. No botanist checked any of them, and I know of one answer that is wrong.</li>
        <li><strong>How it does on every shop.</strong> The first real titles come from 8 shops, the fourth 200 from {auditShops} others and the fifth 200 from {asked.shops} more. The {auditShops} are the same {shops} I picked myself for my first shop check. Titles from one shop are alike, and so are the made-up titles for one plant. That makes the ranges here too narrow.</li>
        <li><strong>How it does on every title.</strong> Many of the real titles were picked because the plant is on a list. Every set after the first 100 only includes listings that print a scientific name.</li>
        <li><strong>If a whole shop page is read right.</strong> These tests use titles only. They don't check whether the answer for your state is right.</li>
        <li><strong>If a plant is fine when I say “Can't tell”.</strong> It only means I couldn't match the name. The plants I offer under it are often wrong. My reader says it on most real titles.</li>
        <li><strong>If the plant you said yes to is the right one.</strong> Before it asked first, the paste box named the wrong plant {last.wrong} of the {last.coverage.count} times it gave an answer on my fourth 200 titles. Now it asks, but it can still suggest the wrong plant, and I haven't measured how often people say yes to one. The paste box also splits some titles into several plants, and each part gets its own card.</li>
        <li><strong>If a shop would really ship the plant.</strong> I didn't order anything. In my first shop check, {soldOut.rate.count} of the {open.rate.count} open pages were sold out that day. An open page also doesn't mean a shop broke a law.</li>
        <li><strong>What's true today.</strong> Shops change their listings and states change their lists. My lists can also miss a plant.</li>
        <li><strong>If a warning changes what people buy.</strong> I haven't measured that.</li>
        <li><strong>What the law means for you.</strong> This is not legal advice. Check the linked source or ask your state's agriculture office.</li>
      </ul>
    </section>
  );
}
