import type { ReactNode } from "react";
import { preload } from "react-dom";
import { CheckForm } from "@/components/design/Hero";
import { OwnListLink } from "@/components/design/CheckActions";
import { SampleRows } from "@/components/home/SampleRows";
import { Seam } from "@/components/home/Seam";
import { Seed } from "@/components/home/Seed";
import { SeedTray } from "@/components/home/SeedTray";
import { ShopCheck } from "@/components/home/ShopCheck";
import { Swap } from "@/components/home/Swap";
import { pageMeta } from "@/lib/site";
import { homeData } from "./home-data";
import "./home.css";

export const metadata = pageMeta({
  path: "/",
  title: "Bad Seed — catch the bad plant before you buy it",
  description: "Paste your plant list, or open a shop's plant page, and see which ones are on your state's noxious or invasive lists.",
});

const Kicker = ({ children }: { children: ReactNode }) => <p className="hm-kicker"><i aria-hidden="true" />{children}</p>;
const ListLink = ({ list }: { list: { name: string; url: string } }) => <a className="hm-link" href={list.url} target="_blank" rel="noreferrer">See the list<span className="sr-only">: {list.name}</span></a>;

/* Plain <a> links on this page on purpose: a full page load clears the demo card, and :target needs a real address change. */
export default function Home() {
  preload("/design/fonts/inter-tight-latin.woff2", { as: "font", type: "font/woff2", crossOrigin: "anonymous" });
  const h = homeData();
  const { split, swap } = h;
  return (
    <div className="home">
      <header className="hm-field hm-top">
        <div className="hm-w">
          <nav aria-label="Main">
            <a className="hm-logo" href="/">
              <svg viewBox="0 0 26 26" aria-hidden="true"><ellipse cx="13" cy="14" rx="8" ry="10" transform="rotate(-24 13 14)" fill="#fff" /><path d="M9 20C12 15 13 11 16.5 6.5" stroke="#0B7A47" strokeWidth="2" fill="none" strokeLinecap="round" /></svg>
              Bad Seed
            </a>
            <div className="hm-links"><a href="#check">Check a list</a><a href="#lists">How it decides</a><a href="/extension">Get the extension</a></div>
          </nav>
        </div>
      </header>

      <main>
        <section className="bleed hm-field hm-hero" aria-labelledby="hero-h">
          <div className="hm-w">
            <div className="hm-hgrid">
              <div>
                <h1 id="hero-h">Catch the bad plant before you buy it.</h1>
                <p className="hm-lede">Paste your plant list, or open a shop's plant page, and see which ones are on your state's noxious or invasive lists.</p>
                <p className="hm-fact"><b>{h.total.toLocaleString("en-US")}</b> plants are on a noxious or invasive plant list in {h.stateName}.</p>
                <div className="hm-go">
                  <OwnListLink className="hm-btn is-white">Paste your own plants <Seed /></OwnListLink>
                  <a className="hm-link" href="/extension">Get the Chrome extension</a>
                </div>
              </div>
              <ShopCheck {...h.shop} />
            </div>
          </div>
        </section>
        <div className="bleed"><Seam dir="fall" /></div>

        <section className="bleed hm-sec" id="check" aria-labelledby="check-h">
          <div className="hm-w hm-two">
            <div>
              <Kicker>Try it</Kicker>
              <h2 id="check-h">Paste a list. I ask, then I answer.</h2>
              <p className="hm-sub">For each line I ask if I have the right plant. Say yes, or pick another, and you see if it's on a law list, on an advice list, or not listed, with the source.</p>
            </div>
            <div className="hm-tool">
              <div id="sample">
                <SampleRows rows={h.sample} state={h.state} label={`Four plants to try, checked in ${h.stateName}`}>
                  <OwnListLink className="hm-btn">Check my own list <Seed /></OwnListLink>
                </SampleRows>
              </div>
              <div id="my-list">
                <CheckForm stats={h.stats} defaultState={h.state} isSample={h.isSample} />
                <p className="hm-foot-row"><a className="hm-link" href="#sample">Back to the four plants</a></p>
              </div>
            </div>
          </div>
        </section>

        <section className="bleed hm-sec hm-band" id="plants" aria-labelledby="plants-h">
          <div className="hm-w">
            <Kicker>{h.stateName}</Kicker>
            <h2 id="plants-h">{h.total} listed plants.<br />Every seed is one.</h2>
            <p className="hm-sub">{split.law} have their own line on a law list. The other {split.noLine} are on advice lists. <span className="hm-mouse">Point at</span><span className="hm-touch">Tap</span> a seed to see which plant it is.</p>
            <SeedTray plants={h.plants} watched={h.watched} law={split.law} advice={split.noLine} stateName={h.stateName} />
            <p className="hm-tray-note">Being listed doesn't always mean banned. Law lists here are California's CDFA noxious weed list and the federal noxious weed list. Advice lists are the Cal-IPC Inventory and CDFA's weed ratings. I left out {h.watchOnly} plants that are only on Cal-IPC's watch list.</p>
          </div>
        </section>

        <section className="bleed hm-sec" id="lists" aria-labelledby="lists-h">
          <div className="hm-w">
            <Kicker>How it decides</Kicker>
            <h2 id="lists-h">Law or advice?<br />It tells you which.</h2>
            <p className="hm-sub">Every match shows the exact list, how the plant is written there, and the day I read it.</p>
            <div className="hm-duo">
              <div className="hm-pane is-law">
                <p className="hm-big">Law</p>
                <h3>Weed lists and rules</h3>
                <p>State and federal lists with legal effect.{h.lawList && ` In ${h.stateName}: ${h.lawList.name}.`}</p>
                {h.lawList && <ListLink list={h.lawList} />}
              </div>
              <div className="hm-pane">
                <p className="hm-big">Advice</p>
                <h3>Invasive plant lists</h3>
                <p>Expert lists that warn. Being on one is not a ban by itself.{h.adviceList && ` In ${h.stateName}: the ${h.adviceList.name}.`}</p>
                {h.adviceList && <ListLink list={h.adviceList} />}
              </div>
            </div>
          </div>
        </section>

        {swap && (
          <section className="bleed hm-sec is-next" aria-labelledby="swap-h">
            <div className="hm-w hm-two">
              <div>
                <Kicker>Then</Kicker>
                <h2 id="swap-h">Plant a native one instead.</h2>
                <p className="hm-sub">When it has one, it suggests a native plant for your state to grow instead.</p>
              </div>
              <div><Swap {...swap} stateName={h.stateName} /></div>
            </div>
          </section>
        )}

        <div className="bleed"><Seam dir="rise" /></div>
        <section className="bleed hm-field hm-close" id="ext" aria-labelledby="ext-h">
          <div className="hm-w">
            <h2 id="ext-h">Shopping, not pasting?</h2>
            <p>Click it on a shop's product page. It reads the plant name and asks if that's the right plant. Say yes and it checks your state's lists. Free.</p>
            <a className="hm-btn is-white" href="/extension">Get the extension <Seed /></a>
          </div>
        </section>
      </main>

      <footer className="hm-foot">
        <div className="hm-w">
          <p className="hm-note">A list match is not legal advice. Lists checked {h.checkedOn}{h.isSample && " (SAMPLE data)"}.</p>
          <p>Bad Seed · built by Vedhanth · <a href="/method">Method</a> · <a href="/method#sources">Sources</a> · <a href="/audit">Shop audit</a> · <a href="/privacy">Privacy</a></p>
        </div>
      </footer>
    </div>
  );
}
