import { assignVariants, connectPaths, distanceToSegment, placeLandmarks, worldRadius } from './layout';

describe('layout', () => {
  it('keeps landmarks apart from each other and from the home', () => {
    const all = [{ x: 0, z: 0 }, ...placeLandmarks(100)];
    all.forEach((a, i) => all.slice(i + 1).forEach((b) => expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeGreaterThan(18)));
  });

  it('does not move existing landmarks when a project is added', () => {
    expect(placeLandmarks(31).slice(0, 30)).toEqual(placeLandmarks(30));
  });

  it('gives a new project a scene without changing the others', () => {
    const names = ['a', 'b', 'c', 'd'];
    expect(assignVariants([...names, 'new'], 6).slice(0, 4)).toEqual(assignVariants(names, 6));
  });

  it('uses every scene once before repeating one', () => {
    const names = Array.from({ length: 12 }, (_, i) => `project-${i}`);
    const picks = assignVariants(names, 6);
    expect(new Set(picks.slice(0, 6)).size).toBe(6);
    expect(new Set(picks.slice(6)).size).toBe(6);
  });

  it('works with no projects at all', () => {
    expect(placeLandmarks(0)).toEqual([]);
    expect(assignVariants([], 6)).toEqual([]);
    expect(worldRadius([])).toBeGreaterThan(20);
  });

  it('connects every landmark towards the home', () => {
    const points = placeLandmarks(20);
    connectPaths(points).forEach(([from, to]) => expect(Math.hypot(to.x, to.z)).toBeLessThan(Math.hypot(from.x, from.z)));
    expect(
      distanceToSegment(5, 5, [
        { x: 0, z: 0 },
        { x: 10, z: 0 },
      ]),
    ).toBe(5);
    expect(
      distanceToSegment(3, 4, [
        { x: 0, z: 0 },
        { x: 0, z: 0 },
      ]),
    ).toBe(5);
  });
});
