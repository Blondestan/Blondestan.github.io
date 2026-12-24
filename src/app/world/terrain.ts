import { BufferAttribute, BufferGeometry, Color, MathUtils, PlaneGeometry } from 'three';
import { Point, connectPaths, distanceToSegment } from './layout';
import type { Theme } from './theme';

const ISLAND_RADIUS = 7.6;
const SEABED = -3;

export type HeightAt = (x: number, z: number) => number;

/** Gentle repeatable noise between about -1 and 1. */
function noise(x: number, z: number): number {
  return (Math.sin(x * 0.17 + z * 0.09) + Math.sin(z * 0.21 - x * 0.06 + 1.7) + Math.sin((x + z) * 0.34 + 0.6) * 0.45) / 2.45;
}

/** Distance from the middle of island number `i` to its waterline. */
function shoreRadius(angle: number, i: number): number {
  return ISLAND_RADIUS + Math.sin(angle * 3 + i * 2) * 0.7 + Math.sin(angle * 5 + i) * 0.4;
}

/** A band of surf that follows the shore of island number `i`. */
export function foamRing(i: number): BufferGeometry {
  const steps = 72;
  const corners: number[] = [];
  for (let step = 0; step < steps; step++) {
    const [a, b] = [step, step + 1].map((n) => (n / steps) * Math.PI * 2);
    const at = (angle: number, extra: number) => {
      const radius = shoreRadius(angle, i) + extra;
      return [Math.cos(angle) * radius, 0, Math.sin(angle) * radius];
    };
    const width = (angle: number) => 0.45 + Math.sin(angle * 9 + i) * 0.14;
    const [a0, a1, b0, b1] = [at(a, -0.15), at(a, width(a)), at(b, -0.15), at(b, width(b))];
    corners.push(...a0, ...b0, ...a1, ...a1, ...b0, ...b1);
  }
  return new BufferGeometry().setAttribute('position', new BufferAttribute(new Float32Array(corners), 3));
}

export class Terrain {
  readonly paths: [Point, Point][];
  private readonly places: Point[];

  constructor(
    private readonly theme: Theme,
    landmarks: Point[],
    readonly radius: number,
  ) {
    this.places = [{ x: 0, z: 0 }, ...landmarks];
    this.paths = theme.water ? [] : connectPaths(landmarks);
  }

  readonly heightAt: HeightAt = (x, z) => (this.theme.water ? this.islandHeight(x, z) : this.landHeight(x, z));

  distanceToPlace(x: number, z: number): number {
    return Math.min(...this.places.map((p) => Math.hypot(x - p.x, z - p.z)));
  }

  distanceToPath(x: number, z: number): number {
    const wobble = noise(x * 2.4, z * 2.4) * 0.8;
    return Math.min(Infinity, ...this.paths.map((path) => distanceToSegment(x + wobble, z + wobble, path)));
  }

  geometry(): BufferGeometry {
    const size = (this.radius + 45) * 2;
    const steps = Math.min(240, Math.round(size / 0.8));
    const shape = new PlaneGeometry(size, size, steps, steps).rotateX(-Math.PI / 2).toNonIndexed();
    const position = shape.getAttribute('position');
    for (let i = 0; i < position.count; i++) position.setY(i, this.heightAt(position.getX(i), position.getZ(i)));
    shape.computeVertexNormals();

    const colors = new Float32Array(position.count * 3);
    for (let i = 0; i < position.count; i++) {
      this.colorAt(position.getX(i), position.getY(i), position.getZ(i)).toArray(colors, i * 3);
    }
    shape.setAttribute('color', new BufferAttribute(colors, 3));
    shape.deleteAttribute('uv');
    return shape;
  }

  private landHeight(x: number, z: number): number {
    const flat = Math.min(MathUtils.smoothstep(this.distanceToPlace(x, z), 6, 13), MathUtils.smoothstep(this.distanceToPath(x, z), 1.5, 6));
    const beyond = Math.max(0, Math.hypot(x, z) - this.radius - 2) / 26;
    const ridge = Math.min(1, beyond) ** 1.3 * this.theme.rim * (1 + noise(x * 1.9, z * 1.9) * 0.7);
    return noise(x, z) * this.theme.hills * flat + ridge;
  }

  private islandHeight(x: number, z: number): number {
    let height = SEABED;
    this.places.forEach((p, i) => {
      const angle = Math.atan2(z - p.z, x - p.x);
      const distance = Math.hypot(x - p.x, z - p.z) - shoreRadius(angle, i);
      height = Math.max(height, MathUtils.lerp(this.theme.hills, SEABED, MathUtils.smoothstep(distance, -2.6, 4.2)));
    });
    return height + noise(x * 2, z * 2) * 0.12;
  }

  private colorAt(x: number, y: number, z: number): Color {
    const { ground, water, hills } = this.theme;
    const tint = noise(x * 3.1, z * 2.7);
    if (water) {
      const color = new Color(water.sand);
      color.lerp(new Color(ground.high), MathUtils.smoothstep(y, hills * 0.72, hills * 0.95));
      return color.offsetHSL(0, 0, tint * 0.018);
    }
    const color = new Color(ground.low).lerp(new Color(ground.high), MathUtils.clamp(0.5 + noise(x, z) * 0.5, 0, 1));
    color.lerp(new Color(ground.patch), 0.6 * MathUtils.smoothstep(tint, 0.2, 0.6));
    const path = 1 - MathUtils.smoothstep(this.distanceToPath(x, z), 0.8, 2.6);
    return color.lerp(new Color(ground.path), path).offsetHSL(0, 0, noise(x * 9, z * 11) * 0.012);
  }
}

/** Radius around a landmark that the traveller cannot enter. */
export function landmarkRadius(theme: Theme): number {
  return theme.water ? ISLAND_RADIUS + 2.6 : 5.8;
}
