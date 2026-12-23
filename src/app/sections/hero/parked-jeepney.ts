import { NgOptimizedImage } from '@angular/common';
import {
  Component,
  DestroyRef,
  DOCUMENT,
  afterNextRender,
  computed,
  inject,
  signal,
} from '@angular/core';
import { CALM, WIDE, tooLow } from '../../shared/media';
import { PageFit } from '../../shared/page-fit';
import { StandIn } from '../../shared/stand-in';
import { farHeadlights } from './headlights';

/**
 * The pictures of the parked jeepney, taken from the ride. `x`, `y`: the point in them that the
 * camera looks at; `scale`: pixels to the metre.
 */
const PICTURES = {
  wide: { src: 'jeepney-wide.webp', width: 1071, height: 649, x: 463.4, y: 310, scale: 201.8 },
  tall: { src: 'jeepney-tall.webp', width: 635, height: 414, x: 297.5, y: 188.6, scale: 138.8 },
};

/** How long the headlights may shine before the picture comes instead, in milliseconds since the page was asked for. */
const PATIENCE = { wide: 4200, tall: 3400 };

/**
 * What stands on the first screen until the live jeepney is there: two headlights far down the
 * road, and, if the ride takes long or cannot run, a picture of the parked jeepney. It stands
 * exactly where the live one will, which takes its place without a jump.
 */
@Component({
  selector: 'app-parked-jeepney',
  imports: [NgOptimizedImage],
  template: `
    <i
      class="headlights"
      aria-hidden="true"
      [class.on]="headlightsOn() && !standIn.isShown()"
      [style.left.px]="headlights()?.x"
      [style.top.px]="headlights()?.y"
      [style.--metre.px]="headlights()?.scale"
    ></i>
    @if (standIn.isWanted()) {
      <!-- A list of one, so that turning a phone makes a new element: the size of an image is fixed. -->
      @for (picture of [picture()]; track picture.src) {
        <img
          class="picture"
          alt=""
          aria-hidden="true"
          priority
          [ngSrc]="picture.src"
          [width]="picture.width"
          [height]="picture.height"
          [class.on]="standIn.isShown()"
          [style.--left.px]="place()?.left"
          [style.--top.px]="place()?.top"
          [style.width.px]="place()?.width"
          (load)="standIn.arrived()"
          (error)="standIn.arrived()"
        />
      }
    }
  `,
  styleUrl: './parked-jeepney.css',
})
export class ParkedJeepney {
  protected readonly standIn = inject(StandIn);
  protected readonly headlightsOn = signal(false);

  private readonly parking = inject(PageFit).parking;

  protected readonly headlights = computed(() => {
    const at = this.parking();
    return at && farHeadlights(at);
  });

  protected readonly picture = computed(() => PICTURES[this.parking()?.wide ? 'wide' : 'tall']);

  protected readonly place = computed(() => {
    const at = this.parking();
    if (!at) {
      return null;
    }
    const { width, x, y, scale } = this.picture();
    const k = at.scale / scale;
    return { left: at.x - x * k, top: at.y - y * k, width: width * k };
  });

  constructor() {
    const document = inject(DOCUMENT);
    const view = document.defaultView!;
    const destroyRef = inject(DestroyRef);

    afterNextRender(() => {
      const matches = (query: string) => view.matchMedia(query).matches;
      if (matches(CALM) || matches(tooLow(document))) {
        void this.standIn.show();
        return;
      }
      // Somebody who has already scrolled on would only see them switch on behind the text.
      this.headlightsOn.set(view.scrollY < 40);
      const patience = PATIENCE[matches(WIDE) ? 'wide' : 'tall'] - view.performance.now();
      const timer = setTimeout(() => void this.standIn.show(), Math.max(0, patience));
      destroyRef.onDestroy(() => clearTimeout(timer));
    });
  }
}
