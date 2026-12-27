"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { askServer, readWords, type Asked } from "@/lib/ai-reader/client";
import type { AiLine } from "@/lib/ai-reader/lines";
import { parseReads, writeReads } from "@/lib/ai-reader/reads";
import type { Off } from "@/lib/ai-reader/read";
import s from "./verdict.module.css";

const AT_A_TIME = 10; // the server takes ten titles in one request

interface Props { lines: AiLine[]; state: string; list: string; pasted: string; read: string }

/** A button, never automatic: the lines my own reader couldn't read go to the AI only when the person asks. */
export function AiRead({ lines, state, list, pasted, read }: Props) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [asked, setAsked] = useState<Asked | null>(null);
  const here = useRef(true);
  useEffect(() => { here.current = true; return () => { here.current = false; }; }, []);
  const many = lines.length > 1;
  // A line that has an answer in the address and is still here: the page's own checks didn't take that answer.
  const reads = parseReads(read), dropped = lines.filter((l) => reads.has(l.line)).map((l) => l.line);

  async function ask() {
    setBusy(true);
    setAsked(null);
    const found = new Map<number, string>();
    let off: Off | null = null, failed = false;
    for (let i = 0; i < lines.length && !failed; i += AT_A_TIME) {
      const part = lines.slice(i, i + AT_A_TIME), answer = await askServer("/api/read-title", part.map((l) => l.title));
      answer?.reads.forEach((r, j) => { if (r.status === "plant") found.set(part[j].line, `${r.plant.symbol}-${r.plant.mark}`); });
      off = answer?.off ?? off;
      failed = !answer || answer.off !== null;
    }
    if (!here.current) return; // they went to another page, so don't pull them back
    setBusy(false);
    setAsked({ failed, off, found: [...found.keys()], of: lines.length });
    if (found.size) router.push(`/result?${new URLSearchParams({ state, list, ...(pasted ? { pasted } : {}), read: writeReads(new Map([...reads, ...found])) }).toString()}`, { scroll: false });
  }

  return (
    <section className={s.panel} aria-labelledby="ai-read">
      <h2 id="ai-read">I couldn&apos;t read {many ? `${lines.length} of your lines` : "one of your lines"}</h2>
      <p>AI can try. If you press the button, {many ? "those lines go" : "that line goes"} to my server and then to Anthropic, the company that makes the AI. AI only suggests the plant&apos;s name. My code checks it against the USDA list, and the law lists decide. Send plant names only, nothing about yourself.</p>
      <div className={s.btns}>
        <button className={s.btn} type="button" onClick={ask} disabled={busy}>{busy ? "Reading…" : many ? `Let AI read ${lines.length} lines` : "Let AI read it"}</button>
      </div>
      <p className={s.status} role="status">{busy ? "" : readWords(asked, dropped)}</p>
    </section>
  );
}
