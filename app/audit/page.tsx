import { AUDIT } from "@/lib/audit";
import { formatAsOf } from "@/lib/copy";

export const metadata = { title: "Shop audit — Bad Seed" };

/** ck3's shop-audit sentence, word for word, with where it comes from (review 050: no placeholder page). */
export default function Audit() {
  return (
    <>
      <h1>Shop audit</h1>
      <p className="lead">{AUDIT.sentence}</p>
      <p>Source: {AUDIT.source}, read {formatAsOf(AUDIT.readDate)}. The shops are not named.</p>
      <h2>What this does and doesn’t show</h2>
      <ul>{AUDIT.limits.map((l) => <li key={l}>{l}</li>)}</ul>
    </>
  );
}
