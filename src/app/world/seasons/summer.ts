import { between, pick } from '../random';
import { Sculpt } from '../sculpt';
import { SceneBuilder, Theme } from '../theme';
import { rocks } from '../flora';

const PALM = ['#3f9a4a', '#56b04f', '#2f8541'];
const WOOD = '#8a5a34';

function palm(s: Sculpt, x: number, z: number, size: number, lean = 0.2): void {
  let [px, py] = [x, 0];
  for (let i = 0; i < 6; i++) {
    const tilt = lean * (i / 3);
    s.tube(0.15 * size, 0.2 * size, 0.78 * size, i % 2 ? '#a57a4c' : '#94693f', { x: px, y: py, z, rz: -tilt }, 6);
    px += Math.sin(tilt) * 0.7 * size;
    py += Math.cos(tilt) * 0.7 * size;
  }
  for (let i = 0; i < 7; i++) {
    const ry = (i * Math.PI * 2) / 7;
    const [cx, cz] = [Math.cos(ry), -Math.sin(ry)];
    s.box(1.3 * size, 0.07 * size, 0.5 * size, PALM[i % 3], {
      x: px + cx * 0.6 * size,
      y: py + 0.12 * size,
      z: z + cz * 0.6 * size,
      ry,
      rz: 0.1,
    });
    s.box(1.2 * size, 0.06 * size, 0.36 * size, PALM[(i + 1) % 3], {
      x: px + cx * 1.65 * size,
      y: py - 0.22 * size,
      z: z + cz * 1.65 * size,
      ry,
      rz: -0.65,
    });
  }
  for (let i = 0; i < 3; i++)
    s.ball(0.17 * size, '#6b4526', { x: px + Math.cos(i * 2) * 0.2 * size, y: py - 0.12 * size, z: z + Math.sin(i * 2) * 0.2 * size }, 0);
}

function barrel(s: Sculpt, x: number, z: number, y = 0): void {
  s.tube(0.34, 0.34, 0.85, '#9a6536', { x, y, z }, 9);
  for (const dy of [0.12, 0.62]) s.tube(0.37, 0.37, 0.1, '#4b4640', { x, y: y + dy, z }, 9);
}

function flag(stage: Parameters<SceneBuilder>[0], x: number, y: number, z: number, color: string, mark?: string): void {
  const cloth = new Sculpt().box(1.3, 0.85, 0.05, color, { x: 0.65 });
  if (mark)
    cloth
      .ball(0.2, mark, { x: 0.62, y: 0.5, s: [1, 1, 0.4] })
      .box(0.62, 0.08, 0.1, mark, { x: 0.62, y: 0.16, rz: 0.3 })
      .box(0.62, 0.08, 0.1, mark, { x: 0.62, y: 0.16, rz: -0.3 });
  stage.moving(cloth, (part, time) => {
    part.position.set(x, y, z);
    part.rotation.y = Math.sin(time * 2.2) * 0.25;
  });
}

const home: SceneBuilder = (stage) => {
  const { body } = stage;
  for (const [x, z] of [
    [-2.4, -1.7],
    [2.4, -1.7],
    [-2.4, 1.5],
    [2.4, 1.5],
  ])
    body.tube(0.16, 0.18, 1, WOOD, { x, z });
  body.box(5.8, 0.25, 4.6, '#b98350', { y: 0.95 });
  body.box(4.6, 2.2, 3, '#e8cf9c', { y: 1.2, z: -0.5 });
  body.roof(6.2, 2.1, 4.6, '#c79a4e', { y: 3.3, z: -0.4 });
  body.roof(5.2, 1.7, 4.7, '#e8cf9c', { y: 3.3, z: -0.4 });
  body.box(1.05, 1.75, 0.1, '#0f6f86', { y: 1.2, z: 1.03 });
  for (const x of [-1.5, 1.5]) {
    body.box(0.95, 0.95, 0.1, WOOD, { x, y: 1.75, z: 1.02 });
    body.light(0.7, 0.7, 0.06, '#fff0b8', { x, y: 1.87, z: 1.07 });
  }
  for (let i = 0; i < 4; i++) body.box(1.5, 0.2, 0.4, '#a87443', { y: 0.72 - i * 0.24, z: 2.5 + i * 0.38 });
  for (let i = 0; i < 9; i++) body.box(0.5, 0.14, 1.7, i % 2 ? '#a87443' : '#96653a', { x: 3.4 + i * 0.62, y: 0.02, z: 3.2 });
  for (const x of [4.6, 6.4, 8.2]) for (const z of [2.3, 4.1]) body.tube(0.14, 0.14, 2.2, WOOD, { x, y: -1.6, z });
  palm(body, -4.2, -1, 1.25, -0.2);
  palm(body, 3.8, -2.8, 1.05, 0.22);
  barrel(body, -3.4, 2.2);
  barrel(body, -4.1, 2.6);
  flag(stage, 0, 5.6, 1.6, '#262229', '#f6ecd6');
  body.tube(0.06, 0.06, 2, WOOD, { y: 4.7, z: 1.6 });
};

