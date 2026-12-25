import type { MetadataRoute } from "next";
import { SITE_URL, publicPaths } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  return publicPaths().map((path) => ({ url: new URL(path, SITE_URL).href }));
}
