import { pageMeta } from "@/lib/site";
import { notFound } from "next/navigation";
import { DEMO_PLANTS, SAMPLE_PRICE } from "@/lib/demo-shop";
import css from "../shop.module.css";

export function generateStaticParams() { return DEMO_PLANTS.map((p) => ({ slug: p.slug })); }

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const p = DEMO_PLANTS.find((x) => x.slug === slug);
  if (!p) return {};
  return pageMeta({
    path: `/demo-shop/${p.slug}`,
    title: `${p.plant} — Demo Garden Shop, not a real store`,
    description: `A made-up shop page for ${p.plant}, with a sample price, to see the Bad Seed card work.`,
  });
}

export default async function DemoPlant({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const p = DEMO_PLANTS.find((x) => x.slug === slug);
  if (!p) notFound();
  const ld = { "@context": "https://schema.org", "@type": "Product", name: p.name };
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld).replace(/</g, "\\u003c") }} />
      <div className={`bleed band wrap ${css.plant}`}>
        <div>
          <p className="note">Demo Garden Shop — made up, not a real store.</p>
          <h1>{p.name}</h1>
          <p className="lead">{p.price} ({SAMPLE_PRICE}, not for sale)</p>
          {/* Plain link on purpose: the extension script only runs on a full page load. */}
          <p><a href="/demo-shop">Back to the shop</a></p>
        </div>
        <figure>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={p.img} alt="" width={600} height={800} />
          <figcaption>Picture: {p.credit}</figcaption>
        </figure>
      </div>
      <script src="/bad-seed-content.js" defer />
    </>
  );
}
