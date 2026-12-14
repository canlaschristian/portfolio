import { Component, DOCUMENT, DestroyRef, afterNextRender, inject } from '@angular/core';
import { Footer } from './layout/footer/footer';
import { Nav } from './layout/nav/nav';
import { Contact } from './sections/contact/contact';
import { Experience } from './sections/experience/experience';
import { Hero } from './sections/hero/hero';
import { Services } from './sections/services/services';
import { Stack } from './sections/stack/stack';
import { Work } from './sections/work/work';
import { SectionTracker } from './shared/section-tracker';
import { fitsStrictSnap } from './shared/snap';
import { Toast } from './shared/toast';

/** Desktop with a mouse or trackpad: the only place sections are made screen-high. */
const DESKTOP = '(min-width: 981px) and (hover: hover) and (pointer: fine)';

/** Sections that must fit for snapping. Contact is left out: it shares its screen with the footer. */
const SNAP_SECTIONS = ['top', 'services', 'work', 'experience', 'stack'];

@Component({
  selector: 'app-root',
  imports: [Contact, Experience, Footer, Hero, Nav, Services, Stack, Work],
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App {
  protected readonly toast = inject(Toast);

  constructor() {
    const document = inject(DOCUMENT);
    const sections = inject(SectionTracker);
    const destroyRef = inject(DestroyRef);

    afterNextRender({
      // `read` is the last phase, so every section has registered itself by now.
      read: () => {
        const view = document.defaultView!;
        const desktop = view.matchMedia(DESKTOP);

        /** Turns one-section-per-scroll snapping on only where every section fits the screen. */
        const updateSnap = () => {
          const heights = SNAP_SECTIONS.map((id) => sections.element(id)!.offsetHeight);
          document.documentElement.classList.toggle(
            'snap-strict',
            desktop.matches && fitsStrictSnap(heights, view.innerHeight),
          );
        };

        updateSnap();
        view.addEventListener('resize', updateSnap);
        desktop.addEventListener('change', updateSnap);
        document.fonts?.ready.then(updateSnap);
        destroyRef.onDestroy(() => {
          view.removeEventListener('resize', updateSnap);
          desktop.removeEventListener('change', updateSnap);
        });
      },
    });
  }
}
