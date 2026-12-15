import { Component, DOCUMENT, DestroyRef, afterNextRender, inject } from '@angular/core';
import { Footer } from './layout/footer/footer';
import { Nav } from './layout/nav/nav';
import { About } from './sections/about/about';
import { Contact } from './sections/contact/contact';
import { Experience } from './sections/experience/experience';
import { Hero } from './sections/hero/hero';
import { Services } from './sections/services/services';
import { Stack } from './sections/stack/stack';
import { Work } from './sections/work/work';
import { IconSprite } from './shared/icon-sprite';
import { SectionTracker } from './shared/section-tracker';
import { needsStretching } from './shared/snap';
import { Toast } from './shared/toast';
import { WheelGlide } from './shared/wheel-glide';

/** Desktop with a mouse or trackpad: the only place the page snaps from section to section. */
const DESKTOP = '(min-width: 981px) and (hover: hover) and (pointer: fine)';

/** Sections with a screen of their own. Contact is left out: it shares the last one with the footer. */
const SNAP_SECTIONS = ['top', 'about', 'services', 'work', 'experience', 'stack'];

/** Stretches a section until it is clearly taller than the screen; see `.snap-tall` in styles.css. */
const STRETCHED = 'snap-tall';

@Component({
  selector: 'app-root',
  imports: [About, Contact, Experience, Footer, Hero, IconSprite, Nav, Services, Stack, Work],
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App {
  protected readonly toast = inject(Toast);

  constructor() {
    const document = inject(DOCUMENT);
    const sections = inject(SectionTracker);
    const wheel = inject(WheelGlide);
    const destroyRef = inject(DestroyRef);

    afterNextRender({
      // `read` is the last phase, so every section has registered itself by now.
      read: () => {
        const view = document.defaultView!;
        const desktop = view.matchMedia(DESKTOP);

        const snapSections = SNAP_SECTIONS.map((id) => sections.element(id)!);
        const everySection = [...snapSections, sections.element('contact')!];

        /**
         * Makes each scroll glide to the next section on desktop. A section that is only
         * slightly too tall for the screen is stretched first, so it can be scrolled through.
         */
        const updateSnap = () => {
          const snapping = desktop.matches;

          // Measured without the stretch: a stretched section would pass for a tall one.
          snapSections.forEach((section) => section.classList.remove(STRETCHED));
          const heights = snapSections.map((section) => section.offsetHeight);
          snapSections.forEach((section, index) =>
            section.classList.toggle(
              STRETCHED,
              snapping && needsStretching(heights[index], view.innerHeight),
            ),
          );

          document.documentElement.classList.toggle('snap-strict', snapping);
          // The browser snaps for keys, the scrollbar and trackpads; the mouse wheel is answered here.
          if (snapping) {
            wheel.enable(everySection);
          } else {
            wheel.disable();
          }
        };

        updateSnap();
        view.addEventListener('resize', updateSnap);
        desktop.addEventListener('change', updateSnap);
        document.fonts?.ready.then(updateSnap);
        destroyRef.onDestroy(() => {
          view.removeEventListener('resize', updateSnap);
          desktop.removeEventListener('change', updateSnap);
          wheel.disable();
        });
      },
    });
  }
}
