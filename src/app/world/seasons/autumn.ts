import { between, pick } from '../random';
import { Sculpt } from '../sculpt';
import { SceneBuilder, Theme } from '../theme';
import { cottage, fence, rocks, roundTree, smoke } from '../flora';

const FIRE = ['#d2601f', '#e08a28', '#b8401c'];
const GOLD = ['#e3ab33', '#d58f24', '#efc451'];
const WINE = ['#8f2d33', '#a84032', '#74243a'];

function pumpkin(s: Sculpt, x: number, z: number, size: number, y = 0): void {
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3;
    s.ball(0.42 * size, i % 2 ? '#e2761b' : '#d2661a', {
      x: x + Math.cos(a) * 0.26 * size,
      y: y + 0.36 * size,
      z: z + Math.sin(a) * 0.26 * size,
      s: [1, 0.88, 1],
    });
  }
  s.tube(0.05 * size, 0.09 * size, 0.3 * size, '#5e7234', { x, y: y + 0.66 * size, z, rz: 0.25 }, 5);
}

/** The carved face of a pumpkin, lit from inside. */
function face(s: Sculpt, x: number, z: number, size: number): void {
  for (const side of [-1, 1])
    s.light(0.17 * size, 0.17 * size, 0.08, '#ffb62e', { x: x + side * 0.2 * size, y: 0.42 * size, z: z + 0.66 * size, rz: Math.PI / 4 });
  s.light(0.5 * size, 0.1 * size, 0.08, '#ffb62e', { x, y: 0.2 * size, z: z + 0.66 * size });
}

function hayBale(s: Sculpt, x: number, y: number, z: number, ry = 0): void {
  s.box(1.5, 0.9, 0.9, '#dcb352', { x, y, z, ry });
  for (const d of [-0.4, 0.4]) s.box(0.07, 0.93, 0.93, '#8f6a2c', { x: x + d * Math.cos(ry), y, z: z - d * Math.sin(ry), ry });
}

const home: SceneBuilder = (stage) => {
  const { body } = stage;
  cottage(body, { wall: '#ecd9b4', roof: '#7d4128', timber: '#54371f', window: '#ffcf6b', door: '#8f2d33' });
  roundTree(body, -4.9, -1.2, 1.35, FIRE);
  pumpkin(body, -1.5, 3.7, 1);
  pumpkin(body, 1.6, 3.8, 1.25);
  pumpkin(body, 2.7, 3.6, 0.8);
  hayBale(body, 4.7, 0, 2, 0.4);
  hayBale(body, 4.6, 0, 0.7, 0.2);
  hayBale(body, 4.65, 0.9, 1.35, 0.3);
  smoke(stage, 2, 6.9, -0.8);
};

const pumpkinPatch: SceneBuilder = ({ body, rand }) => {
  for (let row = 0; row < 4; row++) {
    body.box(8.4, 0.14, 1, '#6a4528', { z: -2.9 + row * 1.9 });
    for (let col = 0; col < 5; col++) {
      const x = -3.4 + col * 1.7 + between(rand, -0.3, 0.3);
      pumpkin(body, x, -2.9 + row * 1.9, between(rand, 0.7, 1.35), 0.1);
      body.ball(0.3, '#6c8037', { x: x + 0.7, y: 0.2, z: -2.7 + row * 1.9, s: [1.5, 0.4, 1] }, 0);
    }
  }
  fence(body, -4.8, -4.1, 4.8, -4.1, '#7a5836');
  fence(body, -4.8, -4.1, -4.8, 3.6, '#7a5836');
};

const vineyard: SceneBuilder = ({ body, rand }) => {
  for (let row = 0; row < 4; row++) {
    const z = -3.6 + row * 2.1;
    body.box(8.6, 0.12, 0.9, '#6a4528', { z });
    for (let col = 0; col < 5; col++) body.box(0.16, 2.1, 0.16, '#5b3d28', { x: -4 + col * 2, z });
    for (const y of [1, 1.95]) body.box(8.2, 0.05, 0.05, '#d9cfb8', { y, z });
    for (let i = 0; i < 16; i++) {
      const x = -3.85 + i * 0.51;
      const leaf = pick(rand, ['#8c9a35', '#a9a53a', '#6f8433', '#c08a2e']);
      body.box(0.62, 0.5, 0.42, leaf, { x, y: between(rand, 1.25, 1.55), z, rz: between(rand, -0.4, 0.4), ry: between(rand, -0.5, 0.5) });
      if (i % 2) continue;
      for (const [dx, dy, size] of [
        [-0.13, 1.12, 0.17],
        [0.13, 1.12, 0.17],
        [0, 0.92, 0.16],
        [0, 0.73, 0.11],
      ]) {
        body.ball(size, i % 4 ? '#5a1f57' : '#7a2f78', { x: x + dx, y: dy, z: z + 0.32 }, 0);
      }
    }
  }
  body.tube(0.55, 0.55, 1.3, '#8a5a2e', { x: 4.4, y: 0.55, z: 3.6, rz: Math.PI / 2 }, 10);
  for (const x of [3.3, 3.95]) body.tube(0.58, 0.58, 0.1, '#3f3a36', { x, y: 0.55, z: 3.6, rz: Math.PI / 2 }, 10);
};

