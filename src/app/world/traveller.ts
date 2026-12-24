import { Group, Object3D } from 'three';
import { Sculpt } from './sculpt';
import type { Theme } from './theme';

const HAIR = '#3d2a20';
const SKIN = '#eebd99';
const HOODIE = '#34333b';

export interface Traveller {
  body: Group;
  /** Length on the ground, which then follows the slope. 0 for a traveller that stays upright. */
  length: number;
  maxSpeed: number;
  /** How quickly it turns and speeds up, per second. */
  agility: number;
  /** Heading when standing still. 0 faces the camera. */
  restHeading: number;
  /** The light it carries, for the dark. */
  lamp: Object3D;
  /** `pace` goes from 0, standing, to 1, full speed. `turn` is the change in heading per second. */
  animate(time: number, pace: number, turn: number): void;
}

interface Figure {
  root: Group;
  head: Object3D;
  arms: Object3D[];
  legs: Object3D[];
}

function joint(part: Sculpt, x: number, y: number, z = 0): Object3D {
  const group = part.build();
  group.position.set(x, y, z);
  return group;
}

/** Dave as on the GitHub picture: brown curls, dark glasses, stubble, black hoodie, Python patch. */
function dave(scarf?: string): Figure {
  const root = new Group();

  const torso = new Sculpt()
    .tube(0.36, 0.44, 0.85, HOODIE, { y: 0.72, s: [1, 1, 0.78] }, 10)
    .tube(0.15, 0.2, 0.5, '#8d8b8e', { y: 1.06, z: 0.19 }, 8)
    .ring(0.3, 0.11, '#29282f', { y: 1.52, z: -0.04, rx: 1.35 })
    .ball(0.27, '#29282f', { y: 1.42, z: -0.3, s: [1.1, 0.9, 0.6] })
    .box(0.03, 0.34, 0.03, '#d9d6d2', { x: -0.13, y: 1.12, z: 0.37 })
    .box(0.03, 0.34, 0.03, '#d9d6d2', { x: 0.13, y: 1.12, z: 0.37 })
    .box(0.12, 0.09, 0.05, '#3f78ae', { x: 0.23, y: 1.12, z: 0.3, ry: 0.4 })
    .box(0.12, 0.09, 0.05, '#f7cf46', { x: 0.25, y: 1.03, z: 0.3, ry: 0.4 });
  if (scarf) {
    torso.ring(0.27, 0.13, scarf, { y: 1.56, rx: Math.PI / 2 }).box(0.2, 0.6, 0.1, scarf, { x: -0.2, y: 0.98, z: 0.4, rz: -0.08 });
  }

  const head = new Sculpt()
    .ball(0.52, SKIN, { y: 0.42, s: [0.94, 1.02, 0.92] }, 2)
    .ball(0.47, '#b98c70', { y: 0.27, z: 0.055, s: [0.95, 0.78, 0.96] }, 2)
    .box(0.24, 0.045, 0.05, '#8d4f43', { y: 0.2, z: 0.5 })
    .ball(0.09, '#e3a985', { y: 0.36, z: 0.52 }, 1);
  for (const side of [-1, 1]) {
    head
      .ball(0.11, SKIN, { x: side * 0.5, y: 0.4 }, 1)
      .ball(0.13, '#ffffff', { x: side * 0.2, y: 0.47, z: 0.4 }, 1)
      .ball(0.075, '#5a3418', { x: side * 0.2, y: 0.47, z: 0.5 }, 1)
      .ring(0.17, 0.034, '#1d1f26', { x: side * 0.21, y: 0.47, z: 0.53 }, 8)
      .box(0.04, 0.05, 0.5, '#1d1f26', { x: side * 0.45, y: 0.47, z: 0.27 })
      .box(0.22, 0.06, 0.06, HAIR, { x: side * 0.21, y: 0.69, z: 0.47, rz: -side * 0.12 });
  }
  head.box(0.1, 0.04, 0.04, '#1d1f26', { y: 0.48, z: 0.55 });
  const curls: [number, number, number, number][] = [
    [0, 0.88, -0.05, 0.36],
    [-0.3, 0.84, 0.12, 0.25],
    [0.3, 0.84, 0.12, 0.25],
    [0, 0.93, 0.28, 0.25],
    [-0.22, 0.88, 0.36, 0.17],
    [0.22, 0.86, 0.37, 0.18],
    [-0.45, 0.66, 0, 0.21],
    [0.45, 0.66, 0, 0.21],
    [-0.38, 0.62, -0.26, 0.26],
    [0.38, 0.62, -0.26, 0.26],
    [0, 0.68, -0.38, 0.32],
    [-0.2, 0.42, -0.4, 0.24],
    [0.2, 0.42, -0.4, 0.24],
    [-0.2, 1.06, 0.06, 0.2],
    [0.18, 1.08, 0.02, 0.21],
    [0.02, 0.82, 0.45, 0.13],
  ];
  curls.forEach(([x, y, z, r], i) => head.ball(r, i % 3 ? HAIR : '#523a2c', { x, y, z, ry: i }, 1, 0.3));

  const arm = () => new Sculpt().tube(0.14, 0.13, 0.62, HOODIE, { y: -0.62 }).ball(0.13, SKIN, { y: -0.68 }, 1);
  const leg = () => new Sculpt().tube(0.17, 0.15, 0.66, '#3d5577', { y: -0.66 }).box(0.25, 0.16, 0.42, '#f0ece4', { y: -0.76, z: 0.07 });

  const figure: Figure = {
    root,
    head: joint(head, 0, 1.58),
    arms: [joint(arm(), -0.47, 1.46), joint(arm(), 0.47, 1.46)],
    legs: [joint(leg(), -0.19, 0.78), joint(leg(), 0.19, 0.78)],
  };
  root.add(torso.build(), figure.head, ...figure.arms, ...figure.legs);
  return figure;
}

