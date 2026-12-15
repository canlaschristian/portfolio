import {
  Component,
  DOCUMENT,
  DestroyRef,
  ElementRef,
  afterNextRender,
  afterRenderEffect,
  inject,
  signal,
  viewChild,
  viewChildren,
} from '@angular/core';
import { Magnet } from '../../shared/pointer';
import { SectionTracker } from '../../shared/section-tracker';

interface NavLink {
  /** Id of the section the link scrolls to. */
  readonly id: string;
  readonly label: string;
}

const SECTION_LINKS: readonly NavLink[] = [
  { id: 'about', label: 'About' },
  { id: 'services', label: 'Services' },
  { id: 'work', label: 'Work' },
  { id: 'experience', label: 'Experience' },
  { id: 'stack', label: 'Stack' },
];

/** The floating navigation bar, the scroll progress line above it and the mobile menu. */
@Component({
  selector: 'app-nav',
  imports: [Magnet],
  templateUrl: './nav.html',
  styleUrl: './nav.css',
  host: {
    '(document:keydown.escape)': 'onEscape()',
    '(document:click)': 'onDocumentClick($event)',
  },
})
export class Nav {
  protected readonly sectionLinks = SECTION_LINKS;
  protected readonly menuLinks: readonly NavLink[] = [
    ...SECTION_LINKS,
    { id: 'contact', label: 'Contact' },
  ];

  /** Id of the section currently being read. */
  protected readonly active = inject(SectionTracker).active;
  /** True once the page has left the top, which shrinks the bar into a floating pill. */
  protected readonly scrolled = signal(false);
  protected readonly menuOpen = signal(false);

  private readonly document = inject(DOCUMENT);
  private readonly destroyRef = inject(DestroyRef);

  private readonly progress = viewChild.required<ElementRef<HTMLElement>>('progress');
  private readonly pill = viewChild.required<ElementRef<HTMLElement>>('pill');
  private readonly sectionLinkEls = viewChildren<ElementRef<HTMLAnchorElement>>('sectionLink');
  private readonly menu = viewChild.required<ElementRef<HTMLElement>>('menu');
  private readonly menuButton = viewChild.required<ElementRef<HTMLButtonElement>>('menuButton');

  constructor() {
    afterNextRender(() => this.followScroll());
    afterRenderEffect(() => this.movePill());
  }

  protected onEscape(): void {
    if (this.menuOpen()) {
      this.menuOpen.set(false);
      this.menuButton().nativeElement.focus();
    }
  }

  protected onDocumentClick(event: Event): void {
    const target = event.target as Node;
    const inside =
      this.menu().nativeElement.contains(target) ||
      this.menuButton().nativeElement.contains(target);
    if (this.menuOpen() && !inside) {
      this.menuOpen.set(false);
    }
  }

  /** Keeps the progress line and the bar's floating state in step with the scroll position. */
  private followScroll(): void {
    const view = this.document.defaultView!;
    const page = this.document.documentElement;
    const bar = this.progress().nativeElement;

    const update = () => {
      const scrollable = page.scrollHeight - view.innerHeight;
      const fraction = scrollable > 0 ? Math.min(1, view.scrollY / scrollable) : 0;
      // Written straight to the element: this runs on every scroll frame.
      bar.style.transform = `scaleX(${fraction})`;
      this.scrolled.set(view.scrollY > 40);
    };

    view.addEventListener('scroll', update, { passive: true });
    this.destroyRef.onDestroy(() => view.removeEventListener('scroll', update));
    update();
  }

  /** Slides the pill behind the link of the active section, or hides it when there is none. */
  private movePill(): void {
    const index = SECTION_LINKS.findIndex((link) => link.id === this.active());
    const link = this.sectionLinkEls()[index]?.nativeElement;
    const pill = this.pill().nativeElement.style;

    if (!link) {
      pill.opacity = '0';
      return;
    }
    pill.opacity = '1';
    pill.width = `${link.offsetWidth}px`;
    pill.transform = `translateX(${link.offsetLeft}px)`;
  }
}
