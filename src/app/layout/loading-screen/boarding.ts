import { Component, input } from '@angular/core';

/**
 * A jeepney at its stop, and five people who get in one after the other. When the page has loaded it
 * drives off. The five sit on the kerb side of the large jeepney too, in the same order: see
 * `ride/people/cast.ts`.
 *
 * Whoever puts it on the page gives it its size with `--u`.
 */
@Component({
  selector: 'app-boarding',
  templateUrl: './boarding.html',
  styleUrl: './boarding.css',
  host: {
    '[style.--on-board]': 'onBoard()',
    '[class.odd]': 'onBoard() % 2 === 1',
  },
})
export class Boarding {
  /** How many of them are in. */
  readonly onBoard = input.required<number>();
}