function walker(): Traveller {
  const { root, head, arms, legs } = dave();
  root.scale.setScalar(1.5);
  const lamp = joint(
    new Sculpt()
      .box(0.26, 0.05, 0.26, '#3a3036', { y: -0.24 })
      .bulb(0.13, '#ffd27a', { y: -0.1 })
      .cone(0.2, 0.14, '#3a3036', { y: 0.02 }, 4),
    0,
    -0.86,
    0.08,
  );
  arms[1].add(lamp);
  return {
    body: root,
    lamp,
    length: 0,
    maxSpeed: 11,
    restHeading: 0,
    agility: 9,
    animate(time, pace) {
      const swing = Math.sin(time * 11) * 0.8 * pace;
      legs[0].rotation.x = arms[1].rotation.x = swing;
      legs[1].rotation.x = arms[0].rotation.x = -swing;
      arms[0].rotation.z = -0.12;
      arms[1].rotation.z = 0.12;
      root.position.y = Math.abs(Math.cos(time * 11)) * 0.14 * pace + Math.sin(time * 2) * 0.015;
      head.rotation.z = Math.sin(time * 5.5) * 0.05 * pace;
    },
  };
}

function skier(): Traveller {
  const { root, head, arms } = dave('#c9303a');
  const skis = new Sculpt();
  for (const x of [-0.19, 0.19]) {
    skis.box(0.24, 0.07, 2.5, '#d8323f', { x, y: 0.05, z: 0.1 }).box(0.24, 0.07, 0.4, '#e8b93c', { x, y: 0.09, z: 1.4, rx: -0.4 });
  }
  arms.forEach((arm) =>
    arm.add(
      new Sculpt()
        .tube(0.03, 0.03, 1.5, '#39434f', { y: -1.5, z: -0.12, rx: 0.12 }, 5)
        .ring(0.13, 0.03, '#e8b93c', { y: -1.36, z: -0.12, rx: 1.57 }, 8)
        .build(),
    ),
  );
  const tilt = new Group();
  // The skis stay flat on the snow while the body above them leans.
  tilt.add(root, skis.build());
  tilt.scale.setScalar(1.5);
  root.position.y = 0.1;
  // A headlamp, because both hands hold a pole.
  const lamp = joint(new Sculpt().box(0.2, 0.14, 0.06, '#2b2d35', { y: -0.07 }).bulb(0.09, '#fff1c4', { z: 0.06 }), 0, 0.76, 0.52);
  head.add(lamp);
  return {
    body: tilt,
    lamp,
    length: 3.6,
    maxSpeed: 15,
    restHeading: 0.6,
    agility: 3.4,
    animate(time, pace, turn) {
      const push = Math.sin(time * 5) * pace;
      arms[0].rotation.set(-0.35 + push * 0.5, 0, -0.35);
      arms[1].rotation.set(-0.35 + push * 0.5, 0, 0.35);
      root.rotation.x = 0.16 * pace;
      root.rotation.z = Math.max(-0.4, Math.min(0.4, -turn * 0.16)) * pace;
      head.rotation.x = -0.12 * pace;
    },
  };
}

