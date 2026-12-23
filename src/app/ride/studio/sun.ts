import {
  Color,
  DirectionalLight,
  HemisphereLight,
  Mesh,
  PlaneGeometry,
  ShadowMaterial,
  type Scene,
} from 'three';
import { clamp, lerp, rad, smoothstep } from '../maths';
import { mixColours } from '../three-helpers';
import type { Frame } from '../types';
import { isSmallScreen } from './small-screen';

/* The sun, the light of the sky, and the shadows. At night the sun does the work of the moon. */

const MORNING = '#fff4e2';
const EVENING = '#ffb766';
const MOON = new Color('#a9bcff');

/** Metres from the jeepney to the sun. The rays run side by side, so only its direction matters. */
const DISTANCE = 26;

export function sunlight(scene: Scene): { update(f: Frame): void } {
  const sky = new HemisphereLight('#ffffff', '#c9c2b4', 1.6);
  const sun = new DirectionalLight(MORNING, 3.3);
  scene.add(sky, sun, sun.target);

  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(isSmallScreen() ? 1024 : 2048);
  // Without these two, every surface would throw specks of shadow on itself.
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.025;
  sun.shadow.camera.near = 1;
  sun.shadow.camera.far = 60;

  const floor = shadowFloor();
  scene.add(floor);

  return {
    update(f) {
      const { night, shot, jeepney } = f;
      const late = lateness(f);

      // Degrees above the ground: 54 in the morning, 25 in the evening. The moon is higher again.
      const height = rad(lerp(54, 25, late) + 20 * night);
      const azimuth = rad(shot.az);
      sun.target.position.set(jeepney.x, 0, jeepney.z);
      sun.position.set(
        jeepney.x + Math.cos(azimuth) * Math.cos(height) * DISTANCE,
        Math.sin(height) * DISTANCE,
        jeepney.z + Math.sin(azimuth) * Math.cos(height) * DISTANCE,
      );

      sun.intensity = lerp(3.3, 0.6, night);
      mixColours(MORNING, EVENING, late, sun.color).lerp(MOON, night);
      sky.intensity = lerp(1.6, 0.26, night);
      floor.material.opacity = lerp(0.26, 0.42, night);
      aimShadows(sun, f);
    },
  };
}

/** The canvas lets the page show through, so the ground is a floor that shows only shadows. */
function shadowFloor(): Mesh<PlaneGeometry, ShadowMaterial> {
  const floor = new Mesh(
    new PlaneGeometry(90, 90).rotateX(-Math.PI / 2),
    new ShadowMaterial({ color: '#0a0a16', opacity: 0.26 }),
  );
  floor.position.y = 0.008;
  floor.receiveShadow = true;
  floor.renderOrder = 1;
  return floor;
}

/**
 * How late in the day it is, 0 to 1: mid-morning at the first job, the last sun at the fifth, and
 * clear light again for the projects.
 */
function lateness({ d3, x2, x3 }: Pick<Frame, 'd3' | 'x2' | 'x3'>): number {
  return d3 * smoothstep(0.3, 1, x2) * (1 - 0.85 * smoothstep(0.1, 0.8, x3));
}

/**
 * Which part of the scene has shadows, as seen from the sun: `reach` metres to each side of the
 * jeepney, and nothing that is closer to the sun than `near`. So the shadow of the roof goes when
 * the roof lifts off, and does not wander over the words.
 */
export function shadowView({ x2, x3 }: Pick<Frame, 'x2' | 'x3'>): { reach: number; near: number } {
  /** 1 on the road, where the arches and the people beside it need shadows too. */
  const open = clamp(x2 * 1.4) * (1 - smoothstep(0.6, 1, x3));
  return { reach: lerp(5.2, 13, open), near: lerp(x3 > 0 ? 17 : 22.3, 1, open) };
}

/** Points the shadows at that part of the scene, but only when it has changed enough to be seen. */
function aimShadows(sun: DirectionalLight, f: Frame): void {
  const { camera } = sun.shadow;
  const { reach, near } = shadowView(f);
  const isAimed = Math.abs(camera.right - reach) <= 0.02 && Math.abs(camera.near - near) <= 0.02;
  if (isAimed) {
    return;
  }
  camera.left = camera.bottom = -reach;
  camera.right = camera.top = reach;
  camera.near = near;
  camera.updateProjectionMatrix();
}
