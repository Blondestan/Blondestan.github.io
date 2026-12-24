import { Box3 } from 'three';
import { createTraveller } from './traveller';

describe('skier', () => {
  it('keeps the skis on the snow at full speed and in turns', () => {
    const skier = createTraveller('skier');
    for (const [pace, turn] of [
      [0, 0],
      [1, 0],
      [1, 3],
      [1, -3],
    ]) {
      for (let time = 0; time < 3; time += 0.25) {
        skier.animate(time, pace, turn);
        const skis = new Box3().setFromObject(skier.body.children[1]);
        expect(skis.min.y).toBeGreaterThanOrEqual(0);
        expect(skis.max.z - skis.min.z).toBeGreaterThan(2.5);
      }
    }
  });
});
