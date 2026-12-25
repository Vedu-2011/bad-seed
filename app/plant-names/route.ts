import { compactBundle } from "@/lib/ext-bundle";
import { loadBundle, loadOtherNames } from "@/lib/data";

/**
 * Every plant name and list row the site knows, as one file made at build time. The "Type the plant's name" box downloads it and checks the
 * name in the browser, so what a reader types there never reaches a server. It takes no input.
 */
export const dynamic = "force-static";

export function GET() {
  const data = compactBundle({ ...loadBundle(), name_only: loadOtherNames() }, {});
  return Response.json(data, { headers: { "Cache-Control": "public, max-age=0, must-revalidate", "X-Robots-Tag": "noindex" } });
}
