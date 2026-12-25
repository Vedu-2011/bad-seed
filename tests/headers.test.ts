// The headers every page is sent with. A browser check of every page (no blocked fonts, pictures or scripts) is in the security report.
import { describe, expect, it } from "vitest";
import config from "../next.config";

const [rule, ...others] = await config.headers!();
const sent = Object.fromEntries(rule.headers.map((h) => [h.key, h.value]));
const csp = Object.fromEntries(sent["Content-Security-Policy"].split("; ").map((d: string) => { const [name, ...from] = d.split(" "); return [name, from.join(" ")]; }));

describe("safety headers", () => {
  it("go on every address, home page and files too", () => { expect(rule.source).toBe("/:path*"); expect(others).toEqual([]); });
  it("nothing loads from, or sends to, another site", () => {
    for (const from of Object.values(csp) as string[]) expect(from).not.toMatch(/\*|https?:/);
    expect(csp).toMatchObject({ "default-src": "'self'", "connect-src": "'self'", "form-action": "'self'", "object-src": "'none'", "base-uri": "'self'" });
  });
  it("code can't be made from text in a production build", () => expect(csp["script-src"]).not.toContain("unsafe-eval"));
  it("nobody can put the site in a frame", () => { expect(csp["frame-ancestors"]).toBe("'none'"); expect(sent["X-Frame-Options"]).toBe("DENY"); });
  it("another site never sees the list in the address", () => expect(sent["Referrer-Policy"]).toBe("strict-origin-when-cross-origin"));
  it("file types are not guessed, and the camera, microphone and location are off", () => {
    expect(sent["X-Content-Type-Options"]).toBe("nosniff");
    for (const off of ["camera=()", "microphone=()", "geolocation=()"]) expect(sent["Permissions-Policy"]).toContain(off);
  });
  it("the server doesn't name its software, and the picture resizer is shut", () => { expect(config.poweredByHeader).toBe(false); expect(config.images?.unoptimized).toBe(true); });
});
