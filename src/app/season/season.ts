export const SEASONS = ['spring', 'summer', 'autumn', 'winter'] as const;
export type Season = (typeof SEASONS)[number];

/** Season in the northern hemisphere by whole months: spring starts in March, winter in December. */
export function seasonForDate(date: Date): Season {
  return SEASONS[Math.floor(((date.getMonth() + 10) % 12) / 3)];
}

/** The `?season=` value wins when it names a season; anything else falls back to the date. */
export function resolveSeason(requested: string | null, today: Date): Season {
  return SEASONS.find((season) => season === requested) ?? seasonForDate(today);
}

/** Words that change with the season. */
export const SEASON_COPY: Record<Season, { leave: string; move: string }> = {
  spring: { leave: 'Go outside', move: 'walk' },
  summer: { leave: 'Set sail', move: 'sail' },
  autumn: { leave: 'Go outside', move: 'walk' },
  winter: { leave: 'Go outside', move: 'ski' },
};
