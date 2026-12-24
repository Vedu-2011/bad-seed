import { CheckForm } from "@/components/design/Hero";
import { HeroCard } from "@/components/design/HeroCard";
import { HeroTry } from "@/components/design/HeroTry";
import { ListCheck } from "@/components/design/ListCheck";
import { AUDIT } from "@/lib/audit";
import { formatAsOf } from "@/lib/copy";
import { DEMO_PLANTS, SAMPLE_PRICE } from "@/lib/demo-shop";
import { SAMPLE_GARDEN, homeData, sampleGardenHref } from "./home-data";
import shot from "@/public/clips/card-shot.json";
import "./home.css";

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const step = (i: number) => ({ "--in": i }) as React.CSSProperties;
const cut = (file: string) => ({ src: `/clips/plates-cut/${file}.webp`, srcSet: `/clips/plates-cut/${file}-s.webp 440w, /clips/plates-cut/${file}.webp 900w` });
/** The real pixel size of each cut-out drawing, so nothing jumps while they load. */
const CUT_HEIGHT: Record<string, number> = { "scotch-broom": 1482, foxglove: 1483, "giant-reed": 1546, "yellow-flag-iris": 1423, "western-azalea": 1428 };
const CUT_WIDTH = 900;
const TRY_ID = "try";
/** One law plant and one advice plant, explained in the checker's own words. */
const SAID = ["Giant reed", "Foxglove"];

/*
 * Home page, "the middle" (docs/design/PILOT-MIDDLE.md, round 3): the first screen and four sections, on one 12-column grid (.g).
 * Each section answers the question the one before it leaves: is mine on a list? -> law or advice? -> what instead? -> your turn.
 * Plain <a> links on purpose: a full page load clears the demo card.
 */
