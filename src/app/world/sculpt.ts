import {
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  Color,
  ConeGeometry,
  CylinderGeometry,
  Euler,
  ExtrudeGeometry,
  Group,
  IcosahedronGeometry,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  Quaternion,
  Shape,
  TorusGeometry,
  Vector2,
  Vector3,
} from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { hash, seeded } from './random';

export interface Place {
  x?: number;
  y?: number;
  z?: number;
  rx?: number;
  ry?: number;
  rz?: number;
  /** Uniform scale, or one value for each axis. */
  s?: number | [number, number, number];
}

export const solidMaterial = new MeshLambertMaterial({ vertexColors: true });
const glowMaterial = new MeshBasicMaterial({ vertexColors: true });

/**
 * Collects simple shapes and bakes them into one low-poly mesh, so a whole landmark costs
 * one draw call. Boxes, cones and cylinders stand on their base; balls and rings are centred.
 */
export class Sculpt {
  private readonly solid: BufferGeometry[] = [];
  private readonly glowing: BufferGeometry[] = [];

  box(w: number, h: number, d: number, color: string, place: Place = {}): this {
    return this.add(new BoxGeometry(w, h, d).translate(0, h / 2, 0), color, place);
  }

  cone(radius: number, h: number, color: string, place: Place = {}, sides = 7): this {
    return this.add(new ConeGeometry(radius, h, sides).translate(0, h / 2, 0), color, place);
  }

  tube(top: number, bottom: number, h: number, color: string, place: Place = {}, sides = 8): this {
    return this.add(new CylinderGeometry(top, bottom, h, sides).translate(0, h / 2, 0), color, place);
  }

  ball(radius: number, color: string, place: Place = {}, detail = 1, rough = 0): this {
    const shape = new IcosahedronGeometry(radius, detail);
    return this.add(rough ? roughen(shape, radius * rough) : shape, color, place);
  }

  ring(radius: number, thickness: number, color: string, place: Place = {}, sides = 14): this {
    return this.add(new TorusGeometry(radius, thickness, 5, sides), color, place);
  }

  /** A triangular prism lying along z, used for roofs. */
  roof(w: number, h: number, d: number, color: string, place: Place = {}): this {
    const x = w / 2;
    const z = d / 2;
    const [a, b, c] = [
      [-x, 0],
      [x, 0],
      [0, h],
    ];
    const front = [a, b, c].map(([px, py]) => [px, py, z]);
    const back = [a, b, c].map(([px, py]) => [px, py, -z]);
    const faces = [
      front,
      [back[1], back[0], back[2]],
      [front[1], back[1], back[2]],
      [front[1], back[2], front[2]],
      [back[0], front[0], front[2]],
      [back[0], front[2], back[2]],
      [front[0], back[0], back[1]],
      [front[0], back[1], front[1]],
    ];
    const shape = new BufferGeometry();
    shape.setAttribute('position', new BufferAttribute(new Float32Array(faces.flat(2)), 3));
    return this.add(shape, color, place);
  }

  /** A flat piece cut to an outline seen from above, given as x,z corners. */
  slab(outline: [number, number][], h: number, color: string, place: Place = {}): this {
    const shape = new Shape(outline.map(([x, z]) => new Vector2(x, -z)));
    return this.add(new ExtrudeGeometry(shape, { depth: h, bevelEnabled: false }).rotateX(-Math.PI / 2), color, place);
  }

  /** A lit shape, such as a window or a lamp, that ignores shadow. */
  light(w: number, h: number, d: number, color: string, place: Place = {}): this {
    this.glowing.push(paint(new BoxGeometry(w, h, d).translate(0, h / 2, 0), color, place, 0));
    return this;
  }

  bulb(radius: number, color: string, place: Place = {}): this {
    this.glowing.push(paint(new IcosahedronGeometry(radius, 0), color, place, 0));
    return this;
  }

  geometry(): BufferGeometry {
    return mergeGeometries(this.solid);
  }

  build(): Group {
    const group = new Group();
    if (this.solid.length) {
      const mesh = new Mesh(this.geometry(), solidMaterial);
      mesh.castShadow = mesh.receiveShadow = true;
      group.add(mesh);
    }
    if (this.glowing.length) group.add(new Mesh(mergeGeometries(this.glowing), glowMaterial));
    return group;
  }

  private add(shape: BufferGeometry, color: string, place: Place): this {
    this.solid.push(paint(shape, color, place, 0.05));
    return this;
  }
}

/** Moves corners by a repeatable amount; shared corners stay together. */
function roughen(shape: BufferGeometry, amount: number): BufferGeometry {
  const position = shape.getAttribute('position');
  for (let i = 0; i < position.count; i++) {
    const [x, y, z] = [position.getX(i), position.getY(i), position.getZ(i)];
    const rand = seeded(hash(`${x.toFixed(2)},${y.toFixed(2)},${z.toFixed(2)}`.replace(/-0\.00/g, '0.00')));
    position.setXYZ(i, x + (rand() - 0.5) * amount, y + (rand() - 0.5) * amount, z + (rand() - 0.5) * amount);
  }
  return shape;
}

/** Applies position and a flat colour with a slight change from face to face. */
function paint(source: BufferGeometry, color: string, place: Place, variation: number): BufferGeometry {
  const shape = source.index ? source.toNonIndexed() : source;
  shape.deleteAttribute('uv');
  const { x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 1 } = place;
  const scale = typeof s === 'number' ? new Vector3(s, s, s) : new Vector3(...s);
  shape.applyMatrix4(new Matrix4().compose(new Vector3(x, y, z), new Quaternion().setFromEuler(new Euler(rx, ry, rz)), scale));
  shape.computeVertexNormals();

  const count = shape.getAttribute('position').count;
  const colors = new Float32Array(count * 3);
  const rand = seeded(count + Math.round((x + y * 7 + z * 13) * 100));
  const base = new Color(color);
  for (let face = 0; face < count; face += 3) {
    const shade = 1 + (rand() - 0.5) * 2 * variation;
    for (let i = face; i < face + 3; i++) {
      colors.set([base.r * shade, base.g * shade, base.b * shade], i * 3);
    }
  }
  shape.setAttribute('color', new BufferAttribute(colors, 3));
  return shape;
}
