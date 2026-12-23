import { DOCUMENT, Service, inject, signal } from '@angular/core';
import { fitGiantWords } from './giant-words';
import { ParkingPlace, parkingPlace } from './parking-place';

/** Fits the giant words to the window, and finds the place that they leave for the jeepney. */
@Service()
export class PageFit {
  private readonly document = inject(DOCUMENT);
  private readonly place = signal<ParkingPlace | null>(null);

  /** Where the jeepney stands on the first screen, or `null` before anything has been measured. */
  readonly parking = this.place.asReadonly();

  fit(): void {
    fitGiantWords();
    this.place.set(parkingPlace(this.document.getElementById('top')!));
  }
}
