import { preload } from "react-dom";

/** Asks for both site fonts early, so text doesn't jump when they arrive. The files are named in app/globals.css. */
export function PreloadFonts() {
  for (const f of ["bricolage-latin", "hanken-latin"]) {
    preload(`/design/fonts/${f}.woff2`, { as: "font", type: "font/woff2", crossOrigin: "anonymous" });
  }
  return null;
}
