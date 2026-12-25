import type { ReactNode } from "react";

/** The green title band at the top of every page but home. `side` sits beside the title on a wide screen. */
export function PageHead({ children, side }: { children: ReactNode; side?: ReactNode }) {
  return (
    <div className={`bleed band head wrap${side ? " split" : ""}`}>
      <div>{children}</div>
      {side}
    </div>
  );
}

/** One section: the heading on the left, its words on the right (one column on a phone). `band` gives it the green field. */
export function Section({ id, title, band, children }: { id?: string; title: ReactNode; band?: boolean; children: ReactNode }) {
  return (
    <section id={id} className={`bleed sec wrap two${band ? " band" : ""}`}>
      <h2>{title}</h2>
      <div className="body">{children}</div>
    </section>
  );
}
