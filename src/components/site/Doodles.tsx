import type { SVGProps } from "react";

type P = SVGProps<SVGSVGElement>;
const base = { fill: "none", stroke: "currentColor", strokeLinecap: "round", strokeLinejoin: "round" } as const;

export function Crown(props: P) {
  return (
    <svg viewBox="0 0 48 40" aria-hidden="true" {...base} strokeWidth={3.5} {...props}>
      <path d="M6 30 L4 9 L15 19 L24 5 L33 19 L44 9 L42 30 Z" />
      <path d="M8 36 H40" />
    </svg>
  );
}

export function Squiggle(props: P) {
  return (
    <svg viewBox="0 0 80 40" aria-hidden="true" {...base} strokeWidth={5} {...props}>
      <path d="M5 30 C12 4, 24 4, 28 20 S44 38, 50 18 S66 2, 75 14" />
    </svg>
  );
}

export function Star(props: P) {
  return (
    <svg viewBox="0 0 40 40" aria-hidden="true" {...base} strokeWidth={2.5} {...props}>
      <path d="M20 4 L24 15 L36 15 L26 22 L30 34 L20 27 L10 34 L14 22 L4 15 L16 15 Z" />
    </svg>
  );
}

export function Burst(props: P) {
  return (
    <svg viewBox="0 0 40 40" aria-hidden="true" {...base} strokeWidth={3} {...props}>
      <path d="M8 30 L16 24 M20 34 L20 24 M32 30 L25 23 M6 18 L15 18" />
    </svg>
  );
}

export function Underline(props: P) {
  return (
    <svg viewBox="0 0 200 14" aria-hidden="true" preserveAspectRatio="none" {...base} strokeWidth={4} {...props}>
      <path d="M3 9 C40 2, 70 12, 110 6 S170 3, 197 8" />
    </svg>
  );
}

export function DashedArrow(props: P) {
  return (
    <svg viewBox="0 0 90 70" aria-hidden="true" {...base} strokeWidth={3} {...props}>
      <path d="M6 10 C40 0, 78 18, 70 56" strokeDasharray="6 8" />
      <path d="M58 46 L70 58 L80 44" />
    </svg>
  );
}
