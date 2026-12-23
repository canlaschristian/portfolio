/** What three.js asks for in `createRenderer`: a canvas gives out one drawing context, once. */
const DRAWING: WebGLContextAttributes = {
  alpha: true,
  antialias: true,
  depth: true,
  stencil: true,
  premultipliedAlpha: true,
  preserveDrawingBuffer: false,
  powerPreference: 'high-performance',
  failIfMajorPerformanceCaveat: false,
};

/** Whether this browser can draw the ride. Where it cannot, three.js does not even have to be fetched. */
export function openCanvas(canvas: HTMLCanvasElement): boolean {
  return canvas.getContext('webgl2', DRAWING) !== null;
}
