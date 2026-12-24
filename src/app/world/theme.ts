import type { BufferGeometry } from 'three';
import type { Flies } from './lamps';
import type { Rand } from './random';
import type { Sculpt } from './sculpt';

/** What a scene builder works with. Everything goes in a circle of about 5 units around 0,0. */
export interface Stage {
  body: Sculpt;
  rand: Rand;
  /** Adds a part that moves by itself. `animate` gets the part and the time in seconds. */
  moving(part: Sculpt, animate: (part: import('three').Object3D, time: number) => void): void;
}

export type SceneBuilder = (stage: Stage) => void;

export interface Scatter {
  shape: BufferGeometry;
  /** Lights on it that only show in the dark. */
  lights?: Sculpt;
  count: number;
  /** Free space needed around a path. */
  clearance: number;
  size: [number, number];
  /** Radius the traveller cannot enter, before scaling. 0 means it can be crossed. */
  solid: number;
  /** Tall things stay out of the space in front of landmarks, so they do not hide them. */
  tall: boolean;
}

export interface Theme {
  traveller: 'walker' | 'boat' | 'skier';
  sky: string;
  light: { sun: string; sunPower: number; above: string; below: string; ambient: number };
  ground: { low: string; high: string; path: string; patch: string };
  /** Height of the rolling ground. */
  hills: number;
  /** Height of the hills around the edge of the world. */
  rim: number;
  /** Set when landmarks are islands. */
  water?: { color: string; sand: string };
  home: SceneBuilder;
  landmarks: readonly SceneBuilder[];
  scatter(rand: Rand): Scatter[];
  night: {
    /** A lantern that stands around each landmark in the dark. */
    lantern(s: Sculpt, place: { x: number; z: number }, i: number): void;
    flies?: Flies;
  };
  /** Small things in the air. */
  air: { colors: string[]; count: number; size: number; fall: number; sway: number };
}
