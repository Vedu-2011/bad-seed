"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { askServer, OFF_WITH_READS, offWords, readWords, type Asked } from "@/lib/ai-reader/client";
import type { AiLine } from "@/lib/ai-reader/lines";
import { parseReads, writeReads } from "@/lib/ai-reader/reads";
import type { Off } from "@/lib/ai-reader/read";
import s from "./verdict.module.css";

const AT_A_TIME = 10; // the server takes ten titles in one request

/** `ready`: the server has what it needs to ask the AI. `guessed`: lines whose card shows the AI's guess. */
interface Props { ready: boolean; lines: AiLine[]; guessed: number[]; state: string; list: string; pasted: string; read: string }

/** A button, never automatic: the lines my own reader couldn't read go to the AI only when the person asks. */
export function AiRead({ ready, lines, guessed, state, list, pasted, read }: Props) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [asked, setAsked] = useState<(Asked & { at: string }) | null>(null), address = useSearchParams().get("read") ?? "";
  const here = useRef(true);
  useEffect(() => { here.current = true; return () => { here.current = false; }; }, []);
  const many = lines.length > 1;
  // A line that has an answer in the address and is still here: the page's own checks didn't take that answer.
  const reads = parseReads(read), shown = { open: lines.map((l) => l.line), guessed, dropped: lines.some((l) => reads.has(l.line)), before: guessed.length > 0 || [...reads.keys()].some((l) => !lines.some((o) => o.line === l)) };

  async function ask() {
    setBusy(true);
    setAsked(null);
    const found = new Map<number, string>();
    let off: Off | null = null, failed = false, answered = 0;
    for (let i = 0; i < lines.length && !failed; i += AT_A_TIME) {
      const part = lines.slice(i, i + AT_A_TIME), answer = await askServer("/api/read-title", part.map((l) => l.title));
      answer?.reads.forEach((r, j) => { if (r.status !== "not_read") answered++; if (r.status === "plant" || r.status === "guess") found.set(part[j].line, `${r.plant.symbol}-${r.plant.mark}`); });
      off = answer?.off ?? off;
      failed = !answer || answer.off !== null;
    }
    if (!here.current) return; // they went to another page, so don't pull them back
    setBusy(false);
    // The words below belong to the address the answers are in. After Back, that is another one, so they go away.
    const at = found.size ? writeReads(new Map([...reads, ...found])) : address;
    setAsked({ failed, off, answered, named: [...found.keys()], of: lines.length, at });
    if (found.size) router.push(`/result?${new URLSearchParams({ state, list, ...(pasted ? { pasted } : {}), read: at }).toString()}`, { scroll: false });
  }

  const title = many ? `${lines.length} of your lines` : "one of your lines"; // only the lines it may be asked about: one that is too long, or has a guess already, isn't in it
  if (!ready) return (
    <section className={s.panel} aria-labelledby="ai-read">
      <h2 id="ai-read">I couldn&apos;t read all of your list</h2>
      <p>{read ? OFF_WITH_READS : offWords("off")}</p>
    </section>
  );
  return (
    <section className={s.panel} aria-labelledby="ai-read">
      <h2 id="ai-read">AI can try {title}</h2>
      <p>I couldn&apos;t read all of {many ? "them" : "it"}. If you press the button, {many ? "those lines go" : "that line goes"} to my server, and from there {many ? "they" : "it"} may go on to Anthropic, the company that makes the AI. AI only suggests the plant&apos;s name. My code checks it against the USDA list, and the law lists decide. Send plant names only, nothing about yourself.</p>
      <div className={s.btns}>
        <button className={s.btn} type="button" onClick={ask} disabled={busy}>{busy ? "Reading…" : many ? `Let AI read ${lines.length} lines` : "Let AI read it"}</button>
      </div>
      <p className={s.status} role="status">{busy ? "" : readWords(asked?.at === address ? asked : null, shown)}</p>
    </section>
  );
}