const treasure: SceneBuilder = ({ body, rand }) => {
  palm(body, -2.6, -1.2, 1.45, 0.22);
  palm(body, 2.9, -2, 1.1, -0.2);
  body.box(2.1, 1, 1.3, '#8a4f28', { x: 0.6, z: 1 });
  body.tube(0.66, 0.66, 2.1, '#9a5b30', { x: 1.65, y: 1.55, z: 0.35, rz: Math.PI / 2 }, 10);
  for (const x of [-0.2, 0.6, 1.4]) body.box(0.16, 1.04, 1.36, '#e0b23c', { x, z: 1 });
  for (let i = 0; i < 26; i++)
    body.tube(
      0.15,
      0.15,
      0.07,
      '#ffd34d',
      { x: between(rand, -0.6, 2), y: i < 16 ? 1.02 : 0.03, z: i < 16 ? between(rand, 0.6, 1.4) : between(rand, 1.9, 2.7), ry: i },
      7,
    );
  for (const c of ['#d8323f', '#38b0a0', '#7a55c7']) body.ball(0.17, c, { x: between(rand, 0, 1.4), y: 1.15, z: 1 }, 0);
  for (const ry of [0.78, -0.78]) body.box(0.4, 0.07, 2.3, '#c2382e', { x: -1.6, y: 0.03, z: 2.9, ry });
};

const lighthouse: SceneBuilder = (stage) => {
  const { body, rand } = stage;
  body.tube(2.2, 2.7, 0.9, '#8f8a80', {}, 9);
  for (let i = 0; i < 5; i++) body.tube(1.25 - i * 0.13, 1.38 - i * 0.13, 1.15, i % 2 ? '#f8f1e2' : '#cf3b33', { y: 0.9 + i * 1.15 }, 12);
  body.tube(1.15, 1.15, 0.2, '#3a4148', { y: 6.65 }, 12);
  for (let i = 0; i < 6; i++) body.box(0.08, 1, 0.08, '#3a4148', { x: Math.cos(i * 1.05) * 0.66, y: 6.8, z: Math.sin(i * 1.05) * 0.66 });
  body.cone(0.95, 0.9, '#cf3b33', { y: 7.8 }, 12);
  body.bulb(0.42, '#fff2a6', { y: 7.3 });
  body.box(0.8, 1.4, 0.2, '#0f6f86', { y: 0.9, z: 1.3 });
  rocks(body, rand, 15, 3.6, '#8f8a80');
  stage.moving(new Sculpt().light(3.2, 0.12, 0.12, '#fff6c4', { x: 2 }).withoutLamps(), (beam, time) => {
    beam.position.y = 7.24;
    beam.rotation.y = time * 0.9;
  });
};

const volcano: SceneBuilder = (stage) => {
  const { body, rand } = stage;
  body.tube(1.3, 4.4, 4.6, '#6d5546', { z: -0.6 }, 10);
  body.tube(1.05, 1.05, 0.12, '#ff6a2a', { y: 4.56, z: -0.6 }, 10);
  body.bulb(0.85, '#ff8c35', { y: 4.45, z: -0.6, s: [1, 0.35, 1] });
  for (const [a, len] of [
    [0.3, 3.1],
    [1.5, 3.8],
    [2.6, 2.4],
  ]) {
    const [cx, cz] = [Math.cos(a), Math.sin(a)];
    for (let i = 0; i < len * 2; i++)
      body.light(0.42, 0.12, 0.6, i % 2 ? '#ff6a2a' : '#ff9a3c', {
        x: cx * (1.4 + i * 0.34),
        y: 4.4 - i * 0.5,
        z: -0.6 + cz * (1.4 + i * 0.34),
        ry: -a,
        rz: -0.95,
      });
  }
  for (let i = 0; i < 12; i++)
    body.ball(between(rand, 0.4, 0.75), pick(rand, PALM), { x: Math.cos(i * 0.52) * 4.4, y: 0.25, z: Math.sin(i * 0.52) * 4.1 }, 1, 0.35);
  for (let i = 0; i < 4; i++) {
    stage.moving(new Sculpt().ball(0.6, '#8b8078', {}, 1, 0.3), (puff, time) => {
      const age = (time * 0.16 + i / 4) % 1;
      puff.position.set(age * 1.6, 4.9 + age * 3.6, -0.6);
      puff.scale.setScalar(Math.sin(age * Math.PI) * (0.7 + age));
    });
  }
};

