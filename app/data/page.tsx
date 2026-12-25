import { pageMeta } from "@/lib/site";
import { formatAsOf } from "@/lib/copy";
import raw from "@/data/research/stats.json";
import recheck from "@/data/research/recheck.json";
import live from "@/data/research/recheck2.json";
import { EVIDENCE_WORDS, liveSentence, recheckSentence, recheckTotal, SPECIAL_RULES, type LiveRecheck, type Stats } from "@/lib/research";
import { PageHead, Section } from "@/components/design/Page";
import s from "./data.module.css";

export const metadata = pageMeta({
  path: "/data",
  title: "Plant listing data — Bad Seed",
  description: "Online listings for plants on official weed and quarantine lists in Minnesota, California, Oregon and Washington, as a file you can download.",
});

const ISSUES_URL = "https://github.com/Vedu-2011/bad-seed/issues";
const stats = raw as unknown as Stats;
type State = Stats["states"][number];
const n = (x: number) => x.toLocaleString("en-US");
const skipped = Object.values(stats.sellers_skipped).reduce((a, b) => a + b, 0);

/** One seed per plant on the state's list; the gold ones are the plants found for sale, a gold ring is one that depends on how the rule is read. */
function Tray({ st }: { st: State }) {
  return (
    <div className={s.tray} data-dense={st.listed_plants > 100 || undefined} aria-hidden="true">
      {Array.from({ length: st.listed_plants }, (_, i) => <i key={i} className={i < (st.open_question?.plants_low ?? st.plants_counted) ? s.found : i < st.plants_counted ? s.maybe : undefined} />)}
    </div>
  );
}

