import { between, pick } from '../random';
import { Sculpt } from '../sculpt';
import { SceneBuilder, Stage, Theme } from '../theme';
import { cottage, fence, pine, rocks, smoke } from '../flora';

const SNOW = '#f7fbff';
const SHADE = '#dfeaf5';
const GREEN = '#2c6b50';
const LIGHTS = ['#ff5b4d', '#ffd257', '#6fe08a', '#6cc4ff'];

function present(s: Sculpt, x: number, z: number, size: number, color: string, ribbon: string): void {
  s.box(size, size * 0.8, size, color, { x, z });
  s.box(size * 0.2, size * 0.83, size * 1.03, ribbon, { x, z });
  s.box(size * 1.03, size * 0.83, size * 0.2, ribbon, { x, z });
}

function candyCane(s: Sculpt, x: number, z: number, size: number): void {
  for (let i = 0; i < 6; i++) s.tube(0.12 * size, 0.12 * size, 0.3 * size, i % 2 ? '#fffaf5' : '#d8323f', { x, y: i * 0.3 * size, z });
  for (let i = 0; i < 5; i++) {
    const a = (i * Math.PI) / 4;
    s.ball(
      0.15 * size,
      i % 2 ? '#d8323f' : '#fffaf5',
      { x: x + (0.32 - Math.cos(a) * 0.32) * size, y: (1.8 + Math.sin(a) * 0.36) * size, z },
      0,
    );
  }
}

function lightString(stage: Stage, points: [number, number, number][]): void {
  points.forEach(([x, y, z], i) =>
    stage.moving(new Sculpt().bulb(0.2, LIGHTS[i % 4]), (bulb, time) => {
      bulb.position.set(x, y, z);
      bulb.scale.setScalar(0.85 + Math.sin(time * 2.4 + i * 1.7) * 0.35);
    }),
  );
}

const home: SceneBuilder = (stage) => {
  const { body } = stage;
  cottage(body, { wall: '#8a5a3a', roof: SNOW, timber: '#5b3825', window: '#ffd67a', door: '#a92a31' });
  body.box(1.3, 0.25, 1.3, SNOW, { x: 2, y: 6.72, z: -0.8 });
  body.ring(0.36, 0.11, '#2c6b50', { y: 1.75, z: 2.52 });
  body.ball(0.12, '#d8323f', { y: 1.42, z: 2.62 }, 0);
  const eaves: [number, number, number][] = [];
  for (let i = -6; i <= 6; i++) eaves.push([i * 0.56, 5.85 - Math.abs(i) * 0.42, 2.85]);
  lightString(stage, eaves);
  pine(body, -4.8, -0.6, 1.35, GREEN, SNOW);
  pine(body, 5, -1.4, 1.1, GREEN, SNOW);
  candyCane(body, -1.4, 3.9, 0.9);
  candyCane(body, 1.4, 3.9, 0.9);
  smoke(stage, 2, 7, -0.8);
};

const snowman: SceneBuilder = (stage) => {
  const { body, rand } = stage;
  body.ball(1.5, SNOW, { y: 1.2 }, 2);
  body.ball(1.08, SNOW, { y: 3 }, 2);
  body.ball(0.78, SNOW, { y: 4.4 }, 2);
  body.cone(0.14, 0.8, '#f08030', { y: 4.4, z: 0.7, rx: Math.PI / 2 }, 6);
  for (const x of [-0.26, 0.26]) body.ball(0.1, '#26282e', { x, y: 4.62, z: 0.68 }, 0);
  for (const y of [2.6, 3, 3.4]) body.ball(0.11, '#26282e', { y, z: 1.07 }, 0);
  for (let i = -2; i <= 2; i++) body.ball(0.06, '#26282e', { x: i * 0.14, y: 4.08 + Math.abs(i) * 0.05, z: 0.7 }, 0);
  body.ring(0.74, 0.17, '#c9303a', { y: 3.86, rx: Math.PI / 2 });
  body.box(0.34, 1.2, 0.14, '#c9303a', { x: 0.5, y: 2.7, z: 0.95, rz: 0.12 });
  body.tube(0.95, 0.95, 0.1, '#2b2d35', { y: 4.95 }, 12);
  body.tube(0.58, 0.62, 0.9, '#2b2d35', { y: 5 }, 12);
  body.tube(0.64, 0.64, 0.2, '#c9303a', { y: 5.08 }, 12);
  for (const side of [-1, 1]) {
    body.tube(0.05, 0.08, 1.9, '#5b3d28', { x: side * 0.85, y: 3.1, rz: -side * 1.05 }, 5);
    body.tube(0.04, 0.05, 0.5, '#5b3d28', { x: side * 2.1, y: 3.8, rz: -side * 0.3 }, 5);
  }
  for (let i = 0; i < 7; i++) body.ball(0.3, SHADE, { x: -3.2 + (i % 4) * 0.55 + (i > 3 ? 0.27 : 0), y: i > 3 ? 0.66 : 0.25, z: 2.2 }, 1);
  pine(body, 3.6, -2, 1.2, GREEN, SNOW);
  rocks(body, rand, 8, 3.6, SHADE);
};

