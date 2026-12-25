import { pageMeta } from "@/lib/site";
import { DEMO_PLANTS, SAMPLE_PRICE } from "@/lib/demo-shop";
import { PageHead } from "@/components/design/Page";
import css from "./shop.module.css";

export const metadata = pageMeta({
  path: "/demo-shop",
  title: "Demo Garden Shop — not a real store",
  description: "A made-up plant shop with sample prices. Open a plant to see the Bad Seed card work.",
});

/* Plain links on purpose: the extension script only runs on a full page load. */
export default function DemoShop() {
  return (
    <>
      <PageHead>
        <h1>Demo Garden Shop</h1>
        <p className="lead">This is a made-up shop, not a real store, and its prices are samples. Open a plant to see the Bad Seed card.</p>
      </PageHead>
      <div className={`bleed wrap ${css.page}`}>
        <ul className={css.shelf}>
          {DEMO_PLANTS.map((p, i) => (
            <li key={p.slug}>
              <a href={`/demo-shop/${p.slug}`}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={p.img} alt="" width={600} height={800} {...(i < 2 ? { fetchPriority: "high" as const } : { loading: "lazy" as const })} />
                <span className={css.name}>{p.name}</span>
              </a>
              <span className={css.price}>{p.price} ({SAMPLE_PRICE})</span>
            </li>
          ))}
        </ul>
        <p className="note">Pictures. {DEMO_PLANTS.map((p) => `${p.plant}: ${p.credit}.`).join(" ")}</p>
      </div>
    </>
  );
}
