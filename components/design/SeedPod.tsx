/** The signature object: a seed pod with one dark seed (the bad seed). Inline SVG, no library. Decorative. */
export function SeedPod({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 640 640" aria-hidden="true" focusable="false">
      <path d="M40 520C60 230 300 40 600 52 590 350 330 560 40 520Z" fill="#1F5A3C" />
      <path d="M40 520C70 300 270 120 600 52 560 280 330 500 40 520Z" fill="#123A26" />
      <path d="M40 520C190 410 400 250 600 52" fill="none" stroke="#2C7A52" strokeWidth="6" strokeLinecap="round" />
      <g fill="#F1EBD2">
        <circle cx="150" cy="430" r="30" />
        <circle cx="238" cy="352" r="34" />
        <circle cx="338" cy="268" r="36" />
        <circle cx="440" cy="186" r="32" />
      </g>
      <g transform="translate(468 500) rotate(-14)">
        <circle r="40" fill="#14180F" />
        <circle r="40" fill="none" stroke="#F1EBD2" strokeWidth="5" />
        <path d="M-6 -36 L4 -14 L-8 -2 L6 14 L-2 36" fill="none" stroke="#F1EBD2" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
      </g>
    </svg>
  );
}
