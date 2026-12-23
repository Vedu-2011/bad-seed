import { DEMO_PLANTS, SAMPLE_PRICE } from "@/lib/demo-shop";

export const metadata = { title: "Demo Garden Shop — not a real store" };

/* Plain links on purpose: the extension script only runs on a full page load. */
export default function DemoShop() {
  return (
    <>
      <h1>Demo Garden Shop</h1>
      <p className="lead">This is a made-up shop, not a real store, and its prices are samples. Open a plant to see the Bad Seed card.</p>
      {DEMO_PLANTS.map((p) => (
        <p key={p.slug} className="card"><a href={`/demo-shop/${p.slug}`}>{p.name}</a> — {p.price} ({SAMPLE_PRICE})</p>
      ))}
    </>
  );
}
