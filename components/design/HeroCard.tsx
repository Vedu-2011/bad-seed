"use client";
import { useRef } from "react";
import type { MouseEvent, ReactNode } from "react";

interface Props {
  plant: string;
  /** the demo shop's page for this plant, where the extension's card is drawn live */
  shopHref: string;
  /** the same answer as a normal page, in words */
  resultHref: string;
  full: { width: number; height: number; radius: number };
  /** picture pixels per page pixel */
  scale: number;
  children: ReactNode;
}

/**
 * The first screen's answer: three lines, and the whole card one tap away.
 * Without scripts it is a plain link to the demo shop page. With scripts it opens the picture of the whole card right here.
 */
export function HeroCard({ plant, shopHref, resultHref, full, scale, children }: Props) {
  const box = useRef<HTMLDialogElement>(null);
  const open = (e: MouseEvent<HTMLAnchorElement>) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || !box.current?.showModal) return;
    e.preventDefault();
    box.current.showModal();
  };
  const corner = (side: number) => `${((full.radius * scale) / side) * 100}%`; // the card's own rounded corners, at any size
  const close = () => box.current?.close();
  return (
    <>
      <a className="hm-sheet" href={shopHref} onClick={open} aria-haspopup="dialog">
        {children}
        <span className="sr-only">See the full card.</span>
      </a>
      <dialog className="hm-dialog" ref={box} aria-label={`The full card for ${plant}`} onClick={(e) => { if (e.target === box.current) close(); }}>
        <div className="hm-dialog-in">
          <div className="hm-dialog-top">
            <p>The full card for {plant}</p>
            <button type="button" className="alt" onClick={close}>Close</button>
          </div>
          <img src="/clips/card-full.webp" alt={`A picture of the whole Bad Seed card for ${plant}. The first link under it has the same answer in words.`} width={full.width} height={full.height} style={{ borderRadius: `${corner(full.width)} / ${corner(full.height)}` }} loading="lazy" />
          <p className="hm-dialog-links"><span>This is a picture of the card.</span> <a href={resultHref}>Read this answer as a page</a> <a href={shopHref}>See it on the demo shop page</a></p>
        </div>
      </dialog>
    </>
  );
}
