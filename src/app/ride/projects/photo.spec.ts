import { paintedTexture } from '../painting';
import { showPhoto } from './photo';

describe('showPhoto', () => {
  /** What has been drawn on the screen since it was made. */
  let drawn: unknown[];

  /** The browser fetches a picture: `decode` says how that ends. */
  function fetchWith(decode: () => Promise<void>): void {
    vi.stubGlobal(
      'Image',
      class {
        src = '';
        decode = decode;
      },
    );
  }

  /** A dark screen, 100 by 60 pixels. */
  function screen() {
    const texture = paintedTexture(1, 0.6, () => undefined, 100);
    drawn = [];
    return texture;
  }

  beforeEach(() => {
    const brush = new Proxy({} as CanvasRenderingContext2D, {
      get: (_, name) => (what: unknown) => name === 'drawImage' && drawn.push(what),
      set: () => true,
    });
    drawn = [];
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(brush);
  });

  it('puts the picture on the screen as soon as it is there', async () => {
    let arrive!: () => void;
    fetchWith(() => new Promise((resolve) => (arrive = resolve)));
    const texture = screen();
    const before = texture.version;

    const shown = showPhoto(texture, 'project.webp');
    expect(drawn).toEqual([]);
    expect(texture.version).toBe(before);

    arrive();
    await shown;
    expect(drawn).toEqual([expect.objectContaining({ src: 'project.webp' })]);
    // Three.js sends a picture to the graphics card again when it has a new version.
    expect(texture.version).toBeGreaterThan(before);
  });

  it('leaves the screen dark if the picture never comes', async () => {
    fetchWith(() => Promise.reject(new Error('404')));
    const texture = screen();
    const before = texture.version;

    await expect(showPhoto(texture, 'project.webp')).resolves.toBeUndefined();

    expect(drawn).toEqual([]);
    expect(texture.version).toBe(before);
  });
});
