import { SURFACES } from './pieces';
import { layOut } from './sheet';

describe('the sheet', () => {
  const sheet = layOut(SURFACES);
  const places = SURFACES.map((surface) => {
    const [left, bottom] = sheet.at(surface, 0, 0);
    const [right, top] = sheet.at(surface, 1, 1);
    return { left, right, bottom, top };
  });

  it('has room for every surface', () => {
    const outside = places.filter(
      ({ left, right, bottom, top }) => left < 0 || right > 1 || bottom < 0 || top > 1,
    );

    expect(outside).toEqual([]);
  });

  it('never lays one surface over another', () => {
    const overlaps = places.filter((a, i) =>
      places
        .slice(i + 1)
        .some((b) => a.left < b.right && b.left < a.right && a.bottom < b.top && b.bottom < a.top),
    );

    expect(overlaps).toEqual([]);
  });

  it('complains about a surface that nobody has put on it', () => {
    const forgotten = { width: 1, height: 1, paint: () => undefined };

    expect(() => sheet.at(forgotten, 0, 0)).toThrow('not on the sheet');
  });
});
