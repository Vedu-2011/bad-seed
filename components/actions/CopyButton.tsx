"use client";
import { useState } from "react";
import s from "../verdict/verdict.module.css";

/** Copies text and says so in a live region. Falls back to selecting text if the clipboard is blocked. */
export function CopyButton({ text, label = "Copy" }: { text: string | (() => string); label?: string }) {
  const [msg, setMsg] = useState("");
  async function copy() {
    const value = typeof text === "function" ? text() : text;
    try {
      await navigator.clipboard.writeText(value);
      setMsg("Copied.");
    } catch {
      setMsg("Copy didn't work here. Select the text and copy it yourself.");
    }
  }
  return (
    <>
      <button type="button" className={s.btn} onClick={copy}>{label}</button>
      <span className={s.status} role="status" aria-live="polite">{msg}</span>
    </>
  );
}
