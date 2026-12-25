import type { NextConfig } from "next";

/**
 * What a page here may load, and who may frame it. Next.js writes small inline scripts and React writes inline styles, so both are allowed
 * inline; everything else comes from this site only. Its dev server also needs eval, a production build never does.
 */
const isDev = process.env.NODE_ENV === "development";
const CSP = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data:",
  "font-src 'self'",
  "connect-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

/** The site only ever writes to the clipboard, when someone presses a copy button. */
const OFF = ["accelerometer", "camera", "display-capture", "geolocation", "gyroscope", "magnetometer", "microphone", "midi", "payment", "usb"];

const SAFE_HEADERS = [
  { key: "Content-Security-Policy", value: CSP },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" }, // another site can't keep hold of a window it opened with my page
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: [...OFF.map((name) => `${name}=()`), "clipboard-write=(self)"].join(", ") },
];

const config: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  images: { unoptimized: true }, // every picture is a plain <img>, so the resizing address stays shut
  headers: async () => [{ source: "/:path*", headers: SAFE_HEADERS }],
  // The server reads public-data/live/*.json with fs at request time, so ship those files with every route.
  outputFileTracingIncludes: { "/**": ["./public-data/live/*.json", "./public-data/sample/*.json"] },
};
export default config;
