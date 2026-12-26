import Link from "next/link";
import { notFound } from "next/navigation";
import { loadBundle, loadIndex } from "@/lib/data";
import { pageMeta } from "@/lib/site";
import { stateName } from "@/lib/states";
import { currentRows, todayISO } from "@/lib/dates";
import { hasUsdaPage, usdaUrl } from "@/lib/actions";
import { EntryRow } from "@/components/verdict/VerdictCard";
import { CalIpcNote } from "@/components/verdict/CalIpcNote";
import { calIpcFor, isAdviceOnly, listedRelatives } from "@/lib/calipc";
import { PreloadFonts } from "@/components/design/PreloadFonts";
import type { Taxon } from "@/lib/schema";
import s from "@/components/verdict/verdict.module.css";

const titleFor = (t: Taxon) => t.common_names[0] ? t.common_names[0].charAt(0).toUpperCase() + t.common_names[0].slice(1) : t.accepted_name;
/** Different plants can share a common name, so the page title has the scientific one too. */
const tabTitleFor = (t: Taxon) => t.common_names[0] ? `${titleFor(t)} (${t.accepted_name})` : t.accepted_name;

export async function generateMetadata({ params }: { params: Promise<{ symbol: string }> }) {
  const taxon = loadIndex().bySymbol.get((await params).symbol);
  if (!taxon) return {};
  return pageMeta({
    path: `/plant/${taxon.usda_symbol}`,
    title: `${tabTitleFor(taxon)} — Bad Seed`,
    description: `The state and federal lists I read that name ${taxon.accepted_name} itself, with sources. Lists that name its whole genus are not shown here.`,
  });
}

export default async function Plant({ params }: { params: Promise<{ symbol: string }> }) {
  const { symbol } = await params;
  const taxon = loadIndex().bySymbol.get(symbol);
  if (!taxon) notFound();
  // Rows past their "comes off the list" day are dropped, the same as the checker does.
  const entries = currentRows(loadBundle().entries.filter((e) => e.usda_symbol === symbol), todayISO())
    .sort((a, b) => (a.state === "US" ? -1 : b.state === "US" ? 1 : stateName(a.state).localeCompare(stateName(b.state))));
  const states = new Set(entries.map((e) => e.state));
  return (
    <>
      <PreloadFonts />
      <h1 className={s.plantName}>{titleFor(taxon)}</h1>
      <p><em>{taxon.accepted_name}</em>{hasUsdaPage(symbol)
        ? <> · USDA symbol {symbol} · <a href={usdaUrl(symbol)} target="_blank" rel="noreferrer">USDA plant page</a></>
        : " · USDA PLANTS has no page for this name, so I use the list's own."}</p>
      {entries.length === 0
        ? <p>I have no list that names this plant. That doesn't make it native or harmless.</p>
        : <p>{entries.length === 1 ? "1 list names it" : `${entries.length} list rows name it`}, in {states.size === 1 ? "1 place" : `${states.size} places`} (the federal list counts as one).</p>}
      <p>Lists that name a whole group, like a genus, show on your check, not here.</p>
      <ul className={`${s.rows} ${s.onField}`}>{entries.map((e, i) => {
        const p = calIpcFor(e);
        return <EntryRow e={e} key={i}>{p && <CalIpcNote p={p} adviceOnly={isAdviceOnly(taxon, p.name, loadBundle(), loadIndex())} relatives={listedRelatives(taxon, loadBundle())} />}</EntryRow>;
      })}</ul>
      <p><a className={s.tap} href="/#my-list">Check a list</a></p>
    </>
  );
}
