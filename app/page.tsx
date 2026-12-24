import { CheckForm } from "@/components/design/Hero";
import { SeedCard, SeedCardStyles } from "@/components/design/SeedCard";
import { HomeMotion, INTRO_WAIT_SCRIPT } from "@/components/motion/HomeMotion";
import { PodStage } from "@/components/motion/PodStage";
import { DEMO_PLANTS, SAMPLE_PRICE } from "@/lib/demo-shop";
import { homeData } from "./home-data";
import "./home.css";

const SAMPLE_LIST = "Burning bush\nButterfly bush 3 Gal.\nCalifornia poppy\nScotch broom";
const COUNT_WORDS = ["No", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight"];
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/* Plain <a> links on this page on purpose: a full page load clears the demo card and the scroll scenes. */
export default function Home() {
  const h = homeData();
  const n = h.total.toLocaleString("en-US");
  const shopPlant = DEMO_PLANTS.find((p) => p.name.toLowerCase().startsWith(h.demo.plant.toLowerCase())) ?? DEMO_PLANTS[0];
  return (
    <div className="bleed home">
      <script dangerouslySetInnerHTML={{ __html: INTRO_WAIT_SCRIPT }} />
      <div className="hm-sheet" aria-hidden="true"><span>Bad Seed</span></div>

      {/* 1. The headline, and one way in */}
      <section className="hm-hero" aria-labelledby="hero-claim">
        <h1 id="hero-claim">
          <span className="sr-only">{n} plants are on a noxious or invasive plant list in {h.stateName}.</span>
          <span className="hm-num" aria-hidden="true" data-count={h.total}>{n}</span>
          <span className="hm-lines-wide" aria-hidden="true">
            <span data-line>plants are on a noxious or</span>
            <span data-line>invasive plant list in {h.stateName}.</span>
          </span>
          <span className="hm-lines-phone" aria-hidden="true">
            <span data-line>plants are on a</span>
            <span data-line>noxious or invasive</span>
            <span data-line>plant list in</span>
            <span data-line>{h.stateName}.</span>
          </span>
        </h1>
        <div className="hm-pod" data-pod-slot="hero" aria-hidden="true">
          <img className="hm-pod-still" src="/clips/pod.webp" alt="" width={1500} height={780} fetchPriority="high" />
        </div>
        <form className="hm-one" action="/result" method="get">
          <input type="hidden" name="state" value={h.state} />
          <input name="list" aria-label={`A plant to check in ${h.stateName}`} defaultValue={h.demo.plant} required spellCheck={false} autoComplete="off" />
          <button type="submit" data-magnetic>Check this plant</button>
        </form>
      </section>

      {/* 2. What the number means, and one real record */}
      <section className="hm-say" aria-label="What the number means">
        <p className="hm-big" data-fill="paper">
          {/* one string on purpose: split text nodes let a phone break the line inside "California's" */}
          {`${h.own} are on ${h.stateName}'s own lists. ${h.federalOnly} more count because of the federal list. Some of those lists are `}
          <span className="hm-mark is-law">law.</span> Some are <span className="hm-mark is-advice">advice.</span>{` I tell you which. I left out ${h.watchOnly} plants that are only named on a watch list.`}
        </p>
        <div className="hm-proof">
          <div className="hm-seed" data-seed-slot aria-hidden="true">
            <img className="hm-seed-still" src="/clips/seed.webp" alt="" width={420} height={420} loading="lazy" />
          </div>
          <article className="hm-record" data-tilt>
            {h.demo.plate && <img src={`/clips/plates/${h.demo.plate}.webp`} alt={`Drawing of ${h.demo.plant} with its flowers and seed pods`} width={600} height={800} loading="lazy" />}
            <div>
              <h2>{h.demo.plant} is one of the {n}.</h2>
              <p>{h.demo.reason}</p>
              {h.demo.source && <p><a href={h.demo.source.source_url} target="_blank" rel="noreferrer">{h.demo.source.list_name}</a></p>}
              <p>I checked it {h.checkedOn}{h.isSample ? " (SAMPLE data)" : ""}. <a href="/method#sources">How I got this</a></p>
              <p><a href="#check">Not in {h.stateName}? Pick your state</a></p>
            </div>
          </article>
        </div>
      </section>

      {/* 3. What the app does, in three steps */}
      <section className="hm-act" data-pin aria-labelledby="onshop-h">
        <SeedCardStyles />
        <h2 id="onshop-h" className="sr-only">Shopping instead of pasting?</h2>
        <ol className="hm-steps">
          <li data-step>
            <div className="hm-step-text">
              <h3>Shopping instead of pasting?</h3>
              <p>Open a plant page at a shop and click the icon.</p>
            </div>
            <div className="hm-panel hm-shop" data-panel>
              <p className="hm-shop-name">Demo Garden Shop <span>made up, not a real store</span></p>
              {h.demo.plate && <img src={`/clips/plates/${h.demo.plate}.webp`} alt="" width={600} height={800} loading="lazy" />}
              <div>
                <p className="hm-shop-plant">{shopPlant.name}</p>
                <p>{shopPlant.price} ({SAMPLE_PRICE})</p>
              </div>
            </div>
          </li>
          <li data-step>
            <div className="hm-step-text">
              <h3>The answer shows up on the page.</h3>
              <p>A card like this names the list and says if it is law or advice.</p>
            </div>
            <div className="hm-panel hm-card" data-panel>
              <SeedCard kind={h.demo.kind} plant={h.demo.plant} headline={h.demo.headline} reason={h.demo.reason} notes={h.demo.notes} sample={h.isSample} />
            </div>
          </li>
          <li data-step>
            <div className="hm-step-text">
              <h3>Then plant a native one.</h3>
              <p>Paste your list and I swap each plant I flag for one USDA lists as native to your state, when I have one.</p>
            </div>
            <div className="hm-panel hm-swap" data-panel>
              <p><s>{h.demo.plant}</s></p>
              <ul>{h.demo.swaps.map((s) => <li key={s.symbol}><a href={s.url} target="_blank" rel="noreferrer">{cap(s.common)}</a></li>)}</ul>
              <p className="hm-swap-note">Native to {h.stateName}, from USDA PLANTS</p>
            </div>
          </li>
        </ol>
        <p className="row hm-act-go">
          <a className="btn" href="/extension" data-magnetic>Get the extension</a>
          <a className="btn alt" href="/demo-shop">Try the demo shop</a>
        </p>
        <div className="hm-pod hm-pod-pin" data-pod-slot="pin" aria-hidden="true">
          <img className="hm-pod-still" src="/clips/pod.webp" alt="" width={1500} height={780} loading="lazy" />
        </div>
      </section>

      {/* 4. Real answers, as seed packets */}
      <section className="hm-row" data-row aria-labelledby="row-h">
        <h2 id="row-h" data-fill="field">{COUNT_WORDS[h.packets.length]} pretty plants. Every one is on a list.</h2>
        <div className="hm-row-view" data-row-view>
          <ul className="hm-row-track" data-row-track>
            {h.packets.map((p) => (
              <li key={p.file}>
                <a className="hm-packet" href={p.href} data-tilt>
                  <img src={`/clips/plates/${p.file}.webp`} alt="" width={600} height={800} loading="lazy" />
                  <span className="hm-packet-name">{p.name}</span>
                  <span className={`hm-packet-says ${p.law ? "is-law" : "is-advice"}`}>{p.words}</span>
                </a>
              </li>
            ))}
          </ul>
        </div>
        <p className="hm-credit">Plant drawings: Otto Wilhelm Thomé, 1885, public domain.</p>
      </section>

      {/* 5. The whole list */}
      <section className="hm-close" id="check" aria-labelledby="close-h">
        <span className="hm-word" data-bgword aria-hidden="true">plant</span>
        <h2 id="close-h" data-close>Check before you plant.</h2>
        <CheckForm stats={h.stats} defaultState={h.state} defaultList={SAMPLE_LIST} isSample={h.isSample} />
      </section>

      <PodStage />
      <HomeMotion />
    </div>
  );
}
