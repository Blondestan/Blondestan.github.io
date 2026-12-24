import { Color, MathUtils } from 'three';
import type { Daylight } from '../season/daylight';
import type { Theme } from './theme';

/** Moonlight: blue and soft, but bright enough to find the way. */
const NIGHT = { sky: '#16224a', sun: '#a8c0ff', sunPower: 0.75, above: '#6f8de0', below: '#2c3a70', ambient: 1.05, shade: '#8595c8' };
const DUSK = { sky: '#f2a27a', sun: '#ff9250', above: '#e0a2b4', shade: '#ffd9c0' };

export interface Mood {
  sky: Color;
  sun: Color;
  sunPower: number;
  above: Color;
  below: Color;
  ambient: number;
  /** Darkens things that are drawn without light, such as snowflakes and foam. */
  shade: Color;
}

/** Colours of sun and sky for the light of a moment. In full daylight they are exactly those of the season. */
export function moodFor({ sky, light }: Pick<Theme, 'sky' | 'light'>, { day, glow }: Daylight): Mood {
  const mix = (night: string, bright: string, dusk?: string) => {
    const color = new Color(night).lerp(new Color(bright), day);
    return dusk ? color.lerp(new Color(dusk), glow * 0.55) : color;
  };
  return {
    sky: mix(NIGHT.sky, sky, DUSK.sky),
    sun: mix(NIGHT.sun, light.sun, DUSK.sun),
    sunPower: MathUtils.lerp(NIGHT.sunPower, light.sunPower, day),
    above: mix(NIGHT.above, light.above, DUSK.above),
    below: mix(NIGHT.below, light.below),
    ambient: MathUtils.lerp(NIGHT.ambient, light.ambient, day),
    shade: mix(NIGHT.shade, '#ffffff', DUSK.shade),
  };
}