const christmasTree: SceneBuilder = (stage) => {
  const { body, rand } = stage;
  body.tube(0.35, 0.45, 0.9, '#5b3d28', {});
  const tiers = [2.9, 2.35, 1.8, 1.2];
  tiers.forEach((radius, i) => body.cone(radius, 2.4, i % 2 ? '#2c6b50' : '#255e46', { y: 0.7 + i * 1.4, ry: i }, 10));
  const lights: [number, number, number][] = [];
  tiers.forEach((radius, tier) => {
    for (let i = 0; i < 9 - tier; i++) {
      const a = (i * Math.PI * 2) / (9 - tier) + tier * 0.4;
      const [x, y, z] = [Math.cos(a) * radius * 0.96, 0.85 + tier * 1.4, Math.sin(a) * radius * 0.96];
      if (i % 2) body.ball(0.21, pick(rand, ['#d8323f', '#e8b93c', '#d9e4ee']), { x, y, z }, 1);
      else lights.push([x, y, z]);
    }
  });
  lightString(stage, lights);
  stage.moving(new Sculpt().bulb(0.5, '#ffe07a').bulb(0.42, '#fff0b0', { rz: 0.8 }), (star, time) => {
    star.position.y = 7.6;
    star.rotation.y = time;
  });
  present(body, 2.7, 1.9, 1, '#c9303a', '#f3d06b');
  present(body, 1.6, 2.9, 0.75, '#3b7fb0', '#fffaf5');
  present(body, -2.3, 2.4, 1.1, '#e8b93c', '#c9303a');
  present(body, -3.4, 1.4, 0.7, '#4c9a62', '#fffaf5');
};

const santasHome: SceneBuilder = (stage) => {
  const { body } = stage;
  body.box(4, 2.3, 3.2, '#b0353a', { x: -0.7, z: -1.3 });
  body.roof(5, 2.3, 4.1, SNOW, { x: -0.7, y: 2.3, z: -1.3 });
  body.roof(4, 1.85, 3.22, '#b0353a', { x: -0.7, y: 2.3, z: -1.1 });
  body.box(0.9, 1.6, 0.1, '#255e46', { x: -0.7, z: 0.34 });
  for (const x of [-2, 0.6]) {
    body.box(0.95, 0.95, 0.1, '#fffaf5', { x, y: 0.85, z: 0.32 });
    body.light(0.7, 0.7, 0.06, '#ffd67a', { x, y: 0.97, z: 0.38 });
  }
  body.box(0.7, 1.8, 0.7, '#8c5a4b', { x: 0.7, y: 3, z: -1.8 });
  smoke(stage, 0.7, 5, -1.8);
  // Sleigh with a full sack
  body.box(1.8, 0.55, 1, '#c9303a', { x: 2.7, y: 0.45, z: 2 });
  body.box(0.25, 1.1, 1, '#c9303a', { x: 1.9, y: 0.6, z: 2, rz: 0.2 });
  for (const z of [1.6, 2.4]) body.box(2.3, 0.1, 0.1, '#e8b93c', { x: 2.8, y: 0.12, z });
  body.ball(0.62, '#8a6a45', { x: 2.5, y: 1.35, z: 2 }, 1, 0.2);
  present(body, 3.3, 2, 0.45, '#4c9a62', '#fffaf5');
  // Reindeer
  for (const x of [-3.6, -2.2]) {
    body.box(1, 0.55, 0.45, '#8a5d3b', { x, y: 0.75, z: 2.6 });
    for (const [dx, dz] of [
      [-0.4, -0.15],
      [0.4, -0.15],
      [-0.4, 0.15],
      [0.4, 0.15],
    ])
      body.box(0.1, 0.8, 0.1, '#6d472c', { x: x + dx, z: 2.6 + dz });
    body.box(0.22, 0.7, 0.24, '#8a5d3b', { x: x + 0.52, y: 1.1, z: 2.6, rz: -0.35 });
    body.box(0.55, 0.3, 0.3, '#8a5d3b', { x: x + 0.86, y: 1.65, z: 2.6 });
    body.ball(0.09, x < -3 ? '#26282e' : '#ff3b30', { x: x + 1.15, y: 1.8, z: 2.6 }, 0);
    for (const dz of [-0.14, 0.14])
      body
        .box(0.07, 0.7, 0.07, '#d9bf95', { x: x + 0.7, y: 1.9, z: 2.6 + dz, rz: 0.3, rx: dz * 2.5 })
        .box(0.36, 0.06, 0.06, '#d9bf95', { x: x + 0.62, y: 2.25, z: 2.6 + dz * 1.8 });
  }
  candyCane(body, -1.9, 1.2, 0.8);
  candyCane(body, 0.4, 1.2, 0.8);
};

