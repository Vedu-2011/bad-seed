import { CAL_IPC_ABOUT, NOT_A_BAN, ratingWords, traitWords, type CalIpcPlant } from "@/lib/calipc";
import s from "./verdict.module.css";

/** Under a Cal-IPC row on a plant's page: the rating, whether any law list backs it, and what Cal-IPC's assessment found. */
export function CalIpcNote({ p, adviceOnly, relatives }: { p: CalIpcPlant; adviceOnly: boolean; relatives: string[] }) {
  const { found, unknown } = traitWords(p);
  const genus = relatives[0]?.split(" ")[0]; // USDA's genus, which isn't always the one Cal-IPC prints
  return (
    <>
      <p>{ratingWords(p)}{adviceOnly && <> <strong>{NOT_A_BAN}</strong></>}</p>
      {found.length > 0 && <p>What its assessment{p.reviewed ? `, reviewed in ${p.reviewed},` : ""} found:</p>}
      {found.length > 0 && <ul>{found.map((t) => <li key={t}>{t}</li>)}</ul>}
      {unknown.length > 0 && <p>Marked unknown: {unknown.join("; ")}.</p>}
      {relatives.length > 0 && <p>Lists I read also name {relatives.length} other <em>{genus}</em> species{genus !== p.name.split(" ")[0] && ", the genus USDA puts this plant in"}.</p>}
      <p className={`${s.src} ${s.calipc}`}>Rating and assessment by the California Invasive Plant Council: <span className={s.each}><a href={p.profile} target="_blank" rel="noreferrer">its page for this plant</a>.</span> <span className={s.each}><a href={CAL_IPC_ABOUT} target="_blank" rel="noreferrer">What the ratings can't tell you</a></span></p>
    </>
  );
}
