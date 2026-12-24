import { between, pick } from '../random';
import { Sculpt } from '../sculpt';
import { SceneBuilder, Theme } from '../theme';
import { cottage, fence, flower, flowerBed, pickMany, rocks, roundTree, smoke } from '../flora';

const BLOSSOM = ['#f7b6cf', '#fbd3e1', '#f193b8'];
const LEAVES = ['#6fae3f', '#86c04d', '#5c9a38'];
const PETALS = ['#e0416f', '#f5c83b', '#f28a35', '#b565c9', '#fff4e6'];

const home: SceneBuilder = (stage) => {
  const { body, rand } = stage;
  cottage(body, { wall: '#f6ecd6', roof: '#c4573a', timber: '#7a5233', window: '#ffe7a3', door: '#3f7d6a' });
  for (const x of [-2, 2]) {
    for (let i = -2; i <= 2; i++) body.ball(0.15, pick(rand, PETALS), { x: x + i * 0.26, y: 1.45, z: 2.62 }, 0);
  }
  fence(body, -5, 5, -1.6, 5, '#fffaf0');
  fence(body, 1.6, 5, 5, 5, '#fffaf0');
  flowerBed(body, rand, { x: -4.6, z: 3.6, w: 2.6, d: 1 }, '#e0416f');
  flowerBed(body, rand, { x: 2.2, z: 3.6, w: 2.6, d: 1 }, '#f5c83b');
  roundTree(body, -4.8, -1.4, 1.25, BLOSSOM);
  smoke(stage, 2, 6.9, -0.8);
};

const tulips: SceneBuilder = ({ body, rand }) => {
  ['#e0416f', '#f5c83b', '#b565c9', '#f28a35', '#fff4e6'].forEach((color, i) => {
    body.box(8, 0.12, 0.95, '#7b5535', { z: -3.4 + i * 1.65 });
    flowerBed(body, rand, { x: -3.8, z: -3.6 + i * 1.65, w: 7.8, d: 0.6 }, color);
  });
  body.box(1.3, 0.7, 0.8, '#a8703f', { x: 4.9, z: 1.2, y: 0.4, ry: 0.4 });
  body.ring(0.38, 0.08, '#5b3d28', { x: 4.9, y: 0.38, z: 1.8, ry: 0.4 });
  pickMany(rand, PETALS, 6).forEach((c, i) => body.ball(0.2, c, { x: 4.5 + (i % 3) * 0.35, y: 1.2, z: 1 + (i % 2) * 0.35 }, 0));
};

const windmill: SceneBuilder = (stage) => {
  const { body, rand } = stage;
  body.tube(1.35, 2.1, 5, '#f4ead6', { z: -0.6 }, 8);
  body.tube(2.15, 2.3, 0.6, '#9a8f80', { z: -0.6 }, 8);
  body.cone(1.75, 1.6, '#b9472f', { y: 5, z: -0.6 }, 8);
  body.box(0.9, 1.6, 0.2, '#3f7d6a', { y: 0.5, z: 1.32, rx: -0.14 });
  body.light(0.5, 0.6, 0.1, '#ffe7a3', { y: 3.1, z: 1.02, rx: -0.14 });
  const sails = new Sculpt().ball(0.3, '#7a5233', {}, 0);
  for (let i = 0; i < 4; i++) {
    const rz = (i * Math.PI) / 2;
    sails.box(0.14, 3.3, 0.1, '#7a5233', { rz });
    sails.box(0.8, 2.4, 0.05, '#fffaf0', {
      rz,
      x: -Math.sin(rz) * 0.75 + Math.cos(rz) * 0.42,
      y: Math.cos(rz) * 0.75 + Math.sin(rz) * 0.42,
    });
  }
  stage.moving(sails, (part, time) => {
    part.position.set(0, 4.6, 1.35);
    part.rotation.z = time * 0.6;
  });
  flowerBed(body, rand, { x: -4.6, z: 1, w: 2.2, d: 2.4 }, '#f5c83b');
  flowerBed(body, rand, { x: 2.6, z: 1, w: 2.2, d: 2.4 }, '#e0416f');
};

