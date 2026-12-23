import { AUDIT } from "@/lib/audit";
import { formatAsOf } from "@/lib/copy";

export const metadata = { title: "Shop audit — Bad Seed" };

/** ck3's shop-audit sentence, its numbers read from the published audit data (review 050: no placeholder, no typed counts). */
export default function Audit() {
  return (
    <>
      <h1>Shop audit</h1>
      <p className="lead">{AUDIT.sentence}</p>
      <p>
        Source: {AUDIT.source}, read {formatAsOf(AUDIT.readDate)}. The shops are not named.{" "}
        <a href={AUDIT.dataUrl}>The counts behind this sentence (JSON)</a>
      </p>
      <p>
        For this audit I read each state’s own selling rule for these plants, one by one. The checker covers far more plants, and it says “banned from sale” only when the list row it uses has that line. So for the plants and states above, it says “on the noxious weed list”. That’s true, but it says less than the audit does.
      </p>
      <h2>What this does and doesn’t show</h2>
      <ul>{AUDIT.limits.map((l) => <li key={l}>{l}</li>)}</ul>
    </>
  );
}
