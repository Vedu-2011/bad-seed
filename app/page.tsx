import { CheckForm } from "@/components/design/Hero";
import { HeroTry } from "@/components/design/HeroTry";
import { ListCheck } from "@/components/design/ListCheck";
import { SeedCard, SeedCardStyles } from "@/components/design/SeedCard";
import { DEMO_PLANTS, SAMPLE_PRICE } from "@/lib/demo-shop";
import { SAMPLE_GARDEN, homeData, sampleGardenHref } from "./home-data";
import shot from "@/public/clips/card-shot.json";
import "./home.css";

const COUNT_WORDS = ["No", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight"];
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const TRY_ID = "try";

/*
 * Home page, "the middle" (docs/design/PILOT-MIDDLE.md): one 12-column grid (.g) down the whole page, five type sizes, color fields that
 * take turns. Plain <a> links on purpose: a full page load clears the demo card.
 */
export default function Home() {
  const h = homeData();
  const n = h.total.toLocaleString("en-US");
  const shopPlant = DEMO_PLANTS.find((p) => p.slug === shot.plant) ?? DEMO_PLANTS[0];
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
                <span>plants are on a</span>
                <span>noxious or invasive</span>
                <span>plant list in</span>
                <span>{h.stateName}.</span>
              </span>
            </h1>
            <p className="hm-lead" data-in style={{ "--in": 2 } as React.CSSProperties}>Buying plants? Paste your list, or check a shop&apos;s plant page, and see which ones are on your state&apos;s noxious or invasive lists.</p>
            <p className="hm-go" data-in style={{ "--in": 3 } as React.CSSProperties}><HeroTry href={sampleGardenHref} target={TRY_ID} /></p>
          </div>
          <figure className="hm-shot" data-in style={{ "--in": 4 } as React.CSSProperties}>
            <div className="hm-stage" style={{ "--card-r": shot.full.radius, "--card-w": shot.full.width / 2 } as React.CSSProperties}>
              <div className="hm-shop" aria-hidden="true">
                <p className="hm-shop-bar">Demo Garden Shop <span>made up, not a real store</span></p>
                <img src={shopPlant.img} alt="" width={600} height={800} fetchPriority="high" />
                <p className="hm-shop-item"><span>{shopPlant.name}</span> <span>{shopPlant.price} ({SAMPLE_PRICE})</span></p>
              </div>
              <img className="hm-card-shot" src="/clips/card-full.webp" alt={`The Bad Seed card on a shop page. It says: ${h.demo.plant}. ${h.demo.headline}. ${h.demo.reason}`} width={shot.full.width} height={shot.full.height} fetchPriority="high" />
            </div>
            <figcaption>My Chrome extension on a made-up shop page. Drawing: Otto Wilhelm Thomé, 1885.</figcaption>
          </figure>
        </div>
      </section>

      {/* 2. Try it: the sample garden, checked line by line, and one plant of your own */}
      <section className="hm-try" id={TRY_ID} aria-labelledby="try-h">
        <div className="g">
          <div className="hm-try-text">
            <h2 id="try-h">Paste a list. Every plant gets an answer.</h2>
            <p className="hm-lead">If a plant is on a list, I name the list and say if it is law or advice.</p>
            <form className="hm-one" action="/result" method="get">
              <label htmlFor="one-plant">Got a plant in mind?</label>
              <div>
                <input type="hidden" name="state" value={h.state} />
                <input id="one-plant" name="list" defaultValue={h.demo.plant} required spellCheck={false} autoComplete="off" />
                <button type="submit">Check this plant</button>
              </div>
            </form>
          </div>
          <ListCheck answers={h.sample} stateName={h.stateName} href={sampleGardenHref} />
        </div>
      </section>

      {/* 3. How it decides: where the number comes from, law or advice, and one real record */}
      <section className="hm-say" aria-labelledby="say-h">
        <div className="g">
          <h2 id="say-h" className="sr-only">Where the {n} comes from</h2>
          {/* the same words as before, split so the sum reads at a glance: own lists + federal list = the headline number */}
          <p className="hm-math">
            <span className="hm-term"><strong>{h.own}</strong> are on {h.stateName}&apos;s own lists.</span>
            <span className="hm-op" aria-hidden="true">+</span>
            <span className="hm-term"><strong>{h.federalOnly}</strong> more count because of the federal list.</span>
            <span className="hm-op" aria-hidden="true">=</span>
            <span className="hm-term is-total"><strong>{n}</strong> in all.</span>
          </p>
          <p className="hm-big">
            Some of those lists are <span className="hm-mark is-law">law.</span> Some are <span className="hm-mark is-advice">advice.</span>{` I tell you which. I left out ${h.watchOnly} plants that are only named on a watch list.`}
          </p>
          <article className="hm-record">
            <h3>{h.demo.plant} is one of the {n}.</h3>
            <p>{h.demo.reason}</p>
            {h.demo.source && <p><a href={h.demo.source.source_url} target="_blank" rel="noreferrer">{h.demo.source.list_name}</a></p>}
            <p>I checked it {h.checkedOn}{h.isSample ? " (SAMPLE data)" : ""}. <a href="/method#sources">How I got this</a></p>
            <p><a href="#check">Not in {h.stateName}? Pick your state</a></p>
          </article>
        </div>
      </section>

      {/* 4. Real answers, as seed packets */}
      <section className="hm-row" aria-labelledby="row-h">
        <div className="g">
          <h2 id="row-h">{COUNT_WORDS[h.packets.length]} pretty plants. Every one is on a list.</h2>
          <ul className="hm-packets">
            {h.packets.map((p) => (
              <li key={p.file}>
                <a className="hm-packet" href={p.href}>
                  <img src={`/clips/plates/${p.file}.webp`} srcSet={`/clips/plates-small/${p.file}.webp 400w, /clips/plates/${p.file}.webp 600w`} sizes="(min-width:900px) 23vw, 46vw" alt="" width={600} height={800} loading="lazy" />
                  <span className="hm-packet-name">{p.name}</span>
                  <span className={`hm-packet-says ${p.law ? "is-law" : "is-advice"}`}>{p.words}</span>
                </a>
              </li>
            ))}
          </ul>
          <p className="hm-credit">Plant drawings: Otto Wilhelm Thomé, 1885, public domain.</p>
        </div>
      </section>

      {/* 5. Where you shop, and what to plant instead */}
      <section className="hm-act" aria-labelledby="act-h">
        <SeedCardStyles />
        <div className="g">
          <div className="hm-act-text">
            <h2 id="act-h">Shopping instead of pasting?</h2>
            <p className="hm-lead">Open a plant page at a shop and click the icon. You get the same answer on the page you are looking at.</p>
            <p className="hm-act-go">
              <a className="btn" href="/extension">Get the extension</a>
              <a className="btn alt" href="/demo-shop">Try the demo shop</a>
            </p>
          </div>
          <div className="hm-card">
            <SeedCard kind={h.demo.kind} plant={h.demo.plant} headline={h.demo.headline} reason={h.demo.reason} notes={h.demo.notes} sample={h.isSample} />
          </div>
          <div className="hm-native-text">
            <h3>Then plant a native one.</h3>
            <p className="hm-lead">Paste your list and I swap each plant I flag for one USDA lists as native to your state, when I have one.</p>
          </div>
          <div className="hm-swap">
            <p><s>{h.demo.plant}</s></p>
            <ul>{h.demo.swaps.map((s) => <li key={s.symbol}><a href={s.url} target="_blank" rel="noreferrer">{cap(s.common)}</a></li>)}</ul>
            <p className="hm-swap-note">Native to {h.stateName}, from USDA PLANTS</p>
          </div>
        </div>
      </section>

      {/* 6. The whole list, any state */}
      <section className="hm-close" id="check" aria-labelledby="close-h">
        <div className="g">
          <h2 id="close-h">Check before you plant.</h2>
          <div className="hm-close-form">
            <CheckForm stats={h.stats} defaultState={h.state} defaultList={SAMPLE_GARDEN} isSample={h.isSample} />
          </div>
        </div>
      </section>
    </div>
  );
}
