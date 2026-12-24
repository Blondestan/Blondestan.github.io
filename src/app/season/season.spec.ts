import { resolveSeason, seasonForDate } from './season';

describe('season', () => {
  it('changes on the first day of March, June, September and December', () => {
    const at = (month: number, day: number) => seasonForDate(new Date(2026, month - 1, day));
    expect([at(2, 28), at(3, 1), at(5, 31), at(6, 1)]).toEqual(['winter', 'spring', 'spring', 'summer']);
    expect([at(8, 31), at(9, 1), at(11, 30), at(12, 1), at(1, 1)]).toEqual([
      'summer', 'autumn', 'autumn', 'winter', 'winter',
    ]);
  });

  it('accepts only known season names from the address', () => {
    const july = new Date(2026, 6, 1);
    expect(resolveSeason('winter', july)).toBe('winter');
    for (const bad of [null, '', 'WINTER', '<script>', '__proto__', 'constructor']) {
      expect(resolveSeason(bad, july)).toBe('summer');
    }
  });
});