const picnic: SceneBuilder = ({ body, rand }) => {
  roundTree(body, -1.2, -1.6, 1.9, BLOSSOM, '#70503a');
  for (let i = 0; i < 36; i++) {
    const [col, row] = [i % 6, Math.floor(i / 6)];
    body.box(0.55, 0.05, 0.55, (col + row) % 2 ? '#fffaf0' : '#d8434e', { x: 0.6 + col * 0.55, y: 0.05, z: 0.6 + row * 0.55 });
  }
  body.box(1, 0.6, 0.7, '#b07a43', { x: 1.2, y: 0.1, z: 1.4, ry: 0.4 });
  body.ring(0.42, 0.05, '#8a5a2e', { x: 1.2, y: 0.7, z: 1.4, ry: 0.4 });
  body.tube(0.13, 0.16, 0.6, '#3f7d6a', { x: 2.4, y: 0.1, z: 1.6 });
  body.ball(0.22, '#d8434e', { x: 2.6, y: 0.28, z: 2.6 }, 1);
  body.tube(0.4, 0.3, 0.12, '#fffaf0', { x: 1.6, y: 0.1, z: 2.8 });
  for (let i = 0; i < 40; i++) {
    const angle = rand() * 6.28;
    const r = between(rand, 0.6, 3.6);
    body.box(0.18, 0.03, 0.14, pick(rand, BLOSSOM), { x: -1.2 + Math.cos(angle) * r, y: 0.06, z: -1 + Math.sin(angle) * r, ry: angle });
  }
};

const duckPond: SceneBuilder = (stage) => {
  const { body, rand } = stage;
  body.tube(4.1, 4.3, 0.14, '#cdb98a', {}, 18);
  body.tube(3.7, 3.7, 0.18, '#58aecb', {}, 18);
  rocks(body, rand, 16, 4, '#a7a294');
  for (let i = 0; i < 9; i++) {
    const x = -1.6 + i * 0.4;
    body.box(0.36, 0.12, 1.5, '#a8703f', { x: x - 1.2, y: 0.35 + Math.sin((i / 8) * Math.PI) * 0.8, z: -2.3 });
  }
  for (let i = 0; i < 5; i++) body.tube(0.45, 0.45, 0.05, '#4f9a45', { x: 1 + (i % 3) * 0.8, y: 0.18, z: -1.4 + i * 0.3 }, 7);
  body.ball(0.18, '#f7b6cf', { x: 1.8, y: 0.32, z: -1.1 }, 0);
  for (let i = 0; i < 3; i++) {
    const duck = new Sculpt()
      .ball(0.42, i ? '#f5c83b' : '#fffaf0', { s: [1.3, 0.8, 0.9] })
      .ball(0.26, i ? '#f5c83b' : '#fffaf0', { x: 0.42, y: 0.42 })
      .cone(0.1, 0.25, '#f28a35', { x: 0.62, y: 0.4, rz: -Math.PI / 2 }, 4);
    stage.moving(duck, (part, time) => {
      const angle = -time * 0.35 - i * 0.55;
      part.position.set(Math.cos(angle) * 1.9 - 0.6, 0.4 + Math.sin(time * 3 + i) * 0.04, Math.sin(angle) * 1.5 + 0.9);
      part.rotation.y = -angle + Math.PI / 2;
      part.scale.setScalar(i ? 0.7 : 1);
    });
  }
  roundTree(body, 4, -2.6, 1.1, LEAVES);
};

const beehives: SceneBuilder = (stage) => {
  const { body, rand } = stage;
  const hives: [number, number, string][] = [
    [-2.6, -1.4, '#f5c83b'],
    [0, -2, '#8ec9d8'],
    [2.6, -1.4, '#f3a0b8'],
  ];
  hives.forEach(([x, z, color]) => {
    for (const dx of [-0.5, 0.5]) body.box(0.14, 0.5, 0.9, '#7a5233', { x: x + dx, z });
    body.box(1.5, 0.75, 1.3, color, { x, y: 0.5, z });
    body.box(1.4, 0.7, 1.2, '#fffaf0', { x, y: 1.25, z });
    body.box(1.7, 0.18, 1.5, '#8a8f94', { x, y: 1.95, z });
    body.box(0.6, 0.1, 0.05, '#3a2a1c', { x, y: 0.6, z: z + 0.67 });
  });
  for (let i = 0; i < 60; i++) flower(body, between(rand, -4.4, 4.4), between(rand, 0.4, 3.9), pick(rand, PETALS), between(rand, 0.4, 0.8));
  for (let i = 0; i < 7; i++) {
    const bee = new Sculpt()
      .ball(0.13, '#f0b429', { s: [1.4, 1, 1] }, 0)
      .box(0.06, 0.24, 0.24, '#33261a', { y: -0.12 })
      .box(0.1, 0.02, 0.4, '#ffffff', { y: 0.12 });
    stage.moving(bee, (part, time) => {
      const t = time * (0.7 + i * 0.08) + i * 2;
      part.position.set(Math.sin(t) * 3.4, 1.5 + Math.sin(t * 2.3) * 0.5, Math.cos(t * 0.8) * 2 + 1);
      part.rotation.y = t;
    });
  }
};

