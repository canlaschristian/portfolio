import {
  BufferGeometry,
  Float32BufferAttribute,
  Group,
  IUniform,
  Mesh,
  MeshStandardMaterial,
  WebGLRenderer,
} from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { layout } from '../layout';
import { lerp } from '../maths';
import { PALETTE } from '../palette';
import { LAST } from '../route';
import type { Frame } from '../types';
import { HALF_ROAD, besideRoad } from './beside-road';

/*
 * The road itself: asphalt with a joint every three metres, and a cream line along each side.
 *
 * It is part of the ground of Experience. So it comes up the screen with the colour of that section
 * and leaves with it, cut off along the same edge.
 */

/** Where the asphalt begins, in metres along the road. It ends at `LAST`. */
const FIRST = -36;

/** How much of it is drawn behind the jeepney and in front of it, in metres. */
const BEHIND = 34;
const AHEAD = 17;

/** How high its two layers lie, in metres. At exactly the same height they would flicker. */
const ASPHALT = 0.012;
const MARKINGS = 0.016;

/**
 * Where the road is cut off. The graphics card reads these values for every picture. Three.js calls
 * such values uniforms.
 */
interface Limits {
  /** In metres along the road. */
  readonly uFrom: IUniform<number>;
  readonly uTo: IUniform<number>;
  /** In rows of pixels, counted from the bottom of the canvas. */
  readonly uBottom: IUniform<number>;
  readonly uTop: IUniform<number>;
}

export function roadSurface(gl: WebGLRenderer): { readonly group: Group; update(f: Frame): void } {
  const limits: Limits = {
    uFrom: { value: 0 },
    uTo: { value: 0 },
    uBottom: { value: 0 },
    uTop: { value: 0 },
  };
  const group = new Group();
  group.add(
    layer(asphalt(), '#4a4b59', limits),
    layer(joints(), '#6b6c7b', limits),
    layer(sideLines(), PALETTE.cream, limits),
  );

  /**
   * The row of pixels in which a section begins. The colours of the page move with the real scroll
   * position, so this takes that one and not the smoothed one in `layout.scroll`.
   */
  const rowOf = (section: number) =>
    (layout.tallHeight - layout.sections[section].top + window.scrollY) * gl.getPixelRatio();

  return {
    group,
    update({ travelled }) {
      limits.uFrom.value = travelled - BEHIND;
      limits.uTo.value = Math.min(LAST, travelled + AHEAD);
      limits.uBottom.value = rowOf(4);
      limits.uTop.value = rowOf(3);
    },
  };
}

function asphalt(): BufferGeometry {
  return strip({ left: -HALF_ROAD, right: HALF_ROAD, from: FIRST, to: LAST, height: ASPHALT });
}

function joints(): BufferGeometry {
  const all: BufferGeometry[] = [];
  for (let from = FIRST; from < LAST; from += 3) {
    all.push(strip({ left: -1.62, right: 1.62, from, to: from + 0.07, height: MARKINGS }));
  }
  return mergeGeometries(all);
}

function sideLines(): BufferGeometry {
  const line = { from: FIRST, to: LAST, height: MARKINGS };
  return mergeGeometries([
    strip({ left: -1.74, right: -1.64, ...line }),
    strip({ left: 1.64, right: 1.74, ...line }),
  ]);
}

/** A strip that follows the road. All measures are in metres. */
interface Strip {
  /** Its two edges, measured from the middle of the road. A negative one is on the left. */
  readonly left: number;
  readonly right: number;
  /** Where it begins and ends along the road. */
  readonly from: number;
  readonly to: number;
  readonly height: number;
}

/** Its two edges get a point every 30 centimetres, and two triangles join each pair to the next. */
function strip({ left, right, from, to, height }: Strip): BufferGeometry {
  const steps = Math.max(2, Math.ceil((to - from) / 0.3));
  const points: number[] = [];
  const metres: number[] = [];
  const triangles: number[] = [];

  for (let i = 0; i <= steps; i++) {
    const at = lerp(from, to, i / steps);
    for (const side of [left, right]) {
      const { x, z } = besideRoad(at, side);
      points.push(x, height, z);
      metres.push(at);
    }
    if (i < steps) {
      const k = i * 2;
      triangles.push(k, k + 1, k + 2, k + 1, k + 3, k + 2);
    }
  }

  const geometry = new BufferGeometry();
  const straightUp = metres.flatMap(() => [0, 1, 0]);
  geometry.setAttribute('position', new Float32BufferAttribute(points, 3));
  geometry.setAttribute('normal', new Float32BufferAttribute(straightUp, 3));
  geometry.setAttribute('aMetres', new Float32BufferAttribute(metres, 1));
  geometry.setIndex(triangles);
  return geometry;
}

function layer(geometry: BufferGeometry, color: string, limits: Limits): Mesh {
  const mesh = new Mesh(geometry, roadPaint(color, limits));
  mesh.receiveShadow = true;
  // Three.js checks for every shape whether it is in the picture. The road always is.
  mesh.frustumCulled = false;
  return mesh;
}

/**
 * A colour for the road that shows only within the limits.
 *
 * Three.js writes two small programs for every material, the shaders. The graphics card runs one of
 * them for every point of a shape and the other for every pixel. This adds a few lines to both: the
 * points tell how far along the road they are, and the pixels outside the limits are thrown away.
 */
function roadPaint(color: string, limits: Limits): MeshStandardMaterial {
  const material = new MeshStandardMaterial({ color, roughness: 0.95 });
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, limits);
    shader.vertexShader =
      'attribute float aMetres; varying float vMetres;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nvMetres = aMetres;',
      );
    shader.fragmentShader =
      'uniform float uFrom, uTo, uBottom, uTop; varying float vMetres;\n' +
      shader.fragmentShader.replace(
        'void main() {',
        `void main() {
          if (vMetres < uFrom || vMetres > uTo) discard;
          if (gl_FragCoord.y < uBottom || gl_FragCoord.y > uTop) discard;`,
      );
  };
  // One name for all layers says that they can share these programs, so they are built only once.
  material.customProgramCacheKey = () => 'road';
  return material;
}
