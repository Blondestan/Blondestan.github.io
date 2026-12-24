import { Motion, steer } from './steering';

const still: Motion = { x: 0, z: 10, vx: 0, vz: 0, heading: 0 };
const base = { dt: 1 / 60, maxSpeed: 10, agility: 8, restHeading: 0, obstacles: [], worldRadius: 50 };

function walk(start: Motion, target: { x: number; z: number } | null, steps: number, options = {}): Motion {
  let motion = start;
  for (let i = 0; i < steps; i++) motion = steer(motion, target, { ...base, ...options });
  return motion;
}

describe('steer', () => {
  it('walks to the pointer and stops there', () => {
    const end = walk(still, { x: 12, z: 10 }, 600);
    expect(Math.abs(end.x - 12)).toBeLessThan(1.2);
    expect(Math.hypot(end.vx, end.vz)).toBeLessThan(0.1);
  });

  it('never enters an obstacle, even when it starts in the middle of one', () => {
    const obstacles = [{ x: 0, z: 0, radius: 5 }];
    let motion = still;
    for (let i = 0; i < 400; i++) {
      motion = steer(motion, { x: 1, z: -10 }, { ...base, obstacles });
      expect(Math.hypot(motion.x, motion.z)).toBeGreaterThanOrEqual(4.999);
    }
    const inside = walk({ ...still, z: 0 }, null, 1, { obstacles });
    expect(Math.hypot(inside.x, inside.z)).toBeCloseTo(5);
  });

  it('stays inside the world and keeps finite values', () => {
    const end = walk(still, { x: 1e9, z: 1e9 }, 2000);
    expect(Math.hypot(end.x, end.z)).toBeLessThanOrEqual(50.001);
    expect(Object.values(end).every(Number.isFinite)).toBe(true);
  });

  it('turns back to the camera when standing', () => {
    expect(walk({ ...still, heading: 3 }, null, 600).heading).toBeCloseTo(0, 1);
  });
});
