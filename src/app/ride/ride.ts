import { Component, DOCUMENT, DestroyRef, afterNextRender, inject, isDevMode } from '@angular/core';
import { Journey } from '../shared/journey';
import { PageFit } from '../shared/page-fit';
import { Sounds } from '../shared/sounds';
import { StandIn } from '../shared/stand-in';
import { findPage } from './page';
import { watchForStandstill } from './standstill';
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
  private readonly standIn = inject(StandIn);
  private readonly services = {
    journey: inject(Journey),
    pageFit: inject(PageFit),
    sounds: inject(Sounds),
    standIn: this.standIn,
  };

  constructor() {
    afterNextRender(() => void this.start());
  }

  private async start(): Promise<void> {
    const page = findPage(this.document);
    if (!openCanvas(page.canvas)) {
      void this.standIn.show();
      return;
    }

    const listening = new AbortController();
    this.destroyRef.onDestroy(() => listening.abort());
    const { signal } = listening;
    const pageStandsStill = watchForStandstill(signal);
    const { startRide } = await import('./start');
    const ride = await startRide(page, this.services, pageStandsStill, signal);
    if (!ride) {
      void this.standIn.show();
    } else if (isDevMode()) {
      // For stills, from the console: ride.to(section, how far through it, how far into the change).
      Object.assign(window, { ride });
    }
  }
}
