import { Injectable, inject } from '@angular/core';
import { DOCUMENT } from '@angular/common';
import { Daylight, atTime, chosenTime, daylightAt, lightName } from './daylight';
import { resolveSeason, seasonForDate } from './season';

/** The season is fixed for one page load, from `?season=` or today's date. The light follows the clock or `?time=`. */
@Injectable({ providedIn: 'root' })
export class SeasonService {
  private readonly root = inject(DOCUMENT).documentElement;
  private readonly address = new URLSearchParams(inject(DOCUMENT).location.search);
  private readonly requested = this.address.get('season');
  private readonly time = chosenTime(this.address.get('time'));

  readonly season = resolveSeason(this.requested, new Date());
  /** Keeps a chosen season and time while moving between pages. */
  readonly linkParams: Record<string, string> = {
    ...(this.requested === this.season && { season: this.season }),
    ...(this.time && { time: this.time }),
  };

  constructor() {
    this.root.dataset['season'] = this.season;
    this.followClock();
    setInterval(() => this.followClock(), 60_000);
  }

  /** The light of this moment, which the colours of the page then follow. */
  followClock(): Daylight {
    const now = new Date();
    // A page can stay open into the next season. Its scenery stays, but the length of day moves on.
    const lengthOfDay = this.requested === this.season ? this.season : seasonForDate(now);
    const light = daylightAt(this.time ? atTime(now, this.time) : now, lengthOfDay);
    this.root.dataset['light'] = lightName(light);
    return light;
  }
}
