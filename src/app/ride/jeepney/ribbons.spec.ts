import { Group, Mesh, MeshBasicMaterial, Vector3 } from 'three';
import { AERIALS, NO_RIBBON, addBodyRibbons } from './ribbons';

/** A corner of a ribbon, with the numbers that move it in the wind. */
interface Corner {
  readonly at: Vector3;
  /** The number that its ribbon has for itself. */
  readonly ribbon: number;
  /** How far down the ribbon it is, 0 to 1. */
  readonly down: number;
  /** How far it swings with an aerial, 0 to 1. */
  readonly whip: number;
}

function cornersOfRibbons(): Corner[] {
  const body = new Group();
  addBodyRibbons(body, new MeshBasicMaterial());
  const [mesh] = body.children.filter((child) => child instanceof Mesh);
  const { position, uv, aWhip } = mesh.geometry.attributes;
  return Array.from({ length: position.count }, (_, i) => ({
    at: new Vector3(position.getX(i), position.getY(i), position.getZ(i)),
    ribbon: uv.getX(i),
    down: uv.getY(i),
    whip: aWhip.getX(i),
  })).filter(({ ribbon }) => ribbon !== NO_RIBBON);
}

describe('the ribbons', () => {
  const corners = cornersOfRibbons();

  it('are held at the knot, and fly furthest at the tip', () => {
    for (const own of new Set(corners.map(({ ribbon }) => ribbon))) {
      const ribbon = corners.filter((corner) => corner.ribbon === own);
      const fromTheTop = ribbon.sort((a, b) => b.at.y - a.at.y);
      expect(fromTheTop.at(0)?.down).toBe(0);
      expect(fromTheTop.at(-1)?.down).toBe(1);
    }
  });

  it('at the tip of an aerial swing as far as the tip does', () => {
    for (const [, , tip] of AERIALS) {
      const tied = corners.filter(({ at }) => at.distanceTo(new Vector3(...tip)) < 0.03);
      expect(tied.length).toBeGreaterThan(0);
      expect(tied.every(({ whip }) => whip === 1)).toBe(true);
    }
  });
});