const peaks: SceneBuilder = (stage) => {
  const { body } = stage;
  for (const [x, z, r, h] of [
    [0, -1.6, 3.6, 7],
    [-3, -0.4, 2.3, 4.2],
    [2.9, -0.6, 2.5, 4.9],
  ]) {
    body.cone(r, h, '#75879a', { x, z, ry: x }, 7);
    body.cone(r * 0.62, h * 0.61, SNOW, { x, y: h * 0.405, z, ry: x }, 7);
  }
  for (const [x, z] of [
    [-2.6, 2.6],
    [-1.2, 3],
    [3.4, 2.4],
    [2.2, 3.2],
  ])
    pine(body, x, z, 0.8, GREEN, SNOW);
  body.box(0.08, 1.4, 0.08, '#5b3d28', { x: 0.2, y: 6.6, z: -1.6 });
  stage.moving(new Sculpt().box(0.9, 0.5, 0.05, '#d8323f', { x: 0.45 }), (cloth, time) => {
    cloth.position.set(0.24, 7.45, -1.6);
    cloth.rotation.y = Math.sin(time * 3) * 0.3;
  });
};

const frozenPond: SceneBuilder = (stage) => {
  const { body, rand } = stage;
  body.tube(4.4, 4.6, 0.22, SNOW, {}, 18);
  body.tube(3.8, 3.8, 0.26, '#a9d8ee', {}, 18);
  for (let i = 0; i < 7; i++)
    body.box(between(rand, 0.8, 2), 0.02, 0.05, '#e6f6ff', {
      x: between(rand, -2.2, 2.2),
      y: 0.265,
      z: between(rand, -2, 2),
      ry: rand() * 3,
    });
  for (let i = 0; i < 3; i++) {
    const penguin = new Sculpt()
      .ball(0.5, '#2c3440', { y: 0.65, s: [0.85, 1.25, 0.8] })
      .ball(0.42, '#fffaf5', { y: 0.6, z: 0.14, s: [0.75, 1.15, 0.8] })
      .ball(0.33, '#2c3440', { y: 1.35 })
      .cone(0.09, 0.28, '#f08030', { y: 1.33, z: 0.28, rx: 1.57 }, 5)
      .box(0.6, 0.08, 0.42, '#f08030', { z: 0.1 })
      .ring(0.27, 0.09, ['#d8323f', '#4c9a62', '#e8b93c'][i], { y: 1.08, rx: 1.57 });
    stage.moving(penguin, (part, time) => {
      const a = time * 0.5 + i * 2.1;
      part.position.set(Math.cos(a) * 2.3, 0.26, Math.sin(a) * 2);
      part.rotation.set(0, -a, Math.sin(time * 3 + i) * 0.12);
    });
  }
  pine(body, -3.9, -2.9, 1.1, GREEN, SNOW);
  pine(body, 3.8, -3, 1.3, GREEN, SNOW);
  fence(body, -2.4, -4.3, 2.4, -4.3, '#6d472c');
};

