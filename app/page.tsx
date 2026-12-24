import { CheckForm } from "@/components/design/Hero";
import { HeroTry } from "@/components/design/HeroTry";
import { SeedCard, SeedCardStyles } from "@/components/design/SeedCard";
import { SAMPLE_GARDEN, homeData, sampleGardenHref } from "./home-data";
import shot from "@/public/clips/card-shot.json";
import "./home.css";

const COUNT_WORDS = ["No", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight"];
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/* Plain <a> links on this page on purpose: a full page load clears the demo card. */
export default function Home() {
  const h = homeData();
  const n = h.total.toLocaleString("en-US");
  return (
    <div className="bleed home">
      {/* 1. The headline, what the app does, one sample to try, and a real picture of the card */}
      <section className="hm-hero" aria-labelledby="hero-claim">
        <h1 id="hero-claim">
          <span className="sr-only">{n} plants are on a noxious or invasive plant list in {h.stateName}.</span>
          <span className="hm-num" aria-hidden="true">{n}</span>
          <span className="hm-lines-wide" aria-hidden="true">
            <span data-line>plants are on a noxious or</span>
            <span data-line>invasive plant list in {h.stateName}.</span>
          </span>
          <span className="hm-lines-phone" aria-hidden="true">
            <span data-line>plants</span>
            <span data-line>are on a</span>
            <span data-line>noxious or</span>
            <span data-line>invasive plant list</span>
            <span data-line>in {h.stateName}.</span>
          </span>
        </h1>
        <HeroTry answers={h.sample} stateName={h.stateName} href={sampleGardenHref}>
          <figure>
            <picture>
              <source media="(max-width:767px)" srcSet="/clips/card-phone.webp" width={shot.phone.width} height={shot.phone.height} />
              <img src="/clips/card-wide.webp" alt={`The Bad Seed card on a shop page. It says: ${h.demo.plant}. ${h.demo.headline}. ${h.demo.reason}`} width={shot.wide.width} height={shot.wide.height} fetchPriority="high" />
            </picture>
            <figcaption>My Chrome extension on a made-up shop page</figcaption>
          </figure>
        </HeroTry>
      </section>

      {/* 2. One plant of your own */}
      <section className="hm-own" aria-labelledby="own-h">
        <h2 id="own-h">Got a plant in mind?</h2>
        <form className="hm-one" action="/result" method="get">
          <input type="hidden" name="state" value={h.state} />
          <input name="list" aria-label={`A plant to check in ${h.stateName}`} defaultValue={h.demo.plant} required spellCheck={false} autoComplete="off" />
          <button type="submit">Check this plant</button>
        </form>
      </section>

      {/* 3. What the number means, and one real record */}
      <section className="hm-say" aria-label="What the number means">
        <p className="hm-big">
          {/* one string on purpose: split text nodes let a phone break the line inside "California's" */}
          {`${h.own} are on ${h.stateName}'s own lists. ${h.federalOnly} more count because of the federal list. Some of those lists are `}
          <span className="hm-mark is-law">law.</span> Some are <span className="hm-mark is-advice">advice.</span>{` I tell you which. I left out ${h.watchOnly} plants that are only named on a watch list.`}
        </p>
        <article className="hm-record">
          {h.demo.plate && <img src={`/clips/plates/${h.demo.plate}.webp`} alt={`Drawing of ${h.demo.plant} with its flowers and seed pods`} width={600} height={800} loading="lazy" />}
          <div>
            <h2>{h.demo.plant} is one of the {n}.</h2>
            <p>{h.demo.reason}</p>
            {h.demo.source && <p><a href={h.demo.source.source_url} target="_blank" rel="noreferrer">{h.demo.source.list_name}</a></p>}
            <p>I checked it {h.checkedOn}{h.isSample ? " (SAMPLE data)" : ""}. <a href="/method#sources">How I got this</a></p>
            <p><a href="#check">Not in {h.stateName}? Pick your state</a></p>
          </div>
        </article>
      </section>

      {/* 4. The extension, then the swap */}
      <section className="hm-act" aria-label="What the app does">
        <SeedCardStyles />
        <div className="hm-step">
          <div className="hm-step-text">
            <h2>Shopping instead of pasting?</h2>
            <p>Open a plant page at a shop and click the icon. A card like this names the list and says if it is law or advice.</p>
            <p className="row">
              <a className="btn" href="/extension">Get the extension</a>
              <a className="btn alt" href="/demo-shop">Try the demo shop</a>
            </p>
          </div>
          <div className="hm-card">
            <SeedCard kind={h.demo.kind} plant={h.demo.plant} headline={h.demo.headline} reason={h.demo.reason} notes={h.demo.notes} sample={h.isSample} />
          </div>
        </div>
        <div className="hm-step is-swap">
          <div className="hm-step-text">
            <h2>Then plant a native one.</h2>
            <p>Paste your list and I swap each plant I flag for one USDA lists as native to your state, when I have one.</p>
          </div>
          <div className="hm-swap">
            <p><s>{h.demo.plant}</s></p>
            <ul>{h.demo.swaps.map((s) => <li key={s.symbol}><a href={s.url} target="_blank" rel="noreferrer">{cap(s.common)}</a></li>)}</ul>
            <p className="hm-swap-note">Native to {h.stateName}, from USDA PLANTS</p>
          </div>
        </div>
      </section>

      {/* 5. Real answers, as seed packets */}
      <section className="hm-row" aria-labelledby="row-h">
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
      </section>

      {/* 6. The whole list */}
      <section className="hm-close" id="check" aria-labelledby="close-h">
        <h2 id="close-h">Check before you plant.</h2>
        <CheckForm stats={h.stats} defaultState={h.state} defaultList={SAMPLE_GARDEN} isSample={h.isSample} />
      </section>
    </div>
  );
}
