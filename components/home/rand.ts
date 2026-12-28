/** The same "random" number for the same seed every time, so the server and the browser draw the same thing. */
export const rand = (i: number): number => { const x = Math.sin(i * 12.9898 + 78.233) * 43758.5453; return x - Math.floor(x); };
