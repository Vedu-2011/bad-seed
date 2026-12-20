import Link from "next/link";
import { notFound } from "next/navigation";
import { loadBundle, STATES } from "@/lib/data";
import { LIST_KIND_WORDS } from "@/lib/copy";

export default async function Plant({ params }: { params: Promise<{ symbol: string }> }) {
  const { symbol } = await params;
  const b = loadBundle();
  const taxon = b.taxa.find((t) => t.usda_symbol === symbol);
  if (!taxon) notFound();
  const entries = b.entries.filter((e) => e.usda_symbol === symbol);
  return (
    <>
      <h1>{taxon.common_names[0] ?? taxon.accepted_name}</h1>
      <p className="note"><em>{taxon.accepted_name}</em></p>
      {entries.length === 0 && <p>I have no list that names this plant.</p>}
      {entries.map((e, i) => (
        <p className="card" key={i}>{LIST_KIND_WORDS[e.list_kind](STATES[e.state] ?? e.state)}. <a href={e.source_url}>{e.list_name} ({e.as_of})</a></p>
      ))}
      <p><Link href="/">Check a list</Link></p>
    </>
  );
}
