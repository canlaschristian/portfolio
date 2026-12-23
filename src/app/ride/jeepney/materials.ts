import {
  MeshPhysicalMaterial,
  MeshPhysicalMaterialParameters,
  MeshStandardMaterial,
  MeshStandardMaterialParameters,
  Texture,
  Vector2,
} from 'three';
import { ENAMEL } from '../palette';
import { lit } from '../studio/shaders';
import type { Quilt } from './quilt';
import { ribbonMaterial } from './ribbons';

/*
 * What the jeepney is made of. These are the words that three.js uses for a surface:
 *
 * - `metalness`: 1 is bare metal, 0 is anything else;
 * - `roughness`: 0 is polished like a mirror, 1 is as dull as chalk;
 * - `envMapIntensity`: how strongly it reflects the studio around it;
 * - `clearcoat`: a layer of varnish on top;
 * - `emissive`: light of its own, which stays when it gets dark.
 */

export type Materials = ReturnType<typeof jeepneyMaterials>;

/** `env`: the studio, which everything reflects. `quilt`: the diamonds in the pressed steel. */
export function jeepneyMaterials(env: Texture, quilt: Quilt) {
  // `bend`: how far a sheet is from flat. Pressed sheet never quite is, and that is what makes it
  // look like steel.
  const plain = (options: MeshStandardMaterialParameters, bend?: number) =>
    lit(new MeshStandardMaterial({ envMap: env, ...options }), bend);
  const varnished = (options: MeshPhysicalMaterialParameters, bend?: number) =>
    lit(new MeshPhysicalMaterial({ envMap: env, ...options }), bend);
  const enamel = (color: string, bend?: number) =>
    varnished(
      { color, roughness: 0.4, clearcoat: 1, clearcoatRoughness: 0.05, envMapIntensity: 0.55 },
      bend,
    );

  const signs: MeshPhysicalMaterial[] = [];

  return {
    steel: plain({ color: '#e6e9ec', metalness: 1, roughness: 0.14 }, 0.05),
    chrome: plain({ color: '#ffffff', metalness: 1, roughness: 0.04, envMapIntensity: 1.1 }),
    quilt: plain(
      {
        color: '#e6e9ec',
        metalness: 1,
        roughness: 0.27,
        map: quilt.tone,
        normalMap: quilt.normal,
        normalScale: new Vector2(0.36, 0.36),
      },
      0.035,
    ),

    cobalt: enamel(ENAMEL.cobalt, 0.02),
    cream: enamel(ENAMEL.cream, 0.02),
    red: enamel(ENAMEL.red),
    yellow: enamel(ENAMEL.yellow),

    leather: plain({ color: '#c22a1c', roughness: 0.5, envMapIntensity: 0.5 }),
    iron: plain({ color: '#4a4e5a', metalness: 0.7, roughness: 0.42 }),
    black: plain({ color: '#121218', roughness: 0.6, envMapIntensity: 0.4 }),
    rubber: plain({ color: '#1b1b21', roughness: 0.8, envMapIntensity: 0.45 }),
    wood: plain({ color: '#a9672f', roughness: 0.6, envMapIntensity: 0.4 }),

    /** The windscreen. */
    glass: varnished({
      color: '#e6f4f7',
      roughness: 0.02,
      transparent: true,
      opacity: 0.16,
      envMapIntensity: 1.7,
      clearcoat: 1,
      depthWrite: false,
    }),
    /** The glass of the headlights. */
    lens: varnished({
      color: '#ffffff',
      roughness: 0.08,
      transparent: true,
      opacity: 0.22,
      envMapIntensity: 1.8,
      clearcoat: 1,
      depthWrite: false,
    }),

    /** The headlights, the indicators with the bulbs along the roof, and the rear lights. */
    lamp: plain({
      color: '#fffaf0',
      emissive: '#fff1c4',
      emissiveIntensity: 1,
      roughness: 0.3,
      envMapIntensity: 0.3,
    }),
    amber: plain({
      color: '#f08a00',
      emissive: '#ff7a00',
      emissiveIntensity: 0.12,
      roughness: 0.2,
    }),
    tail: plain({
      color: '#d5160e',
      emissive: '#ff1a0a',
      emissiveIntensity: 0.25,
      roughness: 0.2,
    }),

    /** The horses, and the star on the crown. */
    gold: plain({
      color: '#ffc02e',
      metalness: 0.72,
      roughness: 0.24,
      emissive: '#8a4d00',
      emissiveIntensity: 0.32,
      envMapIntensity: 1.25,
    }),
    ribbon: ribbonMaterial(env),

    /** Every board that `sign` has made. */
    signs,

    /** A varnished board with a painted picture. It glows a little, so that it is easy to read. */
    sign(picture: Texture): MeshPhysicalMaterial {
      const board = varnished({
        map: picture,
        emissiveMap: picture,
        emissive: '#ffffff',
        emissiveIntensity: 0.3,
        roughness: 0.42,
        clearcoat: 0.8,
        clearcoatRoughness: 0.1,
        envMapIntensity: 0.35,
        transparent: true,
        alphaTest: 0.02,
      });
      signs.push(board);
      return board;
    },
  };
}
