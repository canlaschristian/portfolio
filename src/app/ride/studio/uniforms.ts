import { Color, Vector3, Vector4 } from 'three';

/** What every material shares about the scene. The shaders in `shaders.ts` read these. */
export const uniforms = {
  /** The colour of the ground, which the steel reflects. */
  uField: { value: new Color('#0b6e75') },
  /** How bright the walls of the studio are, and the tubes under its ceiling. */
  uEnv: { value: 1 },
  uTubes: { value: 1 },
  /** Where the jeepney is: x, z, and the cosine and sine of its heading. */
  uCar: { value: new Vector4(0, 0, 1, 0) },
  /** 1 on a road, 0 on the plain ground of the studio. */
  uRoad: { value: 0 },
  /** 1 while the roof is on. */
  uRoof: { value: 1 },
  /** 0 by day, 1 at night. */
  uNight: { value: 0 },
  /** The bar of light that runs along the steel, in metres along the jeepney; -99 when there is none. */
  uSweep: { value: -99 },
  /** The light of the opening, which turns the drawing into steel: measured in the same way. */
  uLight: { value: -99 },
  /** The ribbons and aerials: how far they stream back, their flutter, and how far the aerials swing. */
  uWind: { value: new Vector3() },
};
