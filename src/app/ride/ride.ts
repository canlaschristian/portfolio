import { Component, DOCUMENT, DestroyRef, afterNextRender, inject, isDevMode } from '@angular/core';
import { Journey } from '../shared/journey';
import { Loading } from '../shared/loading';
import { PageFit } from '../shared/page-fit';
import { Sounds } from '../shared/sounds';
import { StandIn } from '../shared/stand-in';
import { type Page, findPage } from './page';
import { watchForStandstill } from './standstill';
import type { RideControls } from './start';
import { openCanvas } from './webgl';

/**
 * The jeepney ride. This component is only its canvas, and three labels that follow the fare. The
 * ride itself is fetched when the page stands, and only by a browser that can draw it.
 */
@Component({
  selector: 'app-ride',
  template: `
    <canvas id="ride" aria-hidden="true"></canvas>
    <div aria-hidden="true">
      <div class="label">
        <span>App<i>: Angular, Ionic</i></span>
      </div>
      <div class="label">
        <span>API<i>: ASP.NET</i></span>
      </div>
      <div class="label">
        <span>Database<i>: SQL Server</i></span>
      </div>
    </div>
  `,
  styleUrl: './ride.css',
})
export class Ride {
  private readonly document = inject(DOCUMENT);
  private readonly destroyRef = inject(DestroyRef);
  private readonly loading = inject(Loading);
  private readonly services = {
    journey: inject(Journey),
    loading: this.loading,
    pageFit: inject(PageFit),
    sounds: inject(Sounds),
    standIn: inject(StandIn),
  };

  constructor() {
    afterNextRender(() => void this.start());
  }

  private async start(): Promise<void> {
    const page = findPage(this.document);
    try {
      const ride = openCanvas(page.canvas) ? await this.load(page) : null;
      if (ride && isDevMode()) {
        // For stills, from the console: ride.to(section, how far through it, how far into the change).
        Object.assign(window, { ride });
      }
    } finally {
      this.loading.end(); // Also when there is no ride, or when it could not be fetched.
    }
  }

  private async load(page: Page): Promise<RideControls | null> {
    const listening = new AbortController();
    this.destroyRef.onDestroy(() => listening.abort());
    const { signal } = listening;
    const pageStandsStill = watchForStandstill(() => this.loading.isGoingOn(), signal);
    this.loading.partArrived(); // The app itself.
    const { startRide } = await import('./start');
    return startRide(page, this.services, pageStandsStill, signal);
  }
}
