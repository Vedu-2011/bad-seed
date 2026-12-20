import Link from "next/link";
import { DEMO_PLANTS } from "@/lib/demo-shop";

export const metadata = { title: "Demo Garden Shop — not a real store" };

export default function DemoShop() {
  return (
    <>
      <h1>Demo Garden Shop</h1>
      <p className="lead">This is a made-up shop, not a real store. Open a plant to see the Bad Seed card.</p>
      {DEMO_PLANTS.map((p) => (
        <p key={p.slug} className="card"><Link href={`/demo-shop/${p.slug}`}>{p.name}</Link> — {p.price}</p>
      ))}
    </>
  );
}
