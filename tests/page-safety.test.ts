import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/demo-shop", async (real) => {
  const shop = await real<typeof import("../lib/demo-shop")>();
  return { ...shop, DEMO_PLANTS: [{ ...shop.DEMO_PLANTS[0], slug: "odd-name", name: "</script><script>alert(1)</script>" }] };
});

describe("page safety", () => {
  it("a plant name can't close the product data's script tag", async () => {
    const { default: DemoPlant } = await import("../app/demo-shop/[slug]/page");
    const html = renderToStaticMarkup(await DemoPlant({ params: Promise.resolve({ slug: "odd-name" }) }));
    expect(html).toContain("application/ld+json");
    expect(html).not.toContain("<script>alert(1)");
  });

  it("search engines are told not to list an answer page, because the list is in its address", async () => {
    const { metadata } = await import("../app/result/page");
    expect(metadata.robots).toEqual({ index: false });
  });
});
