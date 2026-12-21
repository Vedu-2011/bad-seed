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
      <h2>What this does and doesn’t show</h2>
      <ul>{AUDIT.limits.map((l) => <li key={l}>{l}</li>)}</ul>
    </>
  );
}
