import { DRIVER, PASSENGERS, WAITING } from '../cast';
import { GARMENTS, SLOTS } from '../figure/look';
import { wardrobe } from './wardrobe';

describe('the wardrobe', () => {
  it('has something for every colour that somebody is given', () => {
    const shapes = wardrobe();
    /** The slots that each garment has points for. */
    const slots = new Map(
      GARMENTS.map((garment) => {
        const rig = shapes[garment].getAttribute('aRig');
        return [garment, Array.from({ length: rig.count }, (_, i) => SLOTS[rig.getW(i)])];
      }),
    );

    for (const { wears, colours } of [...PASSENGERS, DRIVER, ...WAITING]) {
      const shown = new Set<string>(wears.flatMap((garment) => slots.get(garment) ?? []));
      expect(Object.keys(colours).filter((slot) => !shown.has(slot))).toEqual([]);
    }
  });
});
