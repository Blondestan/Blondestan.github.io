import { Component, ElementRef, computed, effect, inject, input, output, signal, viewChild } from '@angular/core';
import { SeasonService } from '../season/season.service';

const ROLL_TIME = 750;

/** A parchment that unrolls over the page. Escape or a click outside rolls it up again. */
@Component({
  selector: 'app-scroll',
  templateUrl: './scroll.html',
  styleUrl: './scroll.css',
})
export class Scroll {
  readonly open = input.required<boolean>();
  readonly label = input.required<string>();
  /** Fired when the visitor asks to close; the parent then sets `open` to false. */
  readonly dismiss = output<void>();
  /** Fired after the scroll has rolled up. */
  readonly closed = output<void>();

  protected readonly ornament = computed(() => `/ornaments/${this.season}.svg`);
  protected readonly unrolled = signal(false);
  private pressedOutside = false;
  private readonly season = inject(SeasonService).season;
  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');
  private readonly paper = viewChild.required<ElementRef<HTMLElement>>('paper');

  constructor() {
    effect((onCleanup) => {
      const dialog = this.dialog().nativeElement;
      const open = this.open();
      let timer: ReturnType<typeof setTimeout> | undefined;
      if (open) {
        if (!dialog.open) {
          dialog.showModal();
          // Focus on the paper, so arrow keys scroll it and reading starts at the top.
          this.paper().nativeElement.focus({ preventScroll: true });
          this.paper().nativeElement.scrollTop = 0;
        }
        timer = setTimeout(() => this.unrolled.set(true), 30);
      } else {
        this.unrolled.set(false);
        const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
        if (dialog.open) timer = setTimeout(() => dialog.close(), calm ? 0 : ROLL_TIME);
      }
      onCleanup(() => clearTimeout(timer));
    });
  }

  protected cancel(event: Event): void {
    event.preventDefault();
    this.dismiss.emit();
  }

  /** A press that starts on the paper, such as selecting text, may end outside without closing. */
  protected press(event: Event): void {
    this.pressedOutside = event.target === this.dialog().nativeElement;
  }

  protected clickOutside(event: Event): void {
    if (this.pressedOutside && event.target === this.dialog().nativeElement) this.dismiss.emit();
  }
}
