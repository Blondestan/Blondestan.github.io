import type { Point } from './layout';

export interface Obstacle extends Point {
  radius: number;
}

export interface Motion extends Point {
  vx: number;
  vz: number;
  heading: number;
}

const ARRIVED = 0.9;

function turnTowards(from: number, to: number, amount: number): number {
  const gap = Math.atan2(Math.sin(to - from), Math.cos(to - from));
  return from + gap * Math.min(1, amount);
}

/** Moves the traveller one step towards `target`, around obstacles and inside the world. */
export function steer(
  motion: Motion,
  target: Point | null,
  options: { dt: number; maxSpeed: number; agility: number; restHeading: number; obstacles: readonly Obstacle[]; worldRadius: number },
): Motion {
  const { dt, maxSpeed, agility, restHeading, obstacles, worldRadius } = options;
  const dx = target ? target.x - motion.x : 0;
  const dz = target ? target.z - motion.z : 0;
  const distance = Math.hypot(dx, dz);
  const speed = distance > ARRIVED ? Math.min(maxSpeed, (distance - ARRIVED) * 1.8) : 0;
  const blend = 1 - Math.exp(-agility * dt);
  const vx = motion.vx + ((distance ? (dx / distance) * speed : 0) - motion.vx) * blend;
  const vz = motion.vz + ((distance ? (dz / distance) * speed : 0) - motion.vz) * blend;

  let x = motion.x + vx * dt;
  let z = motion.z + vz * dt;
  for (const obstacle of obstacles) {
    const ox = x - obstacle.x;
    const oz = z - obstacle.z;
    const gap = Math.hypot(ox, oz);
    if (gap >= obstacle.radius) continue;
    // Pushing outwards makes the traveller slide around the edge.
    const push = gap > 1e-6 ? obstacle.radius / gap : 0;
    x = push ? obstacle.x + ox * push : obstacle.x + obstacle.radius;
    z = push ? obstacle.z + oz * push : obstacle.z;
  }
  const reach = Math.hypot(x, z);
  if (reach > worldRadius) {
    x *= worldRadius / reach;
    z *= worldRadius / reach;
  }
  const moving = Math.hypot(vx, vz) > 0.6;
  // Standing still, the traveller turns to its best side for the camera.
  const heading = turnTowards(motion.heading, moving ? Math.atan2(vx, vz) : restHeading, (moving ? agility * 1.2 : 1.6) * dt);
  return { x, z, vx, vz, heading };
}
