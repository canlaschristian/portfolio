import { REAR_ARCH } from './cabin';
import { STRIPES, WHEEL_RING, below } from './side-panel';

describe('the stripes on the side panel', () => {
  it('run over the rear wheel without touching the red ring round it', () => {
    const lowest = below(Math.max(...STRIPES.map(({ to }) => to)));
    const reach = WHEEL_RING.radius + WHEEL_RING.width / 2;

    for (let across = -reach; across <= reach; across += 0.01) {
      const ring = REAR_ARCH.y + Math.sqrt(reach ** 2 - across ** 2);
      expect(lowest(REAR_ARCH.x + across)).toBeGreaterThan(ring);
    }
  });
});
