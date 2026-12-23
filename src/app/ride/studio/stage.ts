import {
  CustomToneMapping,
  Mesh,
  MeshStandardMaterial,
  PCFSoftShadowMap,
  PerspectiveCamera,
  Scene,
  WebGLRenderer,
  type BufferGeometry,
  type Texture,
} from 'three';
import { nextTask } from '../three-helpers';
import type { Stage } from '../types';
import { studioReflections } from './reflections';
import { lit } from './shaders';

/**
 * What draws the scene on the canvas. `null` when this browser has no 3D: the plain page stays.
 *
 * `webgl.ts` opens the canvas before Three.js is even fetched, and a canvas is opened only once. So
 * whoever changes an option here has to change it there as well.
 */
export function createRenderer(canvas: HTMLCanvasElement): WebGLRenderer | null {
  try {
    return new WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
  } catch {
    return null;
  }
}

/** The empty scene, its camera, and what all parts of the ride use to make things for it. */
export async function makeStage(gl: WebGLRenderer): Promise<Stage> {
  gl.shadowMap.enabled = true;
  gl.shadowMap.type = PCFSoftShadowMap;
  gl.toneMapping = CustomToneMapping; // see tone-mapping.glsl.ts
  gl.toneMappingExposure = 1;
  await nextTask();

  const scene = new Scene();
  // A lens for the time being: every shot has its own. It sees from half a metre to 120 metres.
  const camera = new PerspectiveCamera(20, 1, 0.5, 120);
  const env = studioReflections(gl);
  await nextTask();

  const matte: Stage['matte'] = (color, options) =>
    lit(
      new MeshStandardMaterial({
        color,
        roughness: 0.5,
        envMap: env,
        envMapIntensity: 0.55,
        ...options,
      }),
    );

  const solid: Stage['solid'] = (geometry, material, x = 0, y = 0, z = 0) => {
    const mesh = new Mesh(geometry, material);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
  };

  return { gl, scene, camera, env, matte, solid };
}

/**
 * Does everything slow before anything on the page changes: the graphics driver builds the shaders,
 * several at a time, and meanwhile the pictures go to the graphics card one by one.
 *
 * Says whether every shader works in this browser. If one does not, the plain page stays.
 */
export async function prepare({ gl, scene, camera }: Stage): Promise<boolean> {
  // Asking for errors after every single shader would make the page wait for each of them.
  gl.debug.checkShaderErrors = false;
  await nextTask();

  const built = gl.compileAsync(scene, camera);
  for (const picture of picturesIn(scene)) {
    gl.initTexture(picture);
    await nextTask();
  }
  await built;

  const context = gl.getContext();
  return (gl.info.programs ?? []).every(({ program }) =>
    context.getProgramParameter(program, context.LINK_STATUS),
  );
}

/** Every picture that lies on something in the scene. */
function picturesIn(scene: Scene): Set<Texture> {
  const pictures = new Set<Texture>();
  scene.traverse((object) => {
    // Meshes, sprites and points have materials of many kinds, and some objects have none. So this
    // does not ask what an object is, but only whether it has these pictures.
    const { material = [] } = object as Partial<
      Mesh<BufferGeometry, MeshStandardMaterial | MeshStandardMaterial[]>
    >;
    for (const { map, emissiveMap, normalMap } of [material].flat()) {
      for (const picture of [map, emissiveMap, normalMap]) {
        if (picture) {
          pictures.add(picture);
        }
      }
    }
  });
  return pictures;
}
