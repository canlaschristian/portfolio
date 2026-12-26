import type { WebGLRenderer } from 'three';
import { layout } from '../layout';
import type { Opening } from '../opening';
import { followLight } from './opening-light';
import { uniforms } from './uniforms';

describe('followLight', () => {
  /** What the renderer was asked to do, in this order. */
  let done: unknown[][];
  let gl: WebGLRenderer;

  /** `light`: where it is, in metres along the jeepney. */
  const show = (light: number) => followLight(gl, { light } as Opening);

  beforeEach(() => {
    done = [];
    gl = {
      clear: () => done.push(['clear']),
      setScissor: (...box: number[]) => done.push(['cut', ...box.map(Math.round)]),
      setScissorTest: (isOn: boolean) => done.push([isOn ? 'cut on' : 'cut off']),
    } as unknown as WebGLRenderer;
    Object.assign(layout, { width: 1425, tallHeight: 900 });
    layout.drawing = { x: 830, ground: 377, scale: 100 };
  });

  afterEach(() => (layout.drawing = null));

  it('draws what the light has reached, and a little ahead of it, where the steel fades', () => {
    show(1);

    expect(uniforms.uLight.value).toBe(1);
    // The rest is emptied first: something may have been drawn there before.
    expect(done).toEqual([['cut off'], ['clear'], ['cut', 0, 0, 962, 900], ['cut on']]);
  });

  it('draws nothing at all before the light is there', () => {
    layout.drawing = { x: 200, ground: 377, scale: 100 };

    show(-3);

    expect(done).toContainEqual(['cut', 0, 0, 0, 900]);
  });

  it('draws the whole picture when the light has passed the front', () => {
    show(4.2);

    expect(done).toEqual([['cut off']]);
  });

  it('knows no light without an opening', () => {
    followLight(gl, null);

    expect(uniforms.uLight.value).toBe(-99);
    expect(done).toEqual([['cut off']]);
  });
});
