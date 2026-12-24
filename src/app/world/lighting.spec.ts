import { BufferAttribute, BufferGeometry, Color, Vector3 } from 'three';
import { SEASONS } from '../season/season';
import { Lamp, bakeLamps } from './lamps';
import { moodFor } from './lighting';
import { seeded } from './random';
import { Sculpt } from './sculpt';
import { THEMES } from './seasons';

describe('lighting', () => {
  it('leaves full daylight exactly as the season paints it', () => {
    for (const season of SEASONS) {
      const theme = THEMES[season];
      const mood = moodFor(theme, { day: 1, glow: 0, lamps: 0 });
      expect(mood.sky.getHex()).toBe(new Color(theme.sky).getHex());
      expect(mood.sun.getHex()).toBe(new Color(theme.light.sun).getHex());
      expect(mood.above.getHex()).toBe(new Color(theme.light.above).getHex());
      expect(mood.below.getHex()).toBe(new Color(theme.light.below).getHex());
      expect([mood.sunPower, mood.ambient]).toEqual([theme.light.sunPower, theme.light.ambient]);
      expect(mood.shade.getHex()).toBe(new Color('#ffffff').getHex());
    }
  });

  it('is darker at night in every season', () => {
    const bright = ({ sky }: { sky: Color }) => sky.r + sky.g + sky.b;
    for (const season of SEASONS) {
      const [day, night] = [1, 0].map((light) => moodFor(THEMES[season], { day: light, glow: 0, lamps: 1 - light }));
      expect(bright(night)).toBeLessThan(bright(day) / 4);
      expect(night.sunPower).toBeLessThan(day.sunPower / 2);
    }
  });

  it('keeps no lamp on the turning beam of the lighthouse', () => {
    const moving: Sculpt[] = [];
    const body = new Sculpt();
    THEMES.summer.landmarks[1]({ body, rand: seeded(1), moving: (part) => moving.push(part) });
    expect(body.lamps).toHaveLength(1);
    expect(moving.flatMap((part) => part.lamps)).toEqual([]);
  });

  it('lights corners near a lamp, less with distance, and never too much', () => {
    const shape = new BufferGeometry();
    shape.setAttribute('position', new BufferAttribute(new Float32Array([0, 0, 0, 2, 0, 0, 50, 0, 0]), 3));
    shape.setAttribute('normal', new BufferAttribute(new Float32Array([0, 1, 0, 0, 1, 0, 0, 1, 0]), 3));
    const lamp: Lamp = { at: new Vector3(0, 1, 0), color: new Color(1, 1, 1), reach: 5 };
    const lightAt = () => [0, 1, 2].map((i) => shape.getAttribute('lamp').getX(i));
    bakeLamps(shape, [[lamp], []]);
    const [near, further, away] = lightAt();
    expect(near).toBeGreaterThan(further);
    expect(further).toBeGreaterThan(0);
    expect(away).toBe(0);
    bakeLamps(shape, [Array(50).fill(lamp)]);
    expect(Math.max(...lightAt())).toBeLessThan(1.2);
  });
});
