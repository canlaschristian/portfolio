import type { Journey, RunningRide } from '../shared/journey';
import type { Loading } from '../shared/loading';
import type { PageFit } from '../shared/page-fit';
import type { Place } from '../shared/places';
import type { Sounds } from '../shared/sounds';
import type { StandIn } from '../shared/stand-in';
import { aimCamera } from './cameras';
import { Drives } from './drives';
import { layout, placeAt, positionOf } from './layout';
import { Loop } from './loop';
import { approach, clamp } from './maths';
import { makeRoomForJobs, measurePage } from './measure';
import { calm, short } from './media';
import { momentAt } from './moment';
import { isSwaying, rock, settle } from './motion';
import { type Entrance, entrance } from './opening';
import type { Page } from './page';
import { Toys, play } from './play';
import type { Scenery } from './scenery';
import { attendOpening, showOpening } from './show-opening';
import { Sharpness, sharpness } from './studio/sharpness';
import { showText } from './text';
import { nextTask } from './three-helpers';
import type { Frame, Stage } from './types';
import { Visitor, watchVisitor } from './visitor';

/** What the ride needs from the page around it. */
export interface RideServices {
  readonly journey: Journey;
  readonly loading: Loading;
  readonly pageFit: PageFit;
  readonly sounds: Sounds;
  readonly standIn: StandIn;
}

/** One moment of each scene. */
const SCENES: readonly Place[] = [
  [1, 0.3, 0],
  [2, 1, 0.5],
  [3, 0.07, 0],
  [3, 0.5, 0],
  [4, 0.4, 0],
  [5, 0, 0],
];

/**
 * Keeps the ride going. Frame by frame it follows the scroll position, works out what is happening
 * there, moves everything to its place and draws it.
 */
export class Engine implements RunningRide {
  private readonly drives = new Drives();
  private readonly loop: Loop;
  private readonly sharp: Sharpness;
  private readonly toys: Toys;
  private readonly visitor: Visitor;
  private entrance: Entrance = 'still';
  /** Whether the plain page has just turned into the ride, and nothing has been drawn there yet. */
  private hasJustBegun = false;

  /** `signal` ends it. */
  constructor(
    private readonly page: Page,
    private readonly stage: Stage,
    private readonly scenery: Scenery,
    private readonly services: RideServices,
    private readonly signal: AbortSignal,
  ) {
    const { gl, camera } = stage;
    const wake = (milliseconds?: number) => this.wake(milliseconds);
    this.sharp = sharpness();
    this.loop = new Loop({
      isNeeded: () => !short.matches,
      begin: () => this.sharp.rested(),
      draw: (now, gap) => this.drive(now, gap),
    });
    this.toys = play(page, camera, scenery.jeepney.root, services.sounds, wake, signal);
    this.visitor = watchVisitor(page, wake, signal);

    signal.addEventListener('abort', () => {
      this.loop.stop();
      gl.dispose();
    });
  }

  /** Something has changed: draws for some milliseconds. */
  wake(milliseconds?: number): void {
    this.loop.wake(milliseconds);
  }

  /** Measures the page, and fits everything to it. A low window gets the plain page. */
  measure(): void {
    const { page, scenery, sharp, toys } = this;
    const { gl } = this.stage;
    const { journey, pageFit, standIn } = this.services;
    const { classList } = page.root;
    this.hasJustBegun ||= classList.contains('flat');
    classList.toggle('flat', short.matches);
    if (short.matches) {
      layout.width = page.backdrop.offsetWidth;
      layout.drawing = null;
      showOpening(page, null);
      pageFit.fit();
      journey.updateSection();
      standIn.show();
      return;
    }
    measurePage(page);
    gl.setPixelRatio(sharp.ratio());
    gl.setSize(layout.width, layout.tallHeight, false);
    pageFit.fit();
    makeRoomForJobs(page);
    scenery.lay();
    toys.lay();
    journey.updateSection();
  }

  /**
   * Draws every scene once, unseen, so that none of them stutters when the visitor gets there. All
   * the while the page is still the plain one, so its measures are made up: each section stays on
   * the screen for as long as the window is high.
   */
  async rehearse(): Promise<void> {
    const { innerWidth: width, innerHeight: height } = window;
    const sections = this.page.sections.map((_, i) => ({ top: 2 * i * height, hold: height }));
    Object.assign(layout, { width, height, tallHeight: height, sections });
    // Very small, because only the preparations count that it makes the graphics card do.
    this.stage.gl.setSize(96, 64, false);
    for (const scene of SCENES) {
      layout.scroll = positionOf(...scene);
      this.drawPicture();
      await nextTask();
    }
    settle();
  }