function boat(): Traveller {
  const { root, head, arms } = dave();
  root.position.set(0, 0.5, 0.95);
  root.scale.setScalar(1.2);
  const hull = new Sculpt();
  const side: [number, number][] = [
    [0.75, -2.5],
    [1.05, -1.6],
    [1.12, -0.4],
    [1.02, 0.8],
    [0.7, 1.8],
    [0, 2.9],
  ];
  const outline = [
    ...side,
    ...side
      .slice(0, -1)
      .reverse()
      .map(([x, z]): [number, number] => [-x, z]),
  ];
  hull.slab(outline, 0.55, '#6b3f24', { y: -0.35, s: [0.8, 1, 0.9] });
  hull.slab(outline, 0.35, '#7c4a2a', { y: 0.1, s: [0.92, 1, 0.96] });
  hull.slab(outline, 0.2, '#c2382e', { y: 0.36 });
  hull.slab(outline, 0.06, '#cf9a5f', { y: 0.53, s: [0.84, 1, 0.88] });
  for (const x of [-0.5, 0, 0.5]) hull.box(0.03, 0.02, 3, '#96653a', { x, y: 0.585, z: -0.5 });
  hull.tube(0.08, 0.11, 4.6, '#6b452b', { y: 0.4, z: -0.6 });
  hull.box(2.7, 0.11, 0.11, '#6b452b', { y: 4.2, z: -0.5 });
  hull.box(2.4, 0.09, 0.09, '#6b452b', { y: 1.75, z: -0.42 });
  hull.tube(0.05, 0.06, 1.5, '#6b452b', { y: 0.6, z: 2.4, rx: 1.15 });
  const sail = new Sculpt();
  for (let i = 0; i < 5; i++) {
    const x = -0.96 + i * 0.48;
    for (let j = 0; j < 3; j++) {
      sail.box(0.48, 0.84, 0.05, i % 2 ? '#c2382e' : '#fbf2dc', {
        x,
        y: j * 0.8,
        z: Math.cos(x) * [0.28, 0.42, 0.28][j],
        rx: (1 - j) * 0.22,
      });
    }
  }
  const cloth = sail.build();
  cloth.position.set(0, 1.82, -0.55);
  const pennant = new Sculpt().box(0.05, 0.34, 0.9, '#262229', { z: -0.45 }).build();
  pennant.position.set(0, 4.75, -0.6);
  const body = new Group();
  const deck = new Group();
  deck.scale.setScalar(1.15);
  deck.add(hull.build(), cloth, pennant, root);
  const wake = new Group();
  for (const side of [-1, 1]) {
    for (let i = 0; i < 5; i++) {
      wake.add(
        new Sculpt()
          .flat(0.34 - i * 0.05, 0.05, 0.8, '#ecfbfd', { x: side * (0.9 + i * 0.38), y: 0.24, z: -1.6 - i * 1.05, ry: -side * 0.35 })
          .build(),
      );
    }
  }
  body.add(deck, wake);
  const lamp = joint(
    new Sculpt().box(0.06, 0.5, 0.06, '#3a3036').bulb(0.17, '#ffcf73', { y: -0.1 }).cone(0.2, 0.14, '#3a3036', {}, 5),
    0,
    1.35,
    2.75,
  );
  deck.add(lamp);
  return {
    body,
    lamp,
    length: 0,
    maxSpeed: 13,
    restHeading: 0.85,
    agility: 2.6,
    animate(time, pace, turn) {
      wake.scale.set(0.6 + pace * 0.4, 1, Math.max(0.01, pace));
      deck.position.y = 0.42 + Math.sin(time * 1.7) * 0.11;
      deck.rotation.set(
        Math.sin(time * 1.3) * 0.035 - 0.05 * pace,
        0,
        Math.sin(time * 1.1) * 0.04 + Math.max(-0.2, Math.min(0.2, turn * 0.12)),
      );
      cloth.scale.z = 0.7 + pace * 0.7;
      pennant.rotation.y = Math.sin(time * 5) * 0.3;
      arms[0].rotation.set(-0.7, 0, -0.25);
      arms[1].rotation.set(-0.7, 0, 0.25);
      head.rotation.y = Math.sin(time * 0.6) * 0.3;
    },
  };
}

export function createTraveller(kind: Theme['traveller']): Traveller {
  return { walker, skier, boat }[kind]();
}
