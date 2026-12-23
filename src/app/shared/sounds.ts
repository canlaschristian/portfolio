import { Service } from '@angular/core';

/** One or more tones that start together. */
interface Note {
  /** Seconds from now. */
  readonly at: number;
  readonly lasts: number;
  readonly loudness: number;
  readonly wave: 'sawtooth' | 'sine';
  /** In hertz. */
  readonly pitches: readonly number[];
}

const HORN: readonly Note[] = [
  { at: 0, lasts: 0.11, loudness: 0.045, wave: 'sawtooth', pitches: [392, 494, 784] },
  { at: 0.17, lasts: 0.32, loudness: 0.045, wave: 'sawtooth', pitches: [392, 494, 784] },
];

const BELL: readonly Note[] = [
  { at: 0, lasts: 0.8, loudness: 0.07, wave: 'sine', pitches: [1760] },
  { at: 0, lasts: 0.4, loudness: 0.03, wave: 'sine', pitches: [4224] },
  { at: 0.14, lasts: 0.9, loudness: 0.07, wave: 'sine', pitches: [1760] },
  { at: 0.14, lasts: 0.4, loudness: 0.03, wave: 'sine', pitches: [4224] },
];

/** Almost silent. Loudness slides evenly to the ear only between numbers above zero. */
const HUSH = 0.0001;

/**
 * A two-note horn and a small bell, made on the spot: there are no files to load. They only sound
 * when the visitor presses something.
 */
@Service()
export class Sounds {
  private audio: AudioContext | null = null;

  /** Whether the visitor has heard one already, and so does not mind the next one. */
  get heard(): boolean {
    return this.audio !== null;
  }

  horn(): void {
    this.play(HORN);
  }

  bell(): void {
    this.play(BELL);
  }

  private play(notes: readonly Note[]): void {
    try {
      this.audio ??= new AudioContext();
    } catch {
      return; // This browser has no sound to offer. The rest goes on without it.
    }
    const audio = this.audio;
    void audio.resume();

    // Takes the edge off the horn.
    const soft = audio.createBiquadFilter();
    soft.type = 'lowpass';
    soft.frequency.value = 2400;
    soft.connect(audio.destination);

    const now = audio.currentTime + 0.01;
    for (const { at, lasts, loudness, wave, pitches } of notes) {
      const isBell = wave === 'sine';
      const start = now + at;
      const end = start + lasts;
      for (const pitch of pitches) {
        const tone = audio.createOscillator();
        tone.type = wave;
        // A horn starts a little flat and slides up to its note.
        tone.frequency.setValueAtTime(isBell ? pitch : pitch * 0.93, start);
        tone.frequency.exponentialRampToValueAtTime(pitch, start + 0.04);

        const volume = audio.createGain();
        volume.gain.setValueAtTime(HUSH, start);
        volume.gain.exponentialRampToValueAtTime(loudness, start + 0.012);
        if (!isBell) {
          volume.gain.setValueAtTime(loudness, end - 0.05);
        }
        volume.gain.exponentialRampToValueAtTime(HUSH, end);

        tone.connect(volume).connect(isBell ? audio.destination : soft);
        tone.start(start);
        tone.stop(end + 0.02);
      }
    }
  }
}
