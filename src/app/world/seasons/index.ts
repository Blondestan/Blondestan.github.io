import type { Season } from '../../season/season';
import type { Theme } from '../theme';
import { autumn } from './autumn';
import { spring } from './spring';
import { summer } from './summer';
import { winter } from './winter';

export const THEMES: Record<Season, Theme> = { spring, summer, autumn, winter };
