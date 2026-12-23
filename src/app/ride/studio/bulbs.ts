import { AdditiveBlending, BufferAttribute, BufferGeometry, Points, PointsMaterial } from 'three';
import { rad, smoothstep } from '../maths';
import { vec } from '../three-helpers';
import type { Frame, Jeepney } from '../types';
import { OVERLAY, glow } from './glow';

/**
 * The glow of the bulbs along the edge of the roof. The bulbs themselves are part of the jeepney.
 * They are points, one for each bulb, so that they can all be drawn in one go.
 */
export function bulbs(jeepney: Jeepney): { update(f: Frame): void } {
  const places = jeepney.bulbs.map(([x, y, z]) =>
    // Three centimetres off the bulb: outwards on the sides of the roof, and backwards at the rear.
    Math.abs(z) > 0.95 ? vec(x, y, z + Math.sign(z) * 0.03) : vec(x - 0.03, y, z),
  );
  // Four numbers each: white, which is 1 1 1, and how bright it is.
  const colours = new BufferAttribute(new Float32Array(places.length * 4).fill(1), 4);

  const glows = new Points(
    new BufferGeometry().setFromPoints(places).setAttribute('color', colours),
    new PointsMaterial({
      ...OVERLAY,
      map: glow(64, [
        [0, '#ffffff'],
        [0.13, '#fff3cf'],
        [0.2, '#ffc56099'],
        [0.5, '#ff9a2a2e'],
        [1, '#ff8a0000'],
      ]),
      // 20 centimetres wide, as seen through the lens of the last scene, which has 21 degrees.
      size: 0.2 / Math.tan(rad(10.5)),
      vertexColors: true,
      blending: AdditiveBlending,
    }),
  );
  glows.renderOrder = 6;
  glows.frustumCulled = false; // When they are on, they are always in the picture.
  jeepney.roof.add(glows);

  return {
    update({ night, x4 }) {
      glows.visible = night > 0;
      if (night > 0) {
        jeepney.bulbs.forEach(([x], i) => colours.setW(i, brightness(x, x4)));
        colours.needsUpdate = true;
      }
    },
  };
}

/**
 * How bright a bulb is that hangs `x` metres in front of the middle, 0 to 1. They come on one after
 * another, from the front to the back, as the ride rolls into the evening.
 */
export function brightness(x: number, x4: number): number {
  const evening = smoothstep(0.3, 0.95, x4) * 1.06;
  /** When it comes on: 0 for the bulb in front, 0.94 for the last one at the back. */
  const turn = ((1.44 - x) / 4.21) * 0.94;
  return smoothstep(0, 0.06, evening - turn);
}
