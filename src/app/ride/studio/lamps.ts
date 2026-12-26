import {
  AdditiveBlending,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  Sprite,
  SpriteMaterial,
  type Texture,
} from 'three';
import { lerp, smoothstep } from '../maths';
import type { Frame, Jeepney } from '../types';
import { OVERLAY, glow } from './glow';

/*
 * How brightly things on the jeepney shine by themselves, which Three.js calls `emissiveIntensity`:
 * the headlights, the indicators with the bulbs, the rear lights and the painted boards. A lamp
 * that shines at the visitor also gets a halo.
 */

/** There is a lamp of each kind on both sides: 1 is the right one, -1 the left one. */
const SIDES = [1, -1];

export function lamps({ car, materials }: Jeepney): { update(f: Frame): void } {
  const headHalos = SIDES.map(headHalo);
  const rearHalos = SIDES.map(rearHalo);
  car.add(...headHalos, ...rearHalos);

  return {
    update(f) {
      const { night, wink, beep, near, ring } = f;
      /** The headlights: in the opening, when they say hello, and with the horn. */
      const flash = Math.max(wink, beep);
      const stop = braking(f);

      materials.lamp.emissiveIntensity = lerp(1, 5, Math.max(night, flash)) + beep * 8 + near * 1.5;
      materials.amber.emissiveIntensity = lerp(0.12, 0.8, night) + beep * 4;
      materials.tail.emissiveIntensity = 0.3 + night * 1.2 + stop * 5;
      for (const sign of materials.signs) {
        sign.emissiveIntensity = lerp(0.3, 0.85, night);
      }

      for (const halo of headHalos) {
        halo.visible = flash > 0;
        halo.material.opacity = 0.9 * flash;
      }
      for (const halo of rearHalos) {
        halo.material.opacity = Math.min(1, 0.25 * night + 0.75 * stop);
        halo.scale.setScalar(1 + ring * 0.8);
      }
    },
  };
}

/**
 * How brightly the brake lights glow: when the jeepney halts in the last scene, a little when the
 * visitor is about to press "Email me", and most of all when somebody has pulled the cord.
 */
function braking({ x4, brake, ring }: Pick<Frame, 'x4' | 'brake' | 'ring'>): number {
  const halt = smoothstep(0.36, 0.42, x4) * (1 - 0.35 * smoothstep(0.7, 0.9, x4));
  return halt + brake * 0.5 + ring * 1.5;
}

/**
 * This halo always turns to the visitor. It is only there while the headlights flash, because only
 * then do they face the visitor.
 */
function headHalo(side: number): Sprite {
  const halo = new Sprite(
    new SpriteMaterial({ ...OVERLAY, map: haloPicture('#fff0c4'), opacity: 0 }),
  );
  halo.scale.setScalar(1.3);
  halo.position.set(2.9, 1.03, side * 0.64);
  halo.renderOrder = 5;
  return halo;
}

/** This one is a sheet on the back of the jeepney, so nobody sees it from the front. */
function rearHalo(side: number): Mesh<PlaneGeometry, MeshBasicMaterial> {
  const halo = new Mesh(
    new PlaneGeometry(0.74, 0.74).rotateY(-Math.PI / 2),
    new MeshBasicMaterial({
      ...OVERLAY,
      map: haloPicture('#ff2a14'),
      opacity: 0,
      blending: AdditiveBlending,
    }),
  );
  halo.position.set(-2.79, 1.14, side * 0.7);
  halo.renderOrder = 5;
  return halo;
}

/** White in the middle, then the colour, which fades away towards the edge. */
function haloPicture(colour: string): Texture {
  return glow(128, [
    [0, '#ffffff'],
    [0.12, colour],
    [0.4, `${colour}55`],
    [1, `${colour}00`],
  ]);
}
