import Link from "next/link";
import { notFound } from "next/navigation";
import { DEMO_PLANTS, SAMPLE_PRICE } from "@/lib/demo-shop";

export function generateStaticParams() { return DEMO_PLANTS.map((p) => ({ slug: p.slug })); }

export default async function DemoPlant({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const p = DEMO_PLANTS.find((x) => x.slug === slug);
  if (!p) notFound();
  const ld = { "@context": "https://schema.org", "@type": "Product", name: p.name };
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />
      <p className="note">Demo Garden Shop — made up, not a real store.</p>
      <h1>{p.name}</h1>
      <p className="lead">{p.price} ({SAMPLE_PRICE}, not for sale)</p>
      <p><Link href="/demo-shop">Back to the shop</Link></p>
      <script src="/bad-seed-content.js" defer />
    </>
  );
}
