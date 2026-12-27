import { preload } from "react-dom";
import { CheckForm } from "@/components/design/Hero";
import { OwnListLink } from "@/components/design/CheckActions";
import { SAMPLE_PRICE } from "@/lib/demo-shop";
import { pageMeta } from "@/lib/site";
import { SAMPLE_GARDEN, homeData, resultHref } from "./home-data";
import "./home.css";

export const metadata = pageMeta({
  path: "/",
  title: "Bad Seed — catch the bad plant before you buy it",
  description: "Paste your plant list, or open a shop's plant page, and see which ones are on your state's noxious or invasive lists.",
});

const Arrow = () => <span aria-hidden="true">→</span>;

/* Plain <a> links on this page on purpose: a full page load clears the demo card, and :target needs a real address change. */
export default function Home() {
  for (const f of ["anton-latin", "hanken-latin"]) preload(`/design/fonts/${f}.woff2`, { as: "font", type: "font/woff2", crossOrigin: "anonymous" });
  const h = homeData();
  const { demo, swap } = h;
  return (
    <div className="home">
      <header className="hm-top">
        <div className="hm-w">
          <nav aria-label="Main">
            <a className="hm-logo" href="/"><i aria-hidden="true" />Bad Seed</a>
            <div className="hm-links"><a href="#check">Check a list</a><a href="#lists">How it decides</a><a href="/extension">Get the extension</a></div>
          </nav>
        </div>
      </header>

      <main>
        <section className="bleed hm-hero" aria-labelledby="hero-h">
          <div className="hm-w hm-hgrid">
            <h1 id="hero-h">Catch the <em>bad plant</em> before you buy it.</h1>
            <div className="hm-stage">
              <div className="hm-shop">
                <p className="hm-bar"><span>Demo Garden Shop</span><span>made-up store</span></p>
                <img src={demo.img} alt={`Botanical drawing of ${demo.plant}`} width={600} height={800} fetchPriority="high" />
                <div className="hm-buy"><b>{demo.name}</b><small>{demo.price} · {SAMPLE_PRICE}</small><span className="hm-add" aria-hidden="true">Add to cart</span></div>
              </div>
              <div className="hm-stamp">
                <p className="hm-from"><i aria-hidden="true" />Bad Seed</p>
                <p className="hm-name">{demo.answerName}</p>
                <p className="hm-sure">Plant confirmed: <i>{demo.scientific}</i></p>
                <p className="hm-chip"><span aria-hidden="true">{demo.icon}</span> {demo.headline}</p>
                {demo.source && <p className="hm-src">Source: <a href={demo.source.url} target="_blank" rel="noreferrer">{demo.source.name}</a> · read {demo.source.readOn}</p>}
              </div>
            </div>
            <div className="hm-say">
              <p className="hm-lede">Paste your plant list, or open a shop's plant page, and see which ones are on your state's noxious or invasive lists.</p>
              <p className="hm-fact"><b>{h.total.toLocaleString("en-US")}</b> plants are on a noxious or invasive plant list in {h.stateName}.</p>
              <div className="hm-btns">
                <OwnListLink className="hm-btn">Paste your own plants <Arrow /></OwnListLink>
                <a className="hm-tl" href="/extension">Get the Chrome extension</a>
              </div>
            </div>
            <p className="hm-cap">What my Chrome extension answers on that {demo.plant} listing once you say yes to the plant. Try it on the <a href={`/demo-shop/${demo.slug}`}>made-up shop page</a>. Drawing: {demo.credit.replace(" (public domain)", "")}.</p>
          </div>
        </section>

        <section className="bleed hm-sec" id="check" aria-labelledby="check-h">
          <div className="hm-w hm-two">
            <div>
              <p className="hm-eyebrow">Try it</p>
              <h2 id="check-h">Paste a list. I ask, then I answer.</h2>
              <p className="hm-sub">For each line I ask if I have the right plant. Say yes, or pick another, and you see if it's on a law list, on an advice list, or not listed, with the source.</p>
              <div className="hm-btns"><OwnListLink className="hm-btn is-dark">Check my own list <Arrow /></OwnListLink></div>
            </div>
            <div className="hm-tool">
              <div id="sample">
                <ul className="hm-rows" aria-label={`A sample garden, checked in ${h.stateName}`}>
                  {h.sample.map((r) => (
                    <li key={r.name}><div><b>{r.name}</b><small>{r.why}</small></div><span className={`hm-v is-${r.tone}`}>{r.says}</span></li>
                  ))}
                </ul>
                <p className="hm-full"><a href={resultHref(SAMPLE_GARDEN)}>See the full answers <Arrow /></a></p>
              </div>
              <div id="my-list"><CheckForm stats={h.stats} defaultState={h.state} isSample={h.isSample} /></div>
            </div>
          </div>
        </section>

        <section className="bleed hm-sec hm-band" id="lists" aria-labelledby="lists-h">
          <div className="hm-w">
            <div className="hm-two hm-lead">
              <div><p className="hm-eyebrow">How it decides</p><h2 id="lists-h">Law or advice? It tells you which.</h2></div>
              <p className="hm-sub">Every match shows the exact list, how the plant is written there, and the day I read it.</p>
            </div>
            <div className="hm-cards">
              <div className="hm-c">
                <div className="hm-t"><h3>Noxious weed lists</h3><span className="hm-v is-law">Law</span></div>
                <p>State and federal lists with legal effect.{h.lawList && ` In ${h.stateName}: ${h.lawList.name}.`}</p>
                {h.lawList && <a href={h.lawList.url} target="_blank" rel="noreferrer">See the list<span className="sr-only">: {h.lawList.name}</span> <Arrow /></a>}
              </div>
              <div className="hm-c">
                <div className="hm-t"><h3>Invasive plant lists</h3><span className="hm-v is-adv">Advice</span></div>
                <p>Expert lists that warn. Being on one is not a ban by itself.{h.adviceList && ` In ${h.stateName}: the ${h.adviceList.name}.`}</p>
                {h.adviceList && <a href={h.adviceList.url} target="_blank" rel="noreferrer">See the list<span className="sr-only">: {h.adviceList.name}</span> <Arrow /></a>}
              </div>
            </div>
          </div>
        </section>

        {swap && (
          <section className="bleed hm-sec" aria-labelledby="swap-h">
            <div className="hm-w hm-two">
              <div><p className="hm-eyebrow">Then</p><h2 id="swap-h">Plant a native one instead.</h2><p className="hm-sub">When it has one, it suggests a native plant for your state to grow instead.</p></div>
              <div className="hm-swap">
                <div className="hm-plant"><img src={swap.from.img} alt={`${swap.from.plant} drawing`} width={600} height={800} loading="lazy" /><div><b>{swap.from.plant}</b><small>{swap.from.headline}</small></div></div>
                <div className="hm-arrow"><Arrow /><span className="sr-only">Plant this instead:</span></div>
                <div className="hm-plant"><img src={swap.img} alt={`${swap.name} drawing`} width={600} height={800} loading="lazy" /><div><b>{swap.name}</b><small>Native to {h.stateName}</small></div></div>
              </div>
            </div>
          </section>
        )}

        <section className="bleed hm-sec hm-extsec" id="ext" aria-labelledby="ext-h">
          <div className="hm-w">
            <div className="hm-ext">
              <div><h2 id="ext-h">Shopping, not pasting?</h2><p>Click it on a shop's product page. It reads the plant name and asks if that's the right plant. Say yes and it checks your state's lists. Free.</p></div>
              <a className="hm-btn is-dark" href="/extension">Get the extension <Arrow /></a>
            </div>
            <p className="hm-note">A list match is not legal advice. Lists checked {h.checkedOn}{h.isSample && " (SAMPLE data)"}.</p>
          </div>
        </section>
      </main>

      <footer className="hm-foot"><div className="hm-w">Bad Seed · built by Vedhanth · <a href="/method">Method</a> · <a href="/method#sources">Sources</a> · <a href="/audit">Shop audit</a> · <a href="/privacy">Privacy</a></div></footer>
    </div>
  );
}
