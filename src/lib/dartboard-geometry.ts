import type { Dart, Multiplier } from './scoring';

export const NUMBER_ORDER = [
  20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5,
];

export const RINGS = {
  bull: 0.037,
  outerBull: 0.094,
  tripleInner: 0.582,
  tripleOuter: 0.629,
  doubleInner: 0.953,
  doubleOuter: 1.0,
};

const WEDGE_DEG = 18;

/** Normalize degrees to [0, 360). */
function norm360(deg: number): number {
  return ((deg % 360) + 360) % 360;
}

/** angle measured clockwise from the top (12 o'clock). */
export function wedgeNumberFromAngle(angleDeg: number): number {
  const a = norm360(angleDeg + WEDGE_DEG / 2);
  const index = Math.floor(a / WEDGE_DEG) % NUMBER_ORDER.length;
  return NUMBER_ORDER[index];
}

/** Screen coords (y points down). Returns angle clockwise from top. */
export function pointToPolar(x: number, y: number): { r: number; angle: number } {
  const r = Math.sqrt(x * x + y * y);
  const angle = norm360((Math.atan2(x, -y) * 180) / Math.PI);
  return { r, angle };
}

/** Screen coords (y points down). */
export function polarToPoint(r: number, angleDeg: number): [number, number] {
  const a = (angleDeg * Math.PI) / 180;
  return [r * Math.sin(a), -r * Math.cos(a)];
}

function makeDart(base: number, multiplier: Multiplier, label: string): Dart {
  return { base, multiplier, label };
}

/** r is normalized so 1.0 is the outer edge of the double ring. */
export function getDart(r: number, angleDeg: number): Dart | null {
  if (r <= RINGS.bull) return makeDart(25, 2, 'Bull');
  if (r <= RINGS.outerBull) return makeDart(25, 1, '25');
  if (r > RINGS.doubleOuter) return null;

  const n = wedgeNumberFromAngle(angleDeg);
  if (r > RINGS.doubleInner) return makeDart(n, 2, `D${n}`);
  if (r > RINGS.tripleOuter) return makeDart(n, 1, `${n}`);
  if (r > RINGS.tripleInner) return makeDart(n, 3, `T${n}`);
  return makeDart(n, 1, `${n}`);
}

/** SVG path for an annular sector between two radii and two angles (y-down). */
export function annularSectorPath(
  rInner: number,
  rOuter: number,
  a0: number,
  a1: number,
): string {
  const [x0o, y0o] = polarToPoint(rOuter, a0);
  const [x1o, y1o] = polarToPoint(rOuter, a1);
  const [x1i, y1i] = polarToPoint(rInner, a1);
  const [x0i, y0i] = polarToPoint(rInner, a0);
  const large = a1 - a0 <= 180 ? 0 : 1;
  return [
    `M ${x0o} ${y0o}`,
    `A ${rOuter} ${rOuter} 0 ${large} 1 ${x1o} ${y1o}`,
    `L ${x1i} ${y1i}`,
    `A ${rInner} ${rInner} 0 ${large} 0 ${x0i} ${y0i}`,
    'Z',
  ].join(' ');
}
