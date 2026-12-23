import { Matrix4, Vector3 } from 'three';
import { PASSENGERS } from '../cast';
import { BODY, Bone, JOINTS, SIDES } from './body';
import { skeletonOf } from './skeleton';
import { GRIP, relaxed } from './stance';

describe('the skeleton', () => {
  it('brings the hands and the feet to where the stance wants them', () => {
    const [look] = PASSENGERS;
    const stance = relaxed();
    stance.hips.set(5, 0.65, -3);
    stance.feet.left.at.set(5.2, 0, -2.9);
    stance.feet.right.at.set(4.9, 0.1, -3.2);
    const palms = { left: new Vector3(5.1, 1.2, -2.8), right: new Vector3(4.8, 1.2, -2.8) };
    for (const side of SIDES) {
      stance.hands[side] = {
        at: palms[side],
        fingers: new Vector3(0, 0, 1),
        palm: new Vector3(0, -1, 0),
        curl: GRIP,
        k: 1,
      };
    }

    const bones = skeletonOf(stance, look);

    /** Where the point is now that lies straight below a joint on the body. */
    const below = (bone: Bone, distance: number) => {
      const [x, y, z] = JOINTS[look.build][bone];
      return new Vector3(x, y - distance, z).applyMatrix4(bones.get(bone) ?? new Matrix4());
    };
    for (const side of SIDES) {
      const palm = below(`${side} hand`, BODY.palm);
      const sole = below(`${side} foot`, BODY.ankle);
      expect(palm.distanceTo(palms[side])).toBeCloseTo(0);
      expect(sole.distanceTo(stance.feet[side].at)).toBeCloseTo(0);
    }
  });
});
