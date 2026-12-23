import { Box3, Group, Mesh, MeshStandardMaterial, Vector3 } from 'three';
import { FACING_FRONT, Kit, modellingKit } from './kit';

const steel = new MeshStandardMaterial();
const glass = new MeshStandardMaterial({ transparent: true });

/** The meshes that a kit makes of its shapes. */
function build(work: (kit: Kit) => void): Mesh[] {
  const group = new Group();
  const kit = modellingKit(group);
  work(kit);
  kit.finish();
  return group.children.filter((child) => child instanceof Mesh);
}

describe('modellingKit', () => {
  it('joins everything of one material into a single mesh', () => {
    const meshes = build((kit) => {
      kit.box(steel, [1, 1, 1], [0, 0, 0]);
      kit.ball(glass, 1, [0, 0, 0]);
      kit.cylinder(steel, 1, 1, [0, 0, 0]);
    });

    expect(meshes.map((mesh) => mesh.material)).toEqual([steel, glass]);
  });

  it('turns a shape on the spot before it puts it in its place', () => {
    const [mesh] = build((kit) => kit.box(steel, [2, 1, 0.5], [1, 2, 3], { turn: FACING_FRONT }));
    const box = new Box3().setFromObject(mesh);

    // What was its length now runs across the jeepney.
    expect(box.getSize(new Vector3()).distanceTo(new Vector3(0.5, 1, 2))).toBeCloseTo(0);
    expect(box.getCenter(new Vector3()).distanceTo(new Vector3(1, 2, 3))).toBeCloseTo(0);
  });

  it('draws glass after the steel behind it, and lets it throw no shadow', () => {
    const [window, post] = build((kit) => {
      kit.box(glass, [1, 1, 1], [0, 0, 0]);
      kit.box(steel, [1, 1, 1], [0, 0, 0]);
    });

    expect(window.renderOrder).toBeGreaterThan(post.renderOrder);
    expect(window.castShadow).toBe(false);
    expect(post.castShadow).toBe(true);
  });
});