const fort: SceneBuilder = (stage) => {
  const { body } = stage;
  const stone = '#c9b793';
  for (const [x, z, w, d] of [
    [0, -2.6, 5.6, 0.8],
    [-2.8, 0, 0.8, 5.2],
    [2.8, 0, 0.8, 5.2],
    [-1.9, 2.6, 2, 0.8],
    [1.9, 2.6, 2, 0.8],
  ]) {
    body.box(w, 2, d, stone, { x, z });
    const along = Math.max(w, d);
    for (let i = 0.4; i < along; i += 0.9)
      body.box(0.5, 0.45, 0.5, '#b8a47e', { x: w > d ? x - w / 2 + i : x, y: 2, z: w > d ? z : z - d / 2 + i });
  }
  for (const [x, z] of [
    [-2.8, -2.6],
    [2.8, -2.6],
    [-2.8, 2.6],
    [2.8, 2.6],
  ]) {
    body.tube(0.95, 1.15, 2.9, '#bda981', { x, z }, 9);
    body.cone(1.25, 1.1, '#b2452f', { x, y: 2.9, z }, 9);
  }
  body.box(1.9, 0.5, 0.8, stone, { y: 1.9, z: 2.6 });
  body.tube(0.9, 1.05, 3.6, stone, { z: -0.6 }, 9);
  body.tube(0.05, 0.05, 1.9, WOOD, { y: 3.6, z: -0.6 });
  flag(stage, 0, 4.6, -0.6, '#c2382e', '#ffe39a');
  for (const x of [-1.5, 1.5]) {
    body.tube(0.17, 0.24, 1.2, '#35333a', { x, y: 0.55, z: 3.3, rx: Math.PI / 2 - 0.15 }, 8);
    body.box(0.5, 0.45, 0.7, WOOD, { x, z: 3.5 });
  }
};

const shipwreck: SceneBuilder = (stage) => {
  const { body, rand } = stage;
  const lean = 0.28;
  for (let i = 0; i < 7; i++) {
    const width = [0.9, 1.7, 2.1, 2.2, 2, 1.5, 0.8][i];
    const x = -3 + i;
    if (i !== 4) body.box(1, 1.1, width, i % 2 ? '#7a5134' : '#6b452b', { x, y: 0.1 + Math.abs(i - 3) * 0.12, rx: lean });
    for (const side of [-1, 1]) body.box(0.16, 1.5, 0.16, '#5a3a24', { x, y: 0.8, z: (side * width) / 2, rx: lean });
  }
  body.box(1.8, 1.1, 1.7, '#8a5e3c', { x: -2.7, y: 1.3, rx: lean });
  body.tube(0.13, 0.17, 4.6, '#6b452b', { x: 0.3, y: 0.8, rz: -0.24, rx: lean }, 7);
  body.box(0.12, 0.12, 2.6, '#6b452b', { x: 1.1, y: 4, z: 1.2 });
  body.box(1.5, 1.6, 0.06, '#e9dcc0', { x: 1.1, y: 2.4, z: 1.25, ry: Math.PI / 2, rz: 0.1 });
  barrel(body, 2.6, 2.7);
  barrel(body, -1.2, 2.9);
  body.box(0.8, 0.7, 0.8, '#a57443', { x: 0.7, z: 3, ry: 0.5 });
  rocks(body, rand, 12, 4, '#8f8a80');
  const crab = new Sculpt().ball(0.26, '#d8443a', { s: [1.3, 0.6, 1] });
  for (const x of [-0.36, 0.36])
    crab.ball(0.13, '#e2574b', { x, z: 0.2 }, 0).box(0.06, 0.2, 0.06, '#33261a', { x: x * 0.3, y: 0.1, z: 0.14 });
  stage.moving(crab, (part, time) => part.position.set(Math.sin(time * 0.6) * 2.2, 0.2, 3.9));
};