  /** Draws the ride at `layout.scroll`, and brings the page to the same moment. */
  draw(dt = 0): void {
    const { page, scenery, toys } = this;
    const f = this.drawPicture(dt);
    showOpening(page, f.opening);
    showText(page, f);
    scenery.updatePage(f);
    if (!f.opening) {
      toys.placeHorn(f);
    }
    if (this.hasJustBegun) {
      // The plain page showed all five jobs, and the ride shows one. The others do not fade away
      // on top of it: they are gone.
      page.sections.forEach(finishFades);
      this.hasJustBegun = false;
    }
  }

  /** Draws the first picture, and nothing moves yet. The page may still be closed. */
  appear(): void {
    const { drives, page } = this;
    const { journey, loading } = this.services;
    this.entrance = entrance({
      isHeld: loading.isGoingOn(),
      canOpen: layout.drawing !== null,
      isCalm: calm.matches,
      scrolled: scrollY / layout.height,
    });
    this.draw(); // Also before an opening: the horn gets its place here, over the parked jeepney.
    if (this.entrance === 'opening') {
      drives.open();
      this.draw();
    }
    page.root.classList.add('ready');
    journey.note(placeAt(scrollY));
  }

  /** From now on it moves, and follows the visitor. The page is open. */
  start(): void {
    const { drives, page, signal } = this;
    if (this.entrance === 'opening') {
      attendOpening(page, drives, signal);
    } else if (this.entrance === 'greeting') {
      drives.greet(performance.now());
      rock(0.18);
      if (!this.services.standIn.isShown()) {
        page.canvas.animate([{ opacity: 0 }, { opacity: 1 }], 300);
      }
    }
    this.loop.start();
    this.wake(2000);
  }

  /** Scrolls to a place. */
  bring(place: Place, isSmooth: boolean): void {
    const top = positionOf(...place);
    if (Math.abs(top - scrollY) > 4) {
      scrollTo({ top, behavior: isSmooth && !calm.matches ? 'smooth' : 'instant' });
    }
  }

  /** The cord was pulled. The link has already cut to the last stop: the jeepney rolls on to its mark. */
  stopHere(): void {
    this.toys.ring();
    layout.scroll = scrollY;
    settle();
    if (!calm.matches) {
      this.drives.halt();
    }
    this.wake(2800);
  }

  /** Cuts to a place, for stills. Says how much there was to draw. */
  show(place: Place): string {
    const top = positionOf(...place);
    scrollTo({ top, behavior: 'instant' });
    layout.scroll = top;
    this.drives.stop();
    this.services.journey.updateSection();
    this.draw();
    const { calls, triangles } = this.stage.gl.info.render;
    return `${calls} calls, ${triangles} triangles`;
  }

  /** Shows the opening after so many milliseconds, for stills. */
  film(milliseconds: number): void {
    const frame = 1000 / 60;
    this.loop.stop();
    settle();
    this.drives.open();
    this.draw();
    for (let ms = 0; ms < milliseconds; ms += frame) {
      const gap = Math.min(frame, milliseconds - ms);
      this.drives.step(ms, gap);
      this.draw(gap / 1000);
    }
  }

  /** Draws only the picture, and returns the moment that it shows. */
  private drawPicture(dt = 0): Frame {
    const { drives, scenery, toys, visitor } = this;
    const { gl, scene, camera } = this.stage;
    const f = momentAt({
      dt,
      now: performance.now(),
      drives,
      play: toys.now(dt),
      pointer: visitor.x,
      brake: visitor.brake,
    });
    scenery.update(f);
    aimCamera(camera, f, visitor.x, visitor.y);
    gl.render(scene, camera);
    return f;
  }

  /** One frame of the loop. Says whether something is still moving. */
  private drive(now: number, gap: number): boolean {
    const { drives, sharp, visitor } = this;
    const { gl } = this.stage;
    const isOpening = drives.opening !== null;
    if (!isOpening) {
      sharp.watch(gap);
      if (gl.getPixelRatio() !== sharp.ratio()) {
        gl.setPixelRatio(sharp.ratio());
      }
    }
    const dt = clamp(gap / 1000, 0.001, 0.05);

    // The picture follows the scroll position softly, but a jump of the page is a cut.
    const goal = scrollY;
    const isCut = calm.matches || Math.abs(goal - layout.scroll) > layout.height * 2.5;
    layout.scroll = isCut ? goal : approach(layout.scroll, goal, 8.5, dt);
    if (Math.abs(goal - layout.scroll) < 0.3) {
      layout.scroll = goal;
    }

    if (!isOpening) {
      visitor.follow(dt);
    }
    drives.step(now, gap);
    this.draw(calm.matches ? 0 : dt);
    return layout.scroll !== goal || isSwaying() || drives.isBusy(now);
  }
}

/** Whatever is fading in or out in this section is there, or gone, at once. */
function finishFades(section: HTMLElement): void {
  for (const animation of section.getAnimations({ subtree: true })) {
    if (animation instanceof CSSTransition) {
      animation.finish();
    }
  }
}
