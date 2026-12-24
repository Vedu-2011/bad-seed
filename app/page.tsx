import { CheckForm } from "@/components/design/Hero";
import { HeroTry } from "@/components/design/HeroTry";
import { ListCheck } from "@/components/design/ListCheck";
import { PacketShelf } from "@/components/design/PacketShelf";
import { AUDIT } from "@/lib/audit";
import { DEMO_PLANTS, SAMPLE_PRICE } from "@/lib/demo-shop";
import { PICTURED_NATIVE, SAMPLE_GARDEN, homeData, sampleGardenHref } from "./home-data";
import shot from "@/public/clips/card-shot.json";
import "./home.css";

const COUNT_WORDS = ["No", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight"];
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const TRY_ID = "try";
/** One plant of each kind, shown under the law or advice line. */
const EXAMPLES = ["Giant reed", "English ivy"];

/*
 * Home page, "the middle" (docs/design/PILOT-MIDDLE.md): one 12-column grid (.g) down the whole page, five type sizes, four color fields.
 * Each section answers the question the one before it leaves: how many? -> is mine one? -> who says so? -> which ones? -> what instead? -> your turn.
 * Plain <a> links on purpose: a full page load clears the demo card.
 */
export default function Home() {
  const h = homeData();
  const n = h.total.toLocaleString("en-US");
  const shopPlant = DEMO_PLANTS.find((p) => p.slug === shot.plant) ?? DEMO_PLANTS[0];
  const pictured = h.demo.swaps.find((s) => s.common.toLowerCase() === PICTURED_NATIVE); // the pair of drawings shows only if it is a real swap
  return (
    <div className="bleed home">
      {/* 1. The number, one sentence, one button, and the real card on a shop page */}
      <section className="hm-hero" aria-labelledby="hero-claim">
        <div className="g hm-hero-g">
          <div className="hm-hero-text">
            <h1 id="hero-claim">
              <span className="sr-only">{n} plants are on a noxious or invasive plant list in {h.stateName}.</span>
              <span className="hm-num" aria-hidden="true" data-in style={{ "--in": 0 } as React.CSSProperties}>{n}</span>
              <span className="hm-lines" aria-hidden="true" data-in style={{ "--in": 1 } as React.CSSProperties}>
                <span>plants are on a</span>{" "}
                <span>noxious or invasive</span>{" "}
                <span>plant list in</span>{" "}
                <span>{h.stateName}.</span>
              </span>
            </h1>
            <p className="hm-lead" data-in style={{ "--in": 2 } as React.CSSProperties}>Buying plants? Paste your list, or check a shop&apos;s plant page, and see which ones are on your state&apos;s noxious or invasive lists.</p>
            <p className="hm-go" data-in style={{ "--in": 3 } as React.CSSProperties}><HeroTry href={sampleGardenHref} target={TRY_ID} /></p>
          </div>
          <figure className="hm-shot" data-in style={{ "--in": 4 } as React.CSSProperties}>
            <div className="hm-stage" style={{ "--card-r": shot.full.radius, "--card-w": shot.top.width / shot.scale } as React.CSSProperties}>
              <div className="hm-shop" aria-hidden="true">
                <p className="hm-shop-bar">Demo Garden Shop <span>made up, not a real store</span></p>
                <p className="hm-shop-item"><span>{shopPlant.name}</span> <span>{shopPlant.price} ({SAMPLE_PRICE})</span></p>
                <img src={`/clips/plates-clean/${shopPlant.slug}.webp`} alt="" width={900} height={1473} fetchPriority="high" />
              </div>
              <img className="hm-card-shot" src="/clips/card-top.webp" srcSet={`/clips/card-top-s.webp 525w, /clips/card-top.webp ${shot.top.width}w`} sizes="(min-width:768px) 525px, 92vw" alt={`The top of the Bad Seed card on a shop page. It says: ${h.demo.plant}. ${h.demo.headline}.`} width={shot.top.width} height={shot.top.height} fetchPriority="high" />
            </div>
            <figcaption>My Chrome extension on a made-up shop page. Drawing: Otto Wilhelm Thomé, 1885.</figcaption>
          </figure>
        </div>
      </section>

      {/* 2. The one tool: paste a list on the left, and what comes back, line by line, on the right */}
      <section className="hm-try" id="check" aria-labelledby="try-h">
        <div className="g">
          <div className="hm-try-text">
            <h2 id="try-h">Paste a list. Every plant gets an answer.</h2>
            <p className="hm-lead">If a plant is on a list, I name the list and say if it is law or advice.</p>
          </div>
          <div className="hm-tool">
            <CheckForm stats={h.stats} defaultState={h.state} defaultList={SAMPLE_GARDEN} isSample={h.isSample} />
            <div className="hm-answers" id={TRY_ID}>
              <ListCheck answers={h.sample} instead={h.instead} stateName={h.stateName} href={sampleGardenHref} />
            </div>
          </div>
        </div>
      </section>

      {/* 3. Who says so: law or advice, and the sum behind the headline number */}
      <section className="hm-say" aria-labelledby="say-h">
        <div className="g">
          <div className="hm-kinds">
            <h2 id="say-h" className="hm-big">
              Some of those lists are <span className="hm-mark is-law">law.</span> Some are <span className="hm-mark is-advice">advice.</span> I tell you which.
            </h2>
            <ul className="hm-eg">{h.packets.filter((p) => EXAMPLES.includes(p.name)).map((p) => <li key={p.file} className={p.law ? "is-law" : "is-advice"}><strong>{p.name}</strong> {p.reason}</li>)}</ul>
            <p className="hm-proof">{h.stateName}&apos;s lists checked {h.checkedOn}{h.isSample ? " (SAMPLE data)" : ""}. <a href="/method#sources">How I got this</a> <a href="#check">Not in {h.stateName}? Pick your state</a></p>
            <p className="hm-left-out">I left out {h.watchOnly} plants that are only named on a watch list.</p>
          </div>
          <div className="hm-sum">
            <h3>Where the {n} comes from</h3>
            {/* the same words as before, set as a sum: own lists + federal list = the headline number */}
            <p className="hm-math">
              <span className="hm-term"><strong>{h.own}</strong> are on {h.stateName}&apos;s own lists.</span>
              <span className="hm-term is-plus"><strong>{h.federalOnly}</strong> more count because of the federal list.</span>
              <span className="hm-term is-total"><strong>{n}</strong> in all.</span>
            </p>
          </div>
        </div>
      </section>

      {/* 4. Which ones: real answers, as seed packets. One leads, the rest sit around it */}
      <section className="hm-row" aria-labelledby="row-h">
        <div className="g">
          <div className="hm-row-head">
            <h2 id="row-h">{COUNT_WORDS[h.packets.length]} pretty plants. Every one is on a list.</h2>
            <p className="hm-lead">I read shop pages too. {AUDIT.found} of {AUDIT.of} listings leave open a state that bans selling the plant. <a href="/audit">See the shop audit</a></p>
          </div>
          <PacketShelf total={h.packets.length}>
            {h.packets.map((p, i) => (
              <li key={p.file} className={i === 0 ? "is-lead" : undefined}>
                <a className="hm-packet" href={p.href}>
                  <img src={`/clips/plates-clean/${p.file}.webp`} srcSet={`/clips/plates-clean/${p.file}-s.webp 440w, /clips/plates-clean/${p.file}.webp 900w`} sizes={i === 0 ? "(min-width:900px) 46vw, 92vw" : "(min-width:900px) 23vw, (min-width:600px) 46vw, 120px"} alt="" width={900} height={1480} loading="lazy" />
                  <span className="hm-packet-name">{p.name}</span>
                  {i === 0 && <span className="hm-packet-story">{p.reason}</span>}
                  <span className={`hm-packet-says ${p.law ? "is-law" : "is-advice"}`}>{p.words}</span>
                </a>
              </li>
            ))}
          </PacketShelf>
          <p className="hm-credit">Plant drawings: Otto Wilhelm Thomé, 1885, public domain.</p>
        </div>
      </section>

      {/* 5. What to plant instead */}
      <section className="hm-act" aria-labelledby="act-h">
        <div className="g">
          <div className="hm-native-head">
            <h2 id="act-h">Then plant a native one.</h2>
            <p className="hm-lead">Paste your list and I swap each plant I flag for one USDA lists as native to your state, when I have one.</p>
          </div>
          {pictured && (
            <figure className="hm-swap">
              <div className="hm-swap-pair">
                <div className="hm-packet hm-out">
                  <img src="/clips/plates-clean/scotch-broom.webp" srcSet="/clips/plates-clean/scotch-broom-s.webp 440w, /clips/plates-clean/scotch-broom.webp 900w" sizes="(min-width:900px) 23vw, 46vw" alt="" width={900} height={1470} loading="lazy" />
                  <s className="hm-packet-name">{h.demo.plant}</s>
                </div>
                <div className="hm-packet hm-in">
                  <img src="/clips/plates-clean/western-azalea.webp" srcSet="/clips/plates-clean/western-azalea-s.webp 440w, /clips/plates-clean/western-azalea.webp 900w" sizes="(min-width:900px) 28vw, 58vw" alt="" width={900} height={1430} loading="lazy" />
                  <span className="hm-packet-name">{cap(pictured.common)}</span>
                  <span className="hm-packet-says is-native">Native to {h.stateName}</span>
                </div>
              </div>
              <figcaption>Azalea drawing: Flore des Serres, vol. 14, public domain.</figcaption>
            </figure>
          )}
          <div className="hm-native">
            <h3>In place of {h.demo.plant}</h3>
            <ul>{h.demo.swaps.map((s) => <li key={s.symbol}><a href={s.url} target="_blank" rel="noreferrer">{cap(s.common)}</a></li>)}</ul>
            <p className="hm-swap-note">Native to {h.stateName}, from USDA PLANTS</p>
          </div>
        </div>
      </section>

      {/* 6. Your turn: the list up the page, or the extension at the shop */}
      <section className="hm-close" aria-labelledby="close-h">
        <div className="g">
          <h2 id="close-h">Check before you plant.</h2>
          <div className="hm-close-list">
            <h3>Got a list?</h3>
            <p>Paste it, and every plant on it gets an answer.</p>
            <p className="hm-act-go"><a className="btn" href="#check">Check my list</a></p>
          </div>
          <div className="hm-ext">
            <h3>Shopping instead of pasting?</h3>
            <p>Open a plant page at a shop and click the icon. You get the same answer on the page you are looking at.</p>
            <p className="hm-act-go">
              <a className="btn alt" href="/extension">Get the extension</a>
              <a className="btn alt" href="/demo-shop">Try the demo shop</a>
            </p>
          </div>
          <p className="hm-dates">For every state I check, not only {h.stateName}:</p>
        </div>
      </section>
    </div>
  );
}
