import { CARD_CSS } from "./seed-card";
import { ICON_SHAPES, KIND_FALLBACK_HEADLINE, type SeedCardProps } from "./seed-card-data";

/** The same card for the website (a preview of what the extension shows). Same CSS, same shapes. */
export function SeedCard({ kind, plant, headline, reason, notes, sample }: SeedCardProps) {
  const shapes = ICON_SHAPES[kind];
  const fillable = kind === "law" || kind === "advice";
  return (
    <div className={`bs-root bs-${kind}`} role="status">
      <div className="bs-brand">Bad Seed{sample && <span className="bs-sample">SAMPLE data</span>}</div>
      {plant && <p className="bs-plant">I read this as<em>{plant}</em></p>}
      <div className="bs-verdict">
        <span className="bs-icon">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            {shapes.fill.map((d) => <path key={d} d={d} className="bs-fill" />)}
            {shapes.stroke.map((d) => <path key={d} d={d} className={fillable ? "bs-knock" : undefined} />)}
          </svg>
        </span>
        <span className="bs-head">{headline ?? KIND_FALLBACK_HEADLINE[kind]}</span>
      </div>
      {reason && <p className="bs-reason">{reason}</p>}
      {notes?.map((n, i) => <p className="bs-note" key={i}>{n}</p>)}
    </div>
  );
}

/** Put once on any page that shows <SeedCard> in the light DOM. The extension injects CARD_CSS into a shadow root instead. */
export function SeedCardStyles() {
  const lightCss = CARD_CSS.replace(/:host\{[^}]*\}/g, "").replace(/@media \(max-width:480px\)\{:host\{[^}]*\}\}/g, "");
  return <style dangerouslySetInnerHTML={{ __html: lightCss }} />;
}
