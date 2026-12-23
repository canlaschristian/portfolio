import { Component, booleanAttribute, computed, input } from '@angular/core';

/**
 * A giant word in the ground of a section: `<b appGiantWord="CANLAS" heights=".425 .185"></b>`.
 * `fitGiantWords` gives it its size. It is decoration, so it has to stand in something that is
 * hidden from screen readers.
 */
@Component({
  selector: 'b[appGiantWord]',
  template: `
    @for (letter of letters(); track $index) {
      <i [attr.data-letter]="letter" [style.--n]="$index"></i>
    }
  `,
  styleUrl: './giant-word.css',
  host: {
    class: 'word',
    '[attr.data-word]': 'hops() ? null : appGiantWord()',
    '[attr.data-height]': 'heights()',
  },
})
export class GiantWord {
  readonly appGiantWord = input.required<string>();
  /** How high the letters should be, as a share of the screen: on a wide one, then on a tall one. */
  readonly heights = input.required<string>();
  /** Gives each letter a box of its own, so that they can hop one after the other; see `ride/play.ts`. */
  readonly hops = input(false, { transform: booleanAttribute });

  protected readonly letters = computed(() => (this.hops() ? [...this.appGiantWord()] : []));
}
