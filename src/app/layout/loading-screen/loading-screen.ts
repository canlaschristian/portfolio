import { Component, computed, inject } from '@angular/core';
import { Loading } from '../../shared/loading';
import { Boarding } from './boarding';

/**
 * All that there is to see until the ride is there: a jeepney that takes passengers on board, one
 * for each part of the ride that has arrived, and how far it is. When all are in, the screen turns
 * into the first screen of the page: that is the opening, see `ride/opening.ts`. If the page opens
 * anywhere else, the jeepney drives off and pulls the screen away from it.
 *
 * It is in the prerendered page, so it shows from the first moment on, if `holdPage` wants it to.
 */
@Component({
  selector: 'app-loading-screen',
  imports: [Boarding],
  template: `
    <div class="screen" aria-hidden="true">
      <app-boarding [onBoard]="loading.onBoard()" />
      <div class="road"></div>
      <div class="message">
        <!-- "textLength": as wide as the road, also in letters that stand in for the real ones. -->
        <svg class="headline" viewBox="0 0 932 240">
          <text y="240" textLength="932" lengthAdjust="spacingAndGlyphs">Loading</text>
        </svg>
        <p class="percent" [style.--reached]="percent()"></p>
      </div>
    </div>
  `,
  styleUrl: './loading-screen.css',
  host: {
    role: 'progressbar',
    'aria-label': 'Loading',
    '[attr.aria-valuenow]': 'percent()',
    '[class.full]': 'percent() === 100',
  },
})
export class LoadingScreen {
  protected readonly loading = inject(Loading);

  protected readonly percent = computed(() => this.loading.onBoard() * 20);
}