const tiki: SceneBuilder = ({ body, rand }) => {
  for (const [x, z] of [
    [-1.7, -1.9],
    [1.7, -1.9],
    [-1.7, 1.1],
    [1.7, 1.1],
  ])
    body.tube(0.13, 0.15, 2.4, WOOD, { x, z });
  body.box(3.8, 1.05, 0.7, '#a87443', { z: 1.1 });
  body.box(4.1, 0.14, 1, '#c79257', { y: 1.05, z: 1.15 });
  body.cone(3.6, 1.9, '#cfa355', { y: 2.3, z: -0.4, ry: 0.78 }, 4);
  body.cone(2.3, 1.4, '#dcb566', { y: 3.2, z: -0.4, ry: 0.78 }, 4);
  for (const x of [-1, 0, 1]) {
    body.tube(0.13, 0.09, 0.32, pick(rand, ['#f28a35', '#38b0a0', '#e0416f']), { x, y: 1.19, z: 1.2 });
    body.tube(0.2, 0.2, 0.42, '#8a5a34', { x, z: 2.3 });
  }
  body.tube(0.42, 0.5, 2.2, '#7a4f2d', { x: -3.4, z: 1.4 }, 8);
  body.box(0.7, 0.22, 0.2, '#ffd34d', { x: -3.4, y: 1.5, z: 1.82 });
  body.box(0.6, 0.26, 0.2, '#f6ecd6', { x: -3.4, y: 0.8, z: 1.82 });
  body.tube(0.05, 0.05, 2.3, '#f6ecd6', { x: 3.4, z: 2.2, rz: 0.12 });
  for (let i = 0; i < 8; i++)
    body.cone(
      0.62,
      0.6,
      i % 2 ? '#f6ecd6' : '#e0416f',
      { x: 3.12 + Math.cos(i * 0.785) * 0.55, y: 2.05, z: 2.2 + Math.sin(i * 0.785) * 0.55 },
      4,
    );
  body.box(0.8, 0.1, 2, '#38b0a0', { x: 3.2, y: 0.05, z: 3.2, ry: 0.3 });
  palm(body, 3.4, -2, 1.3, 0.2);
};

export const summer: Theme = {
  traveller: 'boat',
  sky: '#a9e0ea',
  light: { sun: '#fff3cf', sunPower: 2.9, above: '#e2f7ff', below: '#c9b17a', ambient: 1.5 },
  ground: { low: '#e9cd8d', high: '#7db54f', path: '#e9cd8d', patch: '#94c258' },
  hills: 1.5,
  rim: 0,
  water: { color: '#17a3b8', sand: '#f3dca2' },
  home,
  landmarks: [treasure, lighthouse, volcano, fort, shipwreck, tiki],
  scatter: (rand) => {
    const reef = new Sculpt();
    for (let i = 0; i < 4; i++)
      reef.ball(
        between(rand, 0.5, 1.1),
        '#7d8078',
        { x: between(rand, -1, 1), y: between(rand, -0.2, 0.4), z: between(rand, -1, 1) },
        0,
        0.5,
      );
    const islet = new Sculpt().ball(2.1, '#f0d79a', { y: -0.35, s: [1, 0.35, 1] }, 1, 0.15);
    palm(islet, 0, 0, 0.95);
    const buoy = new Sculpt()
      .tube(0.25, 0.45, 0.8, '#d8443a')
      .tube(0.27, 0.3, 0.25, '#fffaf0', { y: 0.5 })
      .ball(0.16, '#ffd34d', { y: 0.95 }, 0);
    return [
      { shape: reef.geometry(), count: 34, clearance: 5, size: [0.6, 1.4], solid: 1.7, tall: false },
      {
        shape: islet.geometry(),
        lights: new Sculpt().bulb(0.24, '#ffcf73', { x: 0.7, y: 0.75, z: 0.8 }),
        count: 22,
        clearance: 6,
        size: [0.8, 1.3],
        solid: 2.4,
        tall: true,
      },
      {
        shape: buoy.geometry(),
        lights: new Sculpt().bulb(0.2, '#ff6a50', { y: 0.98 }),
        count: 14,
        clearance: 3,
        size: [0.8, 1.1],
        solid: 0.7,
        tall: false,
      },
    ];
  },
  night: {
    lantern: (s, { x, z }) => {
      s.tube(0.08, 0.06, 1.2, WOOD, { x, z }, 6).tube(0.2, 0.12, 0.3, '#4b4640', { x, y: 1.1, z }, 7);
      s.bulb(0.32, '#ffa648', { x, y: 1.6, z, s: [1, 1.5, 1] });
    },
    // Plankton that shines in the waves.
    flies: { color: '#6ff0ff', count: 80, between: [0.15, 0.35] },
  },
  air: { colors: ['#ffffff'], count: 0, size: 0, fall: 0, sway: 0 },
};