const barn: SceneBuilder = ({ body }) => {
  body.box(5, 3, 4.4, '#a5382a', { z: -1.4 });
  body.roof(5.8, 2.4, 5, '#5a4236', { y: 3, z: -1.4 });
  body.roof(5, 2.05, 4.42, '#a5382a', { y: 3, z: -1.24 });
  body.box(2.2, 2.4, 0.14, '#7d2a20', { z: 0.84 });
  for (const rz of [0.74, -0.74]) body.box(0.14, 2.9, 0.1, '#f1e2c4', { x: rz * 1.3, z: 0.94, y: 0.12, rz });
  for (const x of [-1.15, 1.15]) body.box(0.16, 2.4, 0.2, '#f1e2c4', { x, z: 0.9 });
  body.box(2.45, 0.16, 0.2, '#f1e2c4', { y: 2.4, z: 0.9 });
  body.light(0.8, 0.7, 0.06, '#ffcf6b', { y: 3.5, z: 1.02 });
  hayBale(body, -3.4, 0, 1.6, 0.3);
  hayBale(body, -2.7, 0, 2.8, -0.2);
  hayBale(body, -3, 0.9, 2.1, 0.1);
  pumpkin(body, 2.6, 1.9, 1.2);
  pumpkin(body, 3.6, 1.4, 0.9);
};

const scarecrow: SceneBuilder = (stage) => {
  const { body, rand } = stage;
  for (let i = 0; i < 44; i++) {
    const x = -4.2 + (i % 11) * 0.84;
    const z = [-3.8, -2.9, -2, 2.9][Math.floor(i / 11)];
    const h = z > 0 ? between(rand, 0.8, 1.2) : between(rand, 1.9, 2.7);
    body.tube(0.06, 0.09, h, '#b79a45', { x, z }, 4);
    body.box(0.9, 0.05, 0.16, '#c9ad55', { x, y: h * 0.55, z, rz: 0.5, ry: i });
    body.tube(0.1, 0.13, 0.42, '#eebf3d', { x: x + 0.1, y: h * 0.72, z }, 5);
  }
  const figure = new Sculpt()
    .box(0.16, 3.1, 0.16, '#6b4a2e')
    .box(2.9, 0.15, 0.15, '#6b4a2e', { y: 2 })
    .tube(0.42, 0.62, 1.3, '#8f3b2e', { y: 1.1 })
    .box(2.2, 0.42, 0.42, '#a64c38', { y: 1.86 })
    .ball(0.46, '#e2c184', { y: 2.75 })
    .box(0.1, 0.1, 0.06, '#33261a', { x: -0.16, y: 2.78, z: 0.42 })
    .box(0.1, 0.1, 0.06, '#33261a', { x: 0.16, y: 2.78, z: 0.42 })
    .tube(0.85, 0.85, 0.08, '#7a5a2a', { y: 3.05 }, 10)
    .cone(0.5, 0.75, '#8c6a33', { y: 3.1 }, 8);
  stage.moving(figure, (part, time) => (part.rotation.z = Math.sin(time * 1.3) * 0.05));
  const crow = new Sculpt()
    .ball(0.22, '#2a2730', { s: [1.4, 0.9, 0.9] })
    .ball(0.14, '#2a2730', { x: 0.26, y: 0.17 })
    .cone(0.06, 0.16, '#e0a030', { x: 0.36, y: 0.17, rz: -1.57 }, 4);
  stage.moving(crow, (part, time) => {
    part.position.set(1.15, 2.35 + Math.max(0, Math.sin(time * 2)) * 0.12, 0);
    part.rotation.y = Math.sin(time * 0.7) > 0 ? 0 : 2.6;
  });
};

const mushrooms: SceneBuilder = ({ body, rand }) => {
  const caps: [number, number, number][] = [
    [0, -1.4, 2.1],
    [-2.6, 0, 1.4],
    [2.5, -0.2, 1.6],
    [-1.2, 1.8, 0.9],
    [1.4, 2, 1.05],
    [-3.6, 2.2, 0.7],
    [3.7, 1.9, 0.75],
  ];
  caps.forEach(([x, z, size]) => {
    body.tube(0.26 * size, 0.38 * size, 1.1 * size, '#f3e6cc', { x, z });
    body.cone(1.05 * size, 0.85 * size, '#bf3626', { x, y: 0.95 * size, z }, 10);
    for (let i = 0; i < 6; i++) {
      const a = i * 1.05 + size;
      body.ball(0.12 * size, '#fff6e2', { x: x + Math.cos(a) * 0.62 * size, y: 1.32 * size, z: z + Math.sin(a) * 0.62 * size }, 0);
    }
  });
  body.box(0.5, 0.85, 0.08, '#6b4a2e', { y: 0.05, z: -0.62 });
  body.light(0.28, 0.28, 0.06, '#ffcf6b', { x: 0.02, y: 1.25, z: -0.66 });
  for (let i = 0; i < 40; i++)
    body.box(0.26, 0.04, 0.2, pick(rand, [...FIRE, ...GOLD]), { x: between(rand, -4.4, 4.4), y: 0.05, z: between(rand, -3.5, 3.8), ry: i });
};