const gazebo: SceneBuilder = ({ body, rand }) => {
  body.tube(3, 3.2, 0.35, '#d9d0bf', {}, 8);
  for (let i = 0; i < 8; i++) {
    const a = ((i + 0.5) * Math.PI) / 4;
    body.tube(0.12, 0.12, 2.8, '#fffaf0', { x: Math.cos(a) * 2.6, y: 0.35, z: Math.sin(a) * 2.6 });
    body.ball(0.42, pick(rand, ['#f193b8', '#e0416f', '#6fae3f']), { x: Math.cos(a) * 2.7, y: 2.9, z: Math.sin(a) * 2.7 }, 1, 0.3);
    body.ball(0.45, pick(rand, LEAVES), { x: Math.cos(a) * 3.4, y: 0.35, z: Math.sin(a) * 3.4 }, 1, 0.3);
  }
  body.tube(2.9, 2.9, 0.2, '#fffaf0', { y: 3.1 }, 8);
  body.cone(3.3, 1.7, '#5b9a86', { y: 3.3 }, 8);
  body.ball(0.26, '#f5c83b', { y: 5.1 }, 1);
  body.box(1.9, 0.12, 0.6, '#a8703f', { y: 0.85, z: 1 });
};

export const spring: Theme = {
  traveller: 'walker',
  sky: '#cbe8ee',
  light: { sun: '#fff1d0', sunPower: 2.5, above: '#dff3ff', below: '#8fae62', ambient: 1.5 },
  ground: { low: '#74ab45', high: '#a3cf62', path: '#d6b27c', patch: '#8cbf50' },
  hills: 0.9,
  rim: 5,
  home,
  landmarks: [tulips, windmill, picnic, duckPond, beehives, gazebo],
  scatter: (rand) => {
    const tree = (leaves: string[]) => {
      const s = new Sculpt();
      roundTree(s, 0, 0, 1.2, leaves);
      return s.geometry();
    };
    const blooms = (color: string) => {
      const s = new Sculpt();
      for (let i = 0; i < 5; i++) flower(s, between(rand, -0.6, 0.6), between(rand, -0.6, 0.6), color, between(rand, 0.3, 0.55));
      return s.geometry();
    };
    const lanterns = new Sculpt()
      .bulb(0.17, '#ffdc8c', { x: 0.9, y: 1.5, z: 0.9 })
      .bulb(0.17, '#ffb0c8', { x: -0.9, y: 1.6, z: 0.8 })
      .bulb(0.17, '#ffe9b8', { x: 0.1, y: 1.4, z: 1.4 });
    const grass = new Sculpt();
    for (let i = 0; i < 5; i++)
      grass.cone(0.06, 0.5, '#5c9a38', { x: between(rand, -0.25, 0.25), z: between(rand, -0.25, 0.25), rz: between(rand, -0.4, 0.4) }, 3);
    return [
      { shape: tree(LEAVES), count: 90, clearance: 3.4, size: [0.8, 1.4], solid: 0.8, tall: true },
      { shape: tree(BLOSSOM), lights: lanterns, count: 45, clearance: 3.4, size: [0.8, 1.3], solid: 0.8, tall: true },
      ...PETALS.map((c) => ({ shape: blooms(c), count: 110, clearance: 1.6, size: [0.8, 1.3] as [number, number], solid: 0, tall: false })),
      { shape: grass.geometry(), count: 700, clearance: 1.5, size: [0.8, 1.6], solid: 0, tall: false },
    ];
  },
  night: {
    lantern: (s, { x, z }, i) => {
      s.box(0.1, 1.9, 0.1, '#7a5233', { x, z }).box(0.6, 0.08, 0.08, '#7a5233', { x: x + 0.22, y: 1.82, z });
      s.bulb(0.32, i % 2 ? '#ffb0c8' : '#ffdc8c', { x: x + 0.42, y: 1.42, z });
    },
    flies: { color: '#dcff7a', count: 70, between: [0.6, 3] },
  },
  air: { colors: BLOSSOM, count: 90, size: 0.16, fall: 0.7, sway: 1.2 },
};
