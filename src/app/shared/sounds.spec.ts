import { TestBed } from '@angular/core/testing';
import { Sounds } from './sounds';

/** When a tone starts and when it stops, in seconds from the moment that it was asked for. */
interface Tone {
  start: number;
  stop: number;
}

const NOW = 5;
let tones: Tone[];

const slides = () => ({ setValueAtTime: vi.fn(), exponentialRampToValueAtTime: vi.fn() });

/** As much of Web Audio as `Sounds` uses. jsdom has none of it. */
class FakeAudioContext {
  readonly currentTime = NOW;
  readonly destination = {};
  readonly resume = () => Promise.resolve();
  readonly createBiquadFilter = () => ({ frequency: {}, connect: vi.fn() });
  readonly createGain = () => ({ gain: slides(), connect: vi.fn() });
  readonly createOscillator = () => {
    const tone: Tone = { start: Infinity, stop: Infinity };
    tones.push(tone);
    return {
      frequency: slides(),
      connect: (next: unknown) => next,
      start: (at: number) => (tone.start = at - NOW),
      stop: (at: number) => (tone.stop = at - NOW),
    };
  };
}

describe('Sounds', () => {
  let sounds: Sounds;

  beforeEach(() => {
    tones = [];
    vi.stubGlobal('AudioContext', FakeAudioContext);
    sounds = TestBed.inject(Sounds);
  });

  it('sounds the horn as two chords, a short one and a long one', () => {
    sounds.horn();

    const lengths = tones.map(({ start, stop }) => stop - start);
    expect(tones).toHaveLength(6);
    expect(Math.max(...lengths.slice(0, 3))).toBeLessThan(0.2);
    expect(Math.min(...lengths.slice(3))).toBeGreaterThan(0.3);
    expect(tones[3].start).toBeGreaterThan(tones[0].stop);
  });

  it('leaves no tone sounding for ever', () => {
    sounds.horn();
    sounds.bell();

    expect(tones.every(({ stop }) => stop < 1.5)).toBe(true);
  });

  it('makes no sound of its own accord, and knows when the visitor has heard one', () => {
    expect(tones).toHaveLength(0);
    expect(sounds.heard).toBe(false);

    sounds.bell();

    expect(sounds.heard).toBe(true);
  });

  it('is simply silent in a browser that has no sound', () => {
    vi.stubGlobal('AudioContext', undefined);

    expect(() => sounds.horn()).not.toThrow();
    expect(sounds.heard).toBe(false);
  });
});
