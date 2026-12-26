import { NgOptimizedImage } from '@angular/common';
import { Component, afterNextRender, computed, inject } from '@angular/core';
import { Loading } from '../../shared/loading';
import { PageFit } from '../../shared/page-fit';
import { StandIn } from '../../shared/stand-in';

/**
 * The pictures of the parked jeepney, taken from the ride. `x`, `y`: the point in them that the
 * camera looks at; `scale`: pixels to the metre.
 */
const PICTURES = {
  wide: { src: 'jeepney-wide.webp', width: 1052, height: 637, x: 455.3, y: 304.4, scale: 198.4 },
  tall: { src: 'jeepney-tall.webp', width: 635, height: 413, x: 297.5, y: 188.2, scale: 138.8 },
};

/**
 * A picture of the parked jeepney, for a page that does not wait for the ride: because it cannot run
 * here, or because it takes too long. It stands exactly where the live one will, which then takes
 * its place without a jump.
 */
@Component({
  selector: 'app-parked-jeepney',
  imports: [NgOptimizedImage],
  template: `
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
        />
      }
    }
  `,
  styleUrl: './parked-jeepney.css',
})
export class ParkedJeepney {
  protected readonly standIn = inject(StandIn);

  private readonly parking = inject(PageFit).parking;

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
    const loading = inject(Loading);
    afterNextRender(async () => {
      await loading.whenOver();
      this.standIn.show(); // Not if the ride is there by now.
    });
  }
}