const curly = (t: string) => t.replace(/'/g, "’").replace(/"([^"]+)"/g, "“$1”");
/** Oregon prints "Broom: Scotch"; everyone else says Scotch broom. */
const plain = (t: string) => t.split(": ").reverse().join(" ");
const cap = (t: string) => plain(t)[0].toUpperCase() + plain(t).slice(1).toLowerCase();
/** The evidence behind a counted plant, with the state named. */
const shipping = (e: string, state: string) =>
  ({
    names_state: `The shop names ${state} as a state it ships to.`,
    all_lower_48: "The shop says it ships to all 48 lower states, or to every state.",
    excluded_states_listed: `The listing names the states it won’t ship to, and ${state} isn’t one.`,
  })[e] ?? EVIDENCE_WORDS[e as keyof typeof EVIDENCE_WORDS];

function Plants({ st }: { st: State }) {
  return (
    <ul className={s.plants}>
      {st.plants.map((p) => (
        <li key={p.list_name}>
          <p className={s.plant}>{cap(p.list_common)} <em>{p.list_name}</em></p>
          <p className={s.how}>{st.state === "MN" && `${p.list_kind}. ${p.list_kind === "Specially regulated" ? `${SPECIAL_RULES[p.list_name] ?? ""} ` : ""}`}{p.listings} {p.listings === 1 ? "listing" : "listings"} from {p.sellers} {p.sellers === 1 ? "seller" : "sellers"}. {p.evidence.map((e) => shipping(e, st.state_name)).join(" Or: ")}{st.open_question?.plants.includes(p.list_name) && " Counts only on my reading of the rule."}</p>
        </li>
      ))}
    </ul>
  );
}

/** A state whose count depends on how one exemption is read: the range, then why. */
function Range({ st }: { st: State }) {
  return (
    <>
      <p><strong>{curly(st.headline)}</strong></p>
      {st.open_question && <p>{curly(st.open_question.caveat)}</p>}
      <div className={`stage ${s.field}`}><Tray st={st} /></div>
      {st.open_question && <p className="note">Solid gold counts either way. A gold ring counts only on my reading of the rule.</p>}
    </>
  );
}

export default function Data() {
  const [mn, ca, or, wa] = stats.states;
  const weeds = wa.weed_list_only!;
  const special = mn.plants_counted_by_kind["Specially regulated"] ?? 0;
  return (
    <>
      <PageHead>
        <h1>Listed plants, for sale online</h1>
        <div className={s.trays}>
          <div className="stage"><p className="lead">{mn.headline}</p><Tray st={mn} /></div>
          <div className="stage"><p className="lead">{ca.headline}</p><Tray st={ca} /></div>
        </div>
        <p className="note">Each seed is one plant on the state’s noxious weed list. Gold means I found it for sale. Read {formatAsOf(stats.read_date_pt)}.</p>
      </PageHead>
      <div className={`bleed wrap ${s.files}`}>
        <p className={s.get}>
          <a className="btn down" href="/data/listings.csv" download>Download the listings (CSV)</a>
          <a href="/data/methods-note.pdf">Methods note (PDF, 2 pages)</a>
          <a href="/data/CODEBOOK.md" download>Codebook</a>
          <a href="/data/state-lists.csv" download>State lists (CSV)</a>
          <a href="/data/stats.json" download>Every number (JSON)</a>
        </p>
        <p className="note">Free to use if you give credit (<a className={s.tall} href="/data/LICENSE-DATA.md" download>CC BY 4.0</a>).</p>
      </div>

      <Section title="Minnesota">
        <p>{mn.plants_counted - special} of the {mn.plants_counted} are prohibited or restricted. The other {special} are specially regulated: they can still be sold, with extra rules.</p>
        <Plants st={mn} />
        <p>If I leave out listings where I worked out shipping from a list of other states, {mn.if_exclusion_lists_not_counted} plants are left. If I also counted shops that only say they ship in the U.S., it would be {mn.if_general_us_shipping_counted}.</p>
      </Section>

      <Section title="California">
        <p>California’s list names noxious weeds. A separate state rule, <a className={s.tall} href="https://www.law.cornell.edu/regulations/california/3-CCR-3060.3">3 CCR 3060.3</a>, bars selling the plants on it as nursery stock. The listings I counted here were sold as seed, and I couldn’t settle whether that rule covers seed.</p>
        <Plants st={ca} />
      </Section>

      <Section title="Oregon">
        <Range st={or} />
        <p>Oregon’s quarantine rule bars buying and selling these plants in the state. It allows some butterfly bushes, sterile kinds and certain hybrids, so I left those out. I read agricultural seed as farm grass, lawn seed and the like, not tree and shrub seed.</p>
        <Plants st={or} />
        <p>If I leave out listings where I worked out shipping from a list of other states, {or.if_exclusion_lists_not_counted} {or.if_exclusion_lists_not_counted === 1 ? "plant is" : "plants are"} left.</p>
      </Section>

      <Section title="Washington">
        <Range st={wa} />
        <p>Washington’s quarantine rule bars buying and selling these plants, and selling their seed packets. Accepted sterile butterfly bushes are allowed.</p>
        <Plants st={wa} />
        <p>Another {weeds.listed_plants} plant names are on Washington’s weed list, but I found no rule against selling them. {weeds.plants.length ? <>{weeds.plants.length} of those {weeds.plants.length === 1 ? "is" : "are"} for sale with shipping to Washington: {weeds.plants.map((p) => p.list_common).join(", ")}. {weeds.plants.length === 1 ? "It’s" : "They’re"} not in the number above.</> : "I found none of those for sale with shipping to Washington."}</p>
      </Section>

      <Section title="How I did it">
        <p>I read the public product lists of {stats.sellers_checked} online plant sellers, {n(stats.product_addresses_read)} product pages’ names and addresses in all, and opened the pages that could be a listed plant. I skipped {skipped} other sites because their rules don’t allow this kind of reading, their rules weren’t clear, or I couldn’t load or find them. That includes the big marketplaces.</p>
        <p>To count, a page had to print the plant’s listed scientific name or a listed synonym, show shipping to the state, and let you order it that day. The file has {n(stats.states.reduce((a, st) => a + st.listing_rows, 0))} rows, and most don’t meet all three. They stay in, with the reason.</p>
        <p>Claude, an AI assistant, read the saved pages and matched the plants, following the rules in the codebook. {curly(recheckSentence(recheckTotal(recheck)))} No botanist has checked the rows.</p>
        <p>{curly(liveSentence(live as LiveRecheck))}</p>
      </Section>

      <Section title="What this doesn’t show">
        <ul className={s.list}>
          <li>It doesn’t say any seller broke a law. It shows what a state list prints and what a shop page prints.</li>
          <li>I bought nothing, so I can’t say what would arrive or what a checkout would block.</li>
          <li>It’s a sample of sellers on one day. Listings may have changed since.</li>
        </ul>
      </Section>

      <Section title="For researchers">
        {stats.seller_names !== "named" && <p>Sellers are numbered in this file, not named. Researchers can <a className={s.tall} href={ISSUES_URL} target="_blank" rel="noreferrer">request the full version on GitHub</a>, with seller names and listing URLs.</p>}
        <p>Two research projects on the same problem:</p>
        <ul className={s.list}>
          <li><a className={s.tall} href="https://mitppc.umn.edu/research/research-projects/spread-invasive-plants-minnesota-through-e-commerce" target="_blank" rel="noreferrer">Spread of invasive plants into Minnesota through e-commerce</a>, Minnesota Invasive Terrestrial Plants and Pests Center.</li>
          <li><a className={s.tall} href="https://doi.org/10.3897/neobiota.87.104472" target="_blank" rel="noreferrer">Weed wide web: characterising illegal online trade of invasive plants in Australia</a>, NeoBiota, 2023.</li>
        </ul>
      </Section>
    </>
  );
}
