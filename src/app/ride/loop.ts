/** How long it goes on after it was woken, in milliseconds: the picture follows the visitor softly. */
const A_WHILE = 900;

export interface LoopTasks {
  /** Whether there is anything to draw at all. On the plain page there is not. */
  isNeeded(): boolean;
  /** It begins again after a rest. */
  begin(): void;
  /**
   * Draws one frame. `now`: the time in milliseconds. `gap`: how long ago the last frame was.
   * Says whether something is still moving.
   */
  draw(now: number, gap: number): boolean;
}

/** Draws frame after frame while something changes, and then rests: a still page costs no power. */
export class Loop {
  /** The number of the frame that the browser has been asked for, or 0 while it rests. */
  private request = 0;
  private last = 0;
  private awakeUntil = 0;
  private isOn = false;

  constructor(private readonly tasks: LoopTasks) {}

  /** Until this it only remembers that it was woken. */
  start(): void {
    this.isOn = true;
    this.last = performance.now();
  }

  stop(): void {
    this.isOn = false;
    cancelAnimationFrame(this.request);
    this.request = 0;
  }

  /** Something changes: it draws for some milliseconds at least. */
  wake(milliseconds = A_WHILE): void {
    this.awakeUntil = Math.max(this.awakeUntil, performance.now() + milliseconds);
    if (this.isOn && !this.request && this.tasks.isNeeded()) {
      this.tasks.begin();
      this.request = requestAnimationFrame(this.tick);
    }
  }

  private readonly tick = (now: number): void => {
    const gap = now - this.last;
    this.last = now;
    // `request` keeps its number meanwhile, because something that is drawn may wake the loop. If it
    // could ask for a frame of its own then, there would be two, then four, then eight at a time.
    const isMoving = this.tasks.draw(now, gap);
    const goesOn = this.isOn && (isMoving || now < this.awakeUntil);
    this.request = goesOn ? requestAnimationFrame(this.tick) : 0;
  };
}
