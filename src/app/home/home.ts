import { Component, DestroyRef, ElementRef, afterNextRender, computed, inject, signal, viewChild, viewChildren } from '@angular/core';
import { RouterLink } from '@angular/router';
import profile from '../../../content/profile.json';
import { Project, playAddress, projectSummary, projectTitle } from '../projects/project';
import { ProjectsService } from '../projects/projects.service';
import { Scroll } from '../scroll/scroll';
import { SEASON_COPY } from '../season/season';
import { SeasonService } from '../season/season.service';
import type { World } from '../world/world';
import { VisitService } from './visit.service';

type OpenScroll = 'about' | 'projects' | 'project' | null;

/** Space in pixels between a sign and the edge of the screen, and below the top bar. */
const EDGE = 12;
const BELOW_BAR = 68;
const MAX_DISTANT_SIGNS = 6;

@Component({
  selector: 'app-home',
  imports: [Scroll, RouterLink],
  templateUrl: './home.html',
  styleUrl: './home.css',
})
export class Home {
  protected readonly profile = profile;
  protected readonly title = projectTitle;
  protected readonly summary = projectSummary;
  protected readonly playAt = playAddress;
  protected readonly seasons = inject(SeasonService);
  protected readonly copy = SEASON_COPY[this.seasons.season];
  protected readonly store = inject(ProjectsService);
  protected readonly visit = inject(VisitService);

  protected readonly scroll = signal<OpenScroll>(this.visit.arrived ? null : 'about');
  protected readonly hovered = signal<number | null>(null);
  private readonly reached = signal<number | null>(null);
  protected readonly focused = computed(() => this.hovered() ?? this.reached());
  /** Projects off the screen, whose signs wait at its edge. */
  protected readonly distant = signal<ReadonlySet<number>>(new Set());
  protected readonly steerText = matchMedia('(pointer: coarse)').matches
    ? `Tap where you want to ${this.copy.move}`
    : `Move the mouse to ${this.copy.move}`;
  protected readonly worldState = signal<'loading' | 'ready' | 'unavailable'>('loading');
  /** Stays set while the project scroll rolls up, so its text does not vanish early. */
  protected readonly chosen = signal<Project | null>(null);
  protected readonly steerHint = computed(() => this.worldState() === 'ready' && !this.scroll() && !this.hasMoved());
  private readonly hasMoved = signal(false);

  private readonly canvas = viewChild.required<ElementRef<HTMLCanvasElement>>('view');
  private readonly signs = viewChildren<ElementRef<HTMLElement>>('sign');
  private world: World | null = null;
  private opener: Element | null = null;

  constructor() {
    let destroyed = false;
    afterNextRender(async () => {
      await this.store.loaded;
      const projects = this.store.projects();
      try {
        const { World } = await import('../world/world');
        if (destroyed) return;
        this.world = new World({
          canvas: this.canvas().nativeElement,
          season: this.seasons.season,
          projects: projects.map((project) => project.name),
          startAt: projects.findIndex((project) => project.name === this.visit.lastProject),
          calm: matchMedia('(prefers-reduced-motion: reduce)').matches,
          daylight: () => this.seasons.followClock(),
          events: {
            focus: (index) => this.reached.set(index),
            open: (index) => this.openLandmark(index),
            frame: () => this.moveSigns(),
            lost: () => this.worldState.set('unavailable'),
            restored: () => this.worldState.set('ready'),
          },
        });
        this.world.setPaused(this.scroll() !== null);
        this.worldState.set('ready');
      } catch (error) {
        // No WebGL, or the world did not download: the projects stay reachable through the list.
        console.error(error);
        this.worldState.set('unavailable');
      }
    });
    inject(DestroyRef).onDestroy(() => {
      destroyed = true;
      this.world?.dispose();
    });
  }

  protected show(scroll: OpenScroll): void {
    if (this.scroll() === null) this.opener = document.activeElement;
    this.scroll.set(scroll);
    this.hovered.set(null);
    this.visit.arrived = true;
    this.world?.setPaused(scroll !== null);
    if (scroll) this.hasMoved.set(true);
  }

  /** With no world to walk in, leaving the introduction leads to the list. */
  protected leaveHome(): void {
    this.show(this.worldState() === 'unavailable' ? 'projects' : null);
    this.hasMoved.set(false);
  }

  protected openLandmark(index: number): void {
    const project = this.store.projects()[index];
    if (project) {
      this.chosen.set(project);
      this.visit.lastProject = project.name;
    }
    this.show(project ? 'project' : 'about');
    if (project) this.world?.travelTo(index);
  }

  /** The scroll that held the focus may be gone, so it returns to what opened the first one. */
  protected restoreFocus(): void {
    if (this.scroll() === null && this.opener instanceof HTMLElement) this.opener.focus();
  }

  protected walkTo(index: number): void {
    this.world?.travelTo(index);
  }

  /** Signs follow their landmark on screen; this runs on every frame, outside change detection. */
  private moveSigns(): void {
    const world = this.world;
    if (!world) return;
    const spots = this.signs().map((_, index) => world.signSpot(index, this.focused() === index));
    const distant = new Set(
      spots
        .map((spot, index) => ({ ...spot, index }))
        .filter((spot) => !spot.onScreen)
        .sort((a, b) => a.distance - b.distance)
        .slice(0, MAX_DISTANT_SIGNS)
        .map((spot) => spot.index),
    );
    this.signs().forEach(({ nativeElement: anchor }, index) => {
      const spot = spots[index];
      anchor.style.visibility = spot.onScreen || distant.has(index) ? 'visible' : 'hidden';
      const sign = anchor.firstElementChild as HTMLElement;
      const half = sign.offsetWidth / 2 + EDGE;
      const height = sign.offsetHeight + EDGE;
      // On a phone the overview is a card at the bottom, where nothing hides behind it.
      const docked = this.focused() === index && innerWidth < 600;
      const x = docked ? innerWidth / 2 : Math.max(half, Math.min(innerWidth - half, spot.x));
      const y = docked ? innerHeight - height : Math.max(BELOW_BAR, Math.min(innerHeight - height, spot.above ? spot.y - height : spot.y));
      anchor.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
      anchor.style.setProperty('--towards', `${spot.angle.toFixed(2)}rad`);
    });
    const known = this.distant();
    if (known.size !== distant.size || [...distant].some((index) => !known.has(index))) this.distant.set(distant);
  }
}