const campfire: SceneBuilder = (stage) => {
  const { body, rand } = stage;
  roundTree(body, -3, -2.4, 1.6, FIRE);
  roundTree(body, 3.2, -2.8, 1.35, GOLD);
  rocks(body, () => rand(), 14, 1.15, '#8b857c');
  for (let i = 0; i < 4; i++)
    body.tube(
      0.1,
      0.12,
      1.3,
      '#4a3020',
      { x: Math.cos(i * 1.57) * 0.4, z: Math.sin(i * 1.57) * 0.4, rz: Math.cos(i * 1.57) * 0.6, rx: -Math.sin(i * 1.57) * 0.6 },
      6,
    );
  for (const [x, z, ry] of [
    [-2.3, 1.3, 0.9],
    [2.3, 1.3, -0.9],
    [0, 2.7, 0],
  ]) {
    body.tube(0.34, 0.34, 2, '#74502f', { x: x + Math.cos(ry), y: 0.32, z: z - Math.sin(ry), rz: Math.PI / 2, ry }, 8);
  }
  body.cone(1.5, 2.1, '#d9c08c', { x: -0.1, z: -2.9 }, 4);
  body.cone(0.7, 1.3, '#5a4236', { x: -0.1, z: -2.1 }, 3);
  ['#ff8a2b', '#ffc246', '#fff0a8'].forEach((color, i) => {
    stage.moving(new Sculpt().bulb(0.5 - i * 0.13, color, { s: [1, 1.8, 1] }), (flame, time) => {
      flame.position.set(Math.sin(time * 5 + i) * 0.05, 0.75 - i * 0.12, i * 0.12);
      flame.scale.set(1, 1 + Math.sin(time * 9 + i * 2) * 0.18, 1);
    });
  });
};

export const autumn: Theme = {
  traveller: 'walker',
  sky: '#efd9b4',
  light: { sun: '#ffd08a', sunPower: 2.6, above: '#ffeccb', below: '#9a6b3a', ambient: 1.35 },
  ground: { low: '#84803c', high: '#b0a052', path: '#6f4a30', patch: '#a9813c' },
  hills: 1.1,
  rim: 6,
  home,
  landmarks: [pumpkinPatch, vineyard, barn, scarecrow, mushrooms, campfire],
  scatter: (rand) => {
    const tree = (leaves: string[]) => {
      const s = new Sculpt();
      roundTree(s, 0, 0, 1.25, leaves, '#5d412c');
      return s.geometry();
    };
    const litter = new Sculpt();
    for (let i = 0; i < 9; i++)
      litter.box(0.24, 0.03, 0.18, pick(rand, [...FIRE, ...GOLD, ...WINE]), {
        x: between(rand, -0.9, 0.9),
        y: 0.03,
        z: between(rand, -0.9, 0.9),
        ry: i,
      });
    const tuft = new Sculpt();
    for (let i = 0; i < 6; i++)
      tuft.cone(0.06, 0.65, '#c9a24a', { x: between(rand, -0.25, 0.25), z: between(rand, -0.25, 0.25), rz: between(rand, -0.45, 0.45) }, 3);
    const gourd = new Sculpt();
    pumpkin(gourd, 0, 0, 1);
    const carved = new Sculpt();
    face(carved, 0, 0, 1);
    return [
      ...[FIRE, GOLD, WINE].map((c) => ({
        shape: tree(c),
        count: 48,
        clearance: 3.4,
        size: [0.8, 1.5] as [number, number],
        solid: 0.8,
        tall: true,
      })),
      { shape: litter.geometry(), count: 330, clearance: 0, size: [0.8, 1.4], solid: 0, tall: false },
      { shape: tuft.geometry(), count: 420, clearance: 1.6, size: [0.8, 1.5], solid: 0, tall: false },
      { shape: gourd.geometry(), lights: carved, count: 26, clearance: 2.2, size: [0.6, 1.1], solid: 0.8, tall: false },
    ];
  },
  night: {
    lantern: (s, { x, z }, i) => {
      const size = i % 2 ? 1.1 : 1.4;
      pumpkin(s, x, z, size);
      face(s, x, z, size);
    },
    flies: { color: '#ffc05a', count: 45, between: [0.6, 3.2] },
  },
  air: { colors: [...FIRE, ...GOLD], count: 80, size: 0.22, fall: 1, sway: 1.6 },
};
