import { Injectable, inject } from '@angular/core';
import { DOCUMENT } from '@angular/common';
import { resolveSeason } from './season';

/** The season is fixed for one page load, from `?season=` or today's date. */
@Injectable({ providedIn: 'root' })
export class SeasonService {
  private readonly document = inject(DOCUMENT);
  private readonly requested = new URLSearchParams(this.document.location.search).get('season');

  readonly season = resolveSeason(this.requested, new Date());
  /** Keeps a chosen season while moving between pages. */
  readonly linkParams: { season?: string } = this.requested === this.season ? { season: this.season } : {};

  constructor() {
    this.document.documentElement.dataset['season'] = this.season;
  }
}
