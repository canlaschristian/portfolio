import { Component } from '@angular/core';
import { BACK_END, FRONT_END } from '../../content/tools';
import { GiantWord } from '../../shared/giant-word';

/** What I work with: sixteen tools in the sixteen seats of the jeepney, seen from above. */
@Component({
  selector: 'app-tools',
  imports: [GiantWord],
  templateUrl: './tools.html',
  styleUrl: './tools.css',
})
export class Tools {
  protected readonly backEnd = BACK_END;
  protected readonly frontEnd = FRONT_END;
}
