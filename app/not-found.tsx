import { PageHead } from "@/components/design/Page";
import { PreloadFonts } from "@/components/design/PreloadFonts";

export const metadata = { title: "Page not found — Bad Seed" };

/* A wrong address still gets a way forward. Plain links on purpose: the demo shop card needs a full page load. */
export default function NotFound() {
  return (
    <>
      <PreloadFonts />
      <PageHead>
        <h1>Nothing is planted here</h1>
        <p className="lead">I don't have a page at this address. It may be old, or have a typo in it. You can still check a plant, or see the card work on a made-up shop.</p>
        <p className="row">
          <a className="btn go" href="/#my-list">Check a plant list</a>
          <a className="btn alt" href="/demo-shop">Try the demo shop</a>
        </p>
      </PageHead>
    </>
  );
}
