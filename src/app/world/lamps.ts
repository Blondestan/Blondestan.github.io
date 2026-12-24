import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  Color,
  DataTexture,
  Matrix4,
  Object3D,
  Points,
  PointsMaterial,
  Vector3,
} from 'three';
import type { Rand } from './random';

/** A glowing shape, and how far around it things catch its light. */
export interface Lamp {
  at: Vector3;
  color: Color;
  reach: number;
}

/** Lamps never burn a surface out, however many hang together. */
const BRIGHTEST = 1.1;

/** All lamps under an object, in the coordinates of the world. */
export function lampsIn(root: Object3D): Lamp[] {
  root.updateWorldMatrix(true, true);
  const lamps: Lamp[] = [];
  root.traverse((item) => {
    for (const lamp of (item.userData['lamps'] ?? []) as Lamp[]) lamps.push(moved(lamp, item.matrixWorld));
  });
  return lamps;
}

export function moved(lamp: Lamp, by: Matrix4): Lamp {
  return { ...lamp, at: lamp.at.clone().applyMatrix4(by) };
}

/**
 * Stores the light of lamps in the corners of a shape. Real lights would cost time for every pixel
 * of every frame; this costs a moment once. Each group holds lamps that stand together.
 */
export function bakeLamps(shape: BufferGeometry, groups: Lamp[][], offset = new Vector3()): void {
  const position = shape.getAttribute('position');
  const normal = shape.getAttribute('normal');
  const light = new Float32Array(position.count * 3);
  const circles = groups
    .filter((lamps) => lamps.length)
    .map((lamps) => {
      const middle = lamps.reduce((sum, lamp) => sum.add(lamp.at), new Vector3()).divideScalar(lamps.length);
      return { lamps, middle, radius: Math.max(...lamps.map((lamp) => lamp.at.distanceTo(middle) + lamp.reach)) };
    });
  const point = new Vector3();
  const facing = new Vector3();
  const ray = new Vector3();
  const sum = new Color();
  for (let i = 0; i < position.count; i++) {
    point.fromBufferAttribute(position, i).add(offset);
    sum.setRGB(0, 0, 0);
    for (const { lamps, middle, radius } of circles) {
      if (point.distanceToSquared(middle) > radius * radius) continue;
      facing.fromBufferAttribute(normal, i);
      for (const { at, color, reach } of lamps) {
        const distance = ray.copy(at).sub(point).length();
        if (distance >= reach) continue;
        // Light also bends a little around edges, so faces turned away are not black.
        const towards = distance ? Math.max(0, ray.dot(facing) / distance) * 0.75 + 0.25 : 1;
        const strength = (1 - distance / reach) ** 2 * towards;
        sum.r += color.r * strength;
        sum.g += color.g * strength;
        sum.b += color.b * strength;
      }
    }
    const peak = Math.max(sum.r, sum.g, sum.b);
    if (peak > BRIGHTEST) sum.multiplyScalar(BRIGHTEST / peak);
    sum.toArray(light, i * 3);
  }
  shape.setAttribute('lamp', new BufferAttribute(light, 3));
}

/** Soft round shine for all lamps together, in one draw call. */
export function halos(lamps: Lamp[], size: number): Points<BufferGeometry, PointsMaterial> {
  const shape = new BufferGeometry().setFromPoints(lamps.map((lamp) => lamp.at));
  shape.setAttribute('color', new BufferAttribute(new Float32Array(lamps.flatMap((lamp) => lamp.color.toArray())), 3));
  const material = new PointsMaterial({
    size,
    map: shine(),
    vertexColors: true,
    transparent: true,
    blending: AdditiveBlending,
    depthWrite: false,
    fog: false,
  });
  const points = new Points(shape, material);
  points.frustumCulled = false;
  return points;
}

function shine(): DataTexture {
  const size = 32;
  const pixels = new Uint8Array(size * size * 4);
  for (let i = 0; i < size * size; i++) {
    const away = Math.hypot((i % size) + 0.5 - size / 2, Math.floor(i / size) + 0.5 - size / 2) / (size / 2);
    pixels.set([255, 255, 255, 255 * 0.55 * Math.max(0, 1 - away) ** 2], i * 4);
  }
  const texture = new DataTexture(pixels, size, size);
  texture.needsUpdate = true;
  return texture;
}

export interface Flies {
  color: string;
  count: number;
  /** Lowest and highest flight over the ground. */
  between: [number, number];
}

/** Small lights that wander around the traveller, such as fireflies. */
export function swarm({ color, count, between: [low, high] }: Flies, rand: Rand) {
  const flies = Array.from({ length: count }, () => ({ x: rand() * 50, z: rand() * 40, y: rand(), phase: rand() * 6 }));
  const tint = new Color(color);
  const points = halos(
    flies.map(() => ({ at: new Vector3(), color: tint, reach: 0 })),
    1.5,
  );
  const wrap = (value: number, size: number) => ((value % size) + size) % size;
  const animate = (time: number, around: Vector3) => {
    const position = points.geometry.getAttribute('position');
    const colors = points.geometry.getAttribute('color');
    flies.forEach((fly, i) => {
      const x = fly.x + Math.sin(time * 0.5 + fly.phase) * 2;
      const z = fly.z + Math.cos(time * 0.4 + fly.phase * 2) * 2;
      const y = low + (high - low) * (0.5 + 0.5 * Math.sin(time * 0.7 + fly.y * 6));
      position.setXYZ(i, around.x - 25 + wrap(x - around.x, 50), y, around.z - 22 + wrap(z - around.z, 40));
      const blink = Math.max(0, Math.sin(time * 1.6 + fly.phase * 3)) * 0.85 + 0.15;
      colors.setXYZ(i, tint.r * blink, tint.g * blink, tint.b * blink);
    });
    position.needsUpdate = colors.needsUpdate = true;
  };
  return { points, animate };
}
