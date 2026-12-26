"use client";

import { useSyncExternalStore } from "react";

// New Year decorations come down by themselves. Decided in the browser: prerendered pages would
// otherwise keep them until the next rebuild. Move the date forward next December.
const HOLIDAY_END = Date.parse("2027-01-15T00:00:00+06:00");

const noop = () => () => {};

function useHoliday() {
  return useSyncExternalStore(
    noop,
    () => Date.now() < HOLIDAY_END,
    () => false,
  );
}

// Snow stays at the top: over the whole page it got in the way of looking at the goods. From `md` up
// one fall runs from the header through the category row under it (4rem + 6.375rem, both sticky).
export function HeaderSnow() {
  if (!useHoliday()) return null;
  return (
    <>
      <Flakes flakes={PHONE_FLAKES} className="absolute inset-0 rounded-2xl md:hidden" />
      <Flakes flakes={WIDE_FLAKES} className="absolute inset-x-0 top-0 hidden h-[10.375rem] md:block" />
    </>
  );
}

export function SantaHat() {
  if (!useHoliday()) return null;
  return (
    <svg
      aria-hidden
      viewBox="0 0 32 28"
      className="santa-hat pointer-events-none absolute -top-[0.3em] left-[0.22em] w-[0.6em] -rotate-12"
    >
      <path d="M4 22C6 10 14 2 22 4c5 1.500 7 7 7 12l-4-4c0 3 0 7 1 10Z" fill="#dc2626" />
      <rect x="2" y="20" width="26" height="7" rx="3.500" fill="#fff" stroke="#d1d5db" />
      <circle cx="28" cy="17" r="4" fill="#fff" stroke="#d1d5db" />
    </svg>
  );
}

// Spread by arithmetic rather than chance, so every render places the flakes the same way.
// Three depths: a near flake is bigger, clearer and falls faster than a far one.
function makeFlakes(count: number, smallest: number, crossing: number) {
  return Array.from({ length: count }, (_, i) => {
    const depth = i % 3;
    // The fall plus the wait that follows it, which is the last 35% of the animation.
    const duration = (crossing * (1.4 - depth * 0.25) + ((i * 7) % 5) * 0.3) / 0.65;
    const sway = 1.6 + ((i * 3) % 7) * 0.3;
    return {
      // 0 is the plain one in .snowflake; the rest swap its picture.
      kind: i % 5,
      column: {
        left: `${(i * 41 + 3) % 100}%`,
        animationDuration: `${duration}s`,
        animationDelay: `${-((i * 5.3) % duration)}s`,
      },
      // Each flake rocks from side to side and turns at its own pace.
      flake: {
        width: smallest + depth * 4 + (i % 2) * 2,
        height: smallest + depth * 4 + (i % 2) * 2,
        opacity: 0.45 + depth * 0.2,
        animationDuration: `${sway}s, ${6 + ((i * 5) % 7)}s`,
        animationDelay: `${-((i * 1.7) % (sway * 2))}s, 0s`,
        animationDirection: `alternate, ${i % 2 ? "reverse" : "normal"}`,
        "--sway": `${6 + ((i * 11) % 5) * 4}px`,
      } as React.CSSProperties,
    };
  });
}

// Seconds for a middle flake to cross the box; the wide one is taller and gets more of both.
const PHONE_FLAKES = makeFlakes(17, 6, 3);
const WIDE_FLAKES = makeFlakes(60, 6, 5.5);

// A flake that has landed waits unseen and then starts somewhere else, so the loop does not show.
// The spin of the picture inside bubbles up too and is not a new fall.
function moveAway(e: React.AnimationEvent<HTMLSpanElement>) {
  if (e.target === e.currentTarget) e.currentTarget.style.left = `${Math.random() * 100}%`;
}

// Each flake rides a column as tall as the box, so one animation serves the header and the whole page.
function Flakes({ flakes, className }: { flakes: ReturnType<typeof makeFlakes>; className: string }) {
  return (
    <span aria-hidden className={`pointer-events-none overflow-hidden motion-reduce:hidden ${className}`}>
      {flakes.map(({ kind, column, flake }, i) => (
        <span key={i} className="snow-column" style={column} onAnimationIteration={moveAway}>
          <span className={`snowflake kind-${kind}`} style={flake} />
        </span>
      ))}
    </span>
  );
}