const igloo: SceneBuilder = (stage) => {
  const { body, rand } = stage;
  body.ball(2.9, SNOW, { z: -0.8 }, 3);
  for (let row = 1; row < 5; row++) {
    const lift = row * 0.33;
    body.ring(2.88 * Math.cos(lift), 0.05, '#b9cee2', { y: 2.88 * Math.sin(lift), z: -0.8, rx: Math.PI / 2 }, 26);
    for (let i = 0; i < 11 - row * 2; i++) {
      const a = (i * Math.PI * 2) / (11 - row * 2) + row * 0.4;
      const r = 2.9 * Math.cos(lift - 0.16);
      body.box(0.07, 0.8, 0.07, '#b9cee2', {
        x: Math.cos(a) * r,
        y: 2.9 * Math.sin(lift - 0.33),
        z: Math.sin(a) * r - 0.8,
        ry: -a,
        rz: lift - 0.16,
      });
    }
  }
  body.tube(1.15, 1.15, 1.7, SNOW, { y: 0.35, z: 1.4, rx: Math.PI / 2 }, 10);
  body.tube(0.82, 0.82, 0.1, '#33475c', { y: 0.35, z: 3.06, rx: Math.PI / 2 }, 10);
  body.bulb(0.24, '#ffd67a', { y: 1.65, z: 3.05 });
  body.box(0.1, 2.2, 0.1, '#5b3d28', { x: 3.4, z: 1.6 });
  for (const x of [-3.7, -3.35]) body.box(0.2, 2.5, 0.08, '#c9303a', { x, z: 1.4, rx: -0.12 });
  rocks(body, rand, 9, 4, SHADE);
  stage.moving(new Sculpt().box(1.1, 0.6, 0.05, '#3b7fb0', { x: 0.55 }), (cloth, time) => {
    cloth.position.set(3.45, 1.55, 1.6);
    cloth.rotation.y = Math.sin(time * 2.6) * 0.3;
  });
};

export const winter: Theme = {
  traveller: 'skier',
  sky: '#bcd3e8',
  light: { sun: '#ffe2c4', sunPower: 2.1, above: '#cfe3fb', below: '#a9bfd8', ambient: 1.6 },
  ground: { low: '#c3d7ec', high: '#e4eef8', path: '#a3bfdc', patch: '#d5e3f1' },
  hills: 1.7,
  rim: 13,
  home,
  landmarks: [snowman, christmasTree, santasHome, peaks, frozenPond, igloo],
  scatter: () => {
    const tree = (color: string) => {
      const s = new Sculpt();
      pine(s, 0, 0, 1.25, color, SNOW);
      return s.geometry();
    };
    // Christmas lights that wind down around the tree.
    const fairyLights = new Sculpt();
    for (let i = 0; i < 11; i++) {
      const [a, down] = [i * 1.9, i / 10];
      const radius = 0.35 + down * 1.1;
      fairyLights.bulb(0.13, LIGHTS[i % 4], { x: Math.cos(a) * radius, y: 3.9 - down * 2.9, z: Math.sin(a) * radius });
    }
    const drift = new Sculpt().ball(1, SNOW, { s: [1.5, 0.3, 1] }, 1, 0.2);
    const stone = new Sculpt().ball(0.6, '#8496a8', { y: 0.2 }, 0, 0.4).ball(0.5, SNOW, { y: 0.45, s: [1, 0.5, 1] }, 0);
    return [
      { shape: tree('#2c6b50'), lights: fairyLights, count: 120, clearance: 3.4, size: [0.8, 1.7], solid: 1.5, tall: true },
      { shape: tree('#3a7a63'), count: 70, clearance: 3.4, size: [0.7, 1.4], solid: 1.5, tall: true },
      { shape: drift.geometry(), count: 120, clearance: 2.6, size: [0.6, 1.5], solid: 1.4, tall: false },
      { shape: stone.geometry(), count: 36, clearance: 2.4, size: [0.7, 1.4], solid: 0.7, tall: false },
    ];
  },
  night: {
    lantern: (s, { x, z }) => {
      s.box(0.62, 0.16, 0.62, '#4a3a34', { x, z }).light(0.42, 0.56, 0.42, '#ffc866', { x, y: 0.16, z });
      s.box(0.62, 0.08, 0.62, '#4a3a34', { x, y: 0.72, z }).cone(0.46, 0.34, SNOW, { x, y: 0.8, z, ry: Math.PI / 4 }, 4);
    },
  },
  air: { colors: ['#ffffff'], count: 420, size: 0.11, fall: 2, sway: 0.7 },
};
