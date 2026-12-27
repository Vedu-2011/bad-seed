import { countRow } from "@/lib/scores";
import { UNTESTED } from "@/lib/untested";
import s from "@/app/method/method.module.css";

const open = countRow("audit-open"), soldOut = countRow("audit-sold-out"), shops = countRow("audit-shops").rate.of;
const { answer_key: key, earlier_100: old, whole_pages: pages, state_answers: states } = UNTESTED;

/** The limits behind every score and count on /method, in one place. Audit numbers come from the score file, so a new audit updates them. */
export function CantTellYou() {
  return (
    <section className={s.expert} aria-labelledby="cant-tell-you">
      <h2 id="cant-tell-you">What this can't tell you</h2>
      <ul>
        <li><strong>If my answer keys are right.</strong> AI wrote the answers for the first 100 real titles. For the 200 after that, code took them from the scientific name each shop prints. No botanist checked either one, so some answers can be wrong. On Dec 27 code compared them with the common names in the titles. Of the ones it could check, {old.agree} of {old.can_check} and {key.agree} of {key.can_check} agree. Both are under the {key.bar_pct}% I had set as a pass.</li>
        <li><strong>How it does on every shop.</strong> The real titles come from 8 shops, and my first shop check read {shops} that I picked myself. Titles from one shop are alike, and so are the made-up titles for one plant. That makes the ranges here too narrow.</li>
        <li><strong>How it does on every title.</strong> Half of the real titles were picked because the plant is on a list. The 200 only include listings that print a scientific name.</li>
        <li><strong>If your shop's page will be read, or your state's answer is right.</strong> I tested <a href="#pages-and-states">{pages.pages} saved shop pages and {states.cells} state answers</a>. Both came in under my pass marks, and an AI made the table I checked the state answers against.</li>
        <li><strong>If a plant is fine when I say “Can't tell”.</strong> It only means I couldn't match the name. My reader says it on most real titles.</li>
        <li><strong>That it's never wrong.</strong> The paste box splits some titles into several plants. I count those as “Can't tell”, but one of the parts can still name the wrong plant.</li>
        <li><strong>If a shop would really ship the plant.</strong> I didn't order anything. In my first shop check, {soldOut.rate.count} of the {open.rate.count} open pages were sold out that day. An open page also doesn't mean a shop broke a law.</li>
        <li><strong>What's true today.</strong> Shops change their listings and states change their lists. My lists can also miss a plant.</li>
        <li><strong>If a warning changes what people buy.</strong> I haven't measured that.</li>
        <li><strong>What the law means for you.</strong> This is not legal advice. Check the linked source or ask your state's agriculture office.</li>
      </ul>
    </section>
  );
}