export default function Home() {
  const h = homeData();
  const n = h.total.toLocaleString("en-US");
  const shopPlant = DEMO_PLANTS.find((p) => p.slug === shot.plant) ?? DEMO_PLANTS[0];
  const { source } = h.demo;
  return (
    <div className="bleed home">
      {/* 1. A promise, the number behind it, one button, and one answer you can read at a glance */}
      <section className="hm-hero" aria-labelledby="hero-claim">
        <div className="g hm-hero-g">
          <div className="hm-hero-text">
            <h1 id="hero-claim" data-in style={step(0)}><span>Know before</span> <span>you plant.</span></h1>
            <p className="hm-count" data-in style={step(1)}><strong className="hm-num">{n}</strong> <span>plants are on a noxious or invasive plant list in {h.stateName}.</span></p>
            <p className="hm-lead" data-in style={step(2)}>Buying plants? Paste your list, or check a shop&apos;s plant page, and see which ones are on your state&apos;s noxious or invasive lists.</p>
            <p className="hm-go" data-in style={step(3)}><HeroTry href={sampleGardenHref} target={TRY_ID} /> <a className="hm-own" href="#check">Paste your own list</a></p>
          </div>
          <figure className="hm-shot" data-in style={step(4)}>
            <div className="hm-stage">
              <div className="hm-panel" aria-hidden="true">
                <p className="hm-shopbar"><span>Demo shop</span> <span>{shopPlant.price} <small>{SAMPLE_PRICE}</small></span></p>
                <img {...cut("scotch-broom")} sizes="(min-width:768px) 44vw, 92vw" alt="" width={CUT_WIDTH} height={CUT_HEIGHT["scotch-broom"]} fetchPriority="high" />
              </div>
              <HeroCard plant={h.demo.plant} shopHref={`/demo-shop/${shopPlant.slug}`} resultHref={h.demo.href} full={shot.full} scale={shot.scale}>
                <strong className="hm-sheet-name">{h.demo.plant}</strong>
                <span className="hm-stamp"><span aria-hidden="true">▲</span> {h.demo.headline}</span>
                {source && <span className="hm-sheet-src">Source: {source.list_name}, {formatAsOf(source.as_of)}</span>}
              </HeroCard>
            </div>
            <figcaption>My Chrome extension&apos;s answer, shortened, on a made-up shop page. Drawing: Otto Wilhelm Thomé, 1885.</figcaption>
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

      {/* 3. Law or advice, on three real plants. The sum behind the number is on /method */}
      <section className="hm-say" aria-labelledby="say-h">
        <div className="g">
          <h2 id="say-h" className="hm-big">
            Some of those lists are <span className="hm-mark is-law">law.</span> Some are <span className="hm-mark is-advice">advice.</span> I tell you which.
          </h2>
          <div className="hm-why">
            <p className="hm-lead">{SAID.map((name) => h.packets.find((p) => p.name === name)).map((p) => p && <span key={p.file}><strong>{p.name}:</strong> {p.reason} </span>)}</p>
          </div>
          <ul className="hm-packets">
            {h.packets.map((p) => (
              <li key={p.file}>
                <a className="hm-packet" href={p.href}>
                  <img {...cut(p.file)} sizes="(min-width:900px) 24vw, 120px" alt="" width={CUT_WIDTH} height={CUT_HEIGHT[p.file]} loading="lazy" />
                  <span className="hm-packet-name">{p.name}</span>
                  <span className={`hm-packet-says ${p.law ? "is-law" : "is-advice"}`}>{p.words}</span>
                </a>
              </li>
            ))}
          </ul>
          <div className="hm-say-foot">
            <a className="hm-chip" href="/method#count">{h.stateName}&apos;s lists checked {h.checkedOn}{h.isSample ? " (SAMPLE data)" : ""}. <span>How I got this</span></a>
            <p className="hm-credit">Plant drawings: Otto Wilhelm Thomé, 1885, public domain.</p>
          </div>
        </div>
      </section>

      {/* 4. What to plant instead: one real swap from the sample garden above */}
      <section className="hm-act" aria-labelledby="act-h">
        <div className="g">
          <img className="hm-azalea" {...cut("western-azalea")} sizes="(min-width:900px) 48vw, 100vw" alt="" width={CUT_WIDTH} height={CUT_HEIGHT["western-azalea"]} loading="lazy" />
          <div className="hm-native">
            <h2 id="act-h">Then plant a native one.</h2>
            <p className="hm-lead">Paste your list and I swap each plant I flag for one USDA lists as native to your state, when I have one.</p>
            {h.swap?.pictured && (
              <>
                <p className="hm-swap"><s>{h.swap.plant}</s> <a href={h.swap.pictured.url} target="_blank" rel="noreferrer"><span className="sr-only">Plant instead: </span>{cap(h.swap.pictured.common)}</a></p>
                <h3>Or one of these</h3>
                <ul>{h.swap.swaps.filter((x) => x.symbol !== h.swap?.pictured?.symbol).map((x) => <li key={x.symbol}><a href={x.url} target="_blank" rel="noreferrer">{cap(x.common)}</a></li>)}</ul>
                <p className="hm-swap-note">Native to {h.stateName}, from USDA PLANTS. Azalea drawing: Flore des Serres, vol. 14, public domain.</p>
              </>
            )}
          </div>
        </div>
      </section>

      {/* 5. Your turn, and what I found when I read shop pages myself */}
      <section className="hm-close" aria-labelledby="close-h">
        <div className="g">
          <div className="hm-audit">
            <p className="hm-lead">I read shop pages too. One seed is one listing.</p>
            <p className="hm-seeds" aria-hidden="true">{Array.from({ length: AUDIT.of }, (_, i) => <i key={i} className={i < AUDIT.found ? "is-found" : undefined} />)}</p>
            <p className="hm-found"><strong className="hm-num"><b>{AUDIT.found}</b> of {AUDIT.of}</strong> <span>listings leave open a state that bans selling the plant.</span></p>
            <p className="hm-lead"><a href="/audit">See the shop audit</a></p>
          </div>
          <div className="hm-ext">
            <h2 id="close-h">Check before you plant.</h2>
            <p className="hm-lead">At a shop? Open a plant page and click the icon. You get the same answer on the page you are looking at.</p>
            <p className="hm-act-go">
              <a className="btn" href="#check">Check my list</a>
              <a className="hm-own" href="/extension">Get the extension</a>
              <a className="hm-own" href="/demo-shop">Try the demo shop</a>
            </p>
          </div>
          <p className="hm-dates">For every state I check, not only {h.stateName}:</p>
        </div>
      </section>
    </div>
  );
}
