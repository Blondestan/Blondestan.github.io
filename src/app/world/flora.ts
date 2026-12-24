import { Rand, between, pick } from './random';
import { Sculpt } from './sculpt';

/** Plants and buildings shared by more than one season. */

export function roundTree(s: Sculpt, x: number, z: number, size: number, leaves: string[], trunk = '#6d4a2f'): void {
  s.tube(0.14 * size, 0.24 * size, 1.6 * size, trunk, { x, z }, 6);
  const crown: [number, number, number, number][] = [
    [0, 2.5, 0, 1.15],
    [0.75, 2.1, 0.25, 0.8],
    [-0.7, 2.2, -0.2, 0.85],
    [0.1, 2.1, 0.75, 0.75],
    [0, 3.2, -0.2, 0.75],
  ];
  crown.forEach(([dx, y, dz, r], i) =>
    s.ball(r * size, leaves[i % leaves.length], { x: x + dx * size, y: y * size, z: z + dz * size, ry: i }, 1, 0.28),
  );
}

export function pine(s: Sculpt, x: number, z: number, size: number, green: string, snow?: string): void {
  s.tube(0.13 * size, 0.18 * size, 0.7 * size, '#5b3d28', { x, z }, 6);
  [1.25, 1, 0.72].forEach((radius, i) => {
    const y = (0.5 + i * 0.85) * size;
    s.cone(radius * size, 1.35 * size, green, { x, y, z, ry: i }, 8);
    if (snow) s.cone(radius * 0.72 * size, 0.82 * size, snow, { x, y: y + 0.58 * size, z, ry: i }, 8);
  });
}

export function flower(s: Sculpt, x: number, z: number, color: string, height = 0.7): void {
  s.tube(0.03, 0.04, height, '#4b8a35', { x, z }, 4);
  s.cone(0.16, 0.3, color, { x, y: height + 0.26, z, rx: Math.PI }, 6);
  s.box(0.3, 0.03, 0.1, '#5d9c3f', { x, y: height * 0.3, z, ry: x * 5 + z });
}

export function flowerBed(s: Sculpt, rand: Rand, area: { x: number; z: number; w: number; d: number }, color: string): void {
  for (let row = 0; row < area.d; row += 0.55) {
    for (let col = 0; col < area.w; col += 0.5) {
      flower(s, area.x + col + between(rand, -0.1, 0.1), area.z + row + between(rand, -0.1, 0.1), color, between(rand, 0.5, 0.8));
    }
  }
}

export function fence(s: Sculpt, x1: number, z1: number, x2: number, z2: number, color: string): void {
  const length = Math.hypot(x2 - x1, z2 - z1);
  const ry = -Math.atan2(z2 - z1, x2 - x1);
  const posts = Math.max(1, Math.round(length / 1.1));
  for (let i = 0; i <= posts; i++) {
    s.box(0.16, 0.85, 0.16, color, { x: x1 + ((x2 - x1) * i) / posts, z: z1 + ((z2 - z1) * i) / posts, ry });
  }
  for (const y of [0.3, 0.6]) s.box(length, 0.1, 0.08, color, { x: (x1 + x2) / 2, y, z: (z1 + z2) / 2, ry });
}

export function rocks(s: Sculpt, rand: Rand, count: number, radius: number, color: string): void {
  for (let i = 0; i < count; i++) {
    const angle = rand() * Math.PI * 2;
    const size = between(rand, 0.25, 0.65);
    s.ball(size, color, { x: Math.cos(angle) * radius, y: size * 0.3, z: Math.sin(angle) * radius, ry: angle }, 0, 0.4);
  }
}

export interface HouseColors {
  wall: string;
  roof: string;
  timber: string;
  window: string;
  door: string;
}

/** The home at the centre of every land season: a timbered cottage facing the camera. */
export function cottage(s: Sculpt, c: HouseColors): void {
  s.box(6.4, 0.5, 5, '#8d8579', {});
  s.box(6, 2.8, 4.6, c.wall, { y: 0.5 });
  s.roof(7.2, 2.7, 5.6, c.roof, { y: 3.2 });
  s.roof(6, 2.25, 4.6, c.wall, { y: 3.2, z: 0.12 });
  for (const x of [-2.95, -1.05, 1.05, 2.95]) s.box(0.22, 2.8, 0.14, c.timber, { x, y: 0.5, z: 2.32 });
  for (const y of [0.5, 3.1]) s.box(6.1, 0.2, 0.16, c.timber, { y, z: 2.33 });
  s.box(1.3, 2, 0.14, c.door, { y: 0.5, z: 2.36 });
  s.ball(0.08, '#e8c35a', { x: 0.42, y: 1.45, z: 2.48 }, 0);
  s.box(1.8, 0.25, 1, '#a39a8c', { y: 0.12, z: 2.9 });
  for (const x of [-2, 2]) {
    s.box(1.25, 1.2, 0.12, c.timber, { x, y: 1.4, z: 2.33 });
    s.light(0.42, 0.42, 0.06, c.window, { x: x - 0.26, y: 1.52, z: 2.4 });
    s.light(0.42, 0.42, 0.06, c.window, { x: x + 0.26, y: 1.52, z: 2.4 });
    s.light(0.42, 0.42, 0.06, c.window, { x: x - 0.26, y: 2.04, z: 2.4 });
    s.light(0.42, 0.42, 0.06, c.window, { x: x + 0.26, y: 2.04, z: 2.4 });
    s.box(1.4, 0.24, 0.4, c.timber, { x, y: 1.12, z: 2.5 });
  }
  s.light(0.6, 0.6, 0.06, c.window, { y: 3.8, z: 2.44 });
  s.box(0.95, 2.6, 0.95, '#93705c', { x: 2, y: 4, z: -0.8 });
  s.box(1.15, 0.25, 1.15, '#7a5b4a', { x: 2, y: 6.5, z: -0.8 });
}

export function smoke(stage: import('./theme').Stage, x: number, y: number, z: number): void {
  for (let i = 0; i < 3; i++) {
    stage.moving(new Sculpt().ball(0.34, '#f1eeea', {}, 1, 0.2), (puff, time) => {
      const age = (time * 0.22 + i / 3) % 1;
      puff.position.set(x + age * 1.1, y + age * 2.8, z);
      puff.scale.setScalar(Math.sin(age * Math.PI) * (0.6 + age));
    });
  }
}

export function pickMany<T>(rand: Rand, items: readonly T[], count: number): T[] {
  return Array.from({ length: count }, () => pick(rand, items));
}
