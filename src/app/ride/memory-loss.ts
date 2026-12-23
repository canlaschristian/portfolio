import { Mesh, MeshStandardMaterial } from 'three';
import type { Page } from './page';
import { studioReflections } from './studio/reflections';
import type { Stage } from './types';

/*
 * A phone may take its graphics memory back when somebody switches to another app. On return
 * three.js brings everything back by itself, except for the reflections, which the graphics card
 * had painted.
 */

/**
 * For the time while the ride is being built. The function that it returns waits until there is
 * memory to draw with, and repairs what was lost since. `signal` ends the watching.
 */
export function watchMemory(
  canvas: HTMLCanvasElement,
  signal: AbortSignal,
): (stage: Stage) => Promise<void> {
  let wasLost = false;
  canvas.addEventListener('webglcontextlost', () => (wasLost = true), { signal });

  return async (stage) => {
    if (stage.gl.getContext().isContextLost()) {
      await new Promise((resolve) =>
        canvas.addEventListener('webglcontextrestored', resolve, { signal, once: true }),
      );
    }
    if (wasLost) {
      renewReflections(stage);
    }
  };
}

/** For the ride itself. Without memory the canvas is empty, so it is hidden for that time. */
export function surviveMemoryLoss(
  { canvas, root }: Page,
  stage: Stage,
  redraw: () => void,
  signal: AbortSignal,
): void {
  canvas.addEventListener('webglcontextlost', () => root.classList.remove('ready'), { signal });
  canvas.addEventListener(
    'webglcontextrestored',
    () => {
      renewReflections(stage);
      redraw();
      root.classList.add('ready');
    },
    { signal },
  );
}

function renewReflections({ gl, scene }: Stage): void {
  const reflections = studioReflections(gl);
  scene.traverse((object) => {
    if (object instanceof Mesh) {
      for (const material of [object.material].flat()) {
        if (material instanceof MeshStandardMaterial && material.envMap) {
          material.envMap = reflections;
        }
      }
    }
  });
}
