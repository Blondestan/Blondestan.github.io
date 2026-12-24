import { hash } from './random';

export interface Point {
  x: number;
  z: number;
}

const RING_GAP = 23;
/** First ring in the order it fills up, in degrees. Negative angles are further from the camera. */
const FIRST_RING = [-38, 218, 35, 145, -90, 90];

/** Where each project stands. The home is at 0,0. Earlier projects never move when one is added. */
export function placeLandmarks(count: number): Point[] {
  const points: Point[] = [];
  for (let ring = 1; points.length < count; ring++) {
    const slots = FIRST_RING.length * ring;
    for (let slot = 0; slot < slots && points.length < count; slot++) {
      // Outer rings fill in alternating halves, so the world grows evenly.
      const spread = slot % 2 === 0 ? slot / 2 : slots / 2 + (slot - 1) / 2;
      const degrees = ring === 1 ? FIRST_RING[slot] : (spread * 360) / slots + ring * 17;
      const angle = (degrees * Math.PI) / 180;
      points.push({ x: Math.cos(angle) * RING_GAP * ring, z: Math.sin(angle) * RING_GAP * ring });
    }
  }
  return points;
}

/**
 * Gives every project one of `variants` premade scenes. The pick looks random but follows
 * the name, and a scene is not repeated until all of them are in use.
 */
export function assignVariants(names: readonly string[], variants: number): number[] {
  let used = new Set<number>();
  return names.map((name) => {
    if (used.size === variants) used = new Set();
    let choice = hash(name) % variants;
    while (used.has(choice)) choice = (choice + 1) % variants;
    used.add(choice);
    return choice;
  });
}

/** Distance from the home to the edge of the walkable world. */
export function worldRadius(points: readonly Point[]): number {
  return Math.max(RING_GAP, ...points.map((p) => Math.hypot(p.x, p.z))) + 16;
}

/** Each path leads from a landmark to the closest place nearer to the home. */
export function connectPaths(points: readonly Point[]): [Point, Point][] {
  const home: Point = { x: 0, z: 0 };
  const reach = (p: Point) => Math.hypot(p.x, p.z);
  return points.map((point) => {
    const inner = [home, ...points.filter((other) => reach(other) < reach(point) - 1)];
    const gap = (other: Point) => Math.hypot(other.x - point.x, other.z - point.z);
    return [point, inner.reduce((best, other) => (gap(other) < gap(best) ? other : best))];
  });
}

export function distanceToSegment(x: number, z: number, [a, b]: [Point, Point]): number {
  const dx = b.x - a.x;
  const dz = b.z - a.z;
  const along = Math.min(1, Math.max(0, ((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz || 1)));
  return Math.hypot(x - a.x - along * dx, z - a.z - along * dz);
}
