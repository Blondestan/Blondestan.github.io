import { Component, DestroyRef, ElementRef, afterNextRender, computed, inject, signal, viewChild, viewChildren } from '@angular/core';
import { RouterLink } from '@angular/router';
import profile from '../../../content/profile.json';
import { Project, projectSummary, projectTitle } from '../projects/project';
import { ProjectsService } from '../projects/projects.service';
import { Scroll } from '../scroll/scroll';
import { SEASON_COPY } from '../season/season';
import { SeasonService } from '../season/season.service';
import type { World } from '../world/world';
import { VisitService } from './visit.service';

type OpenScroll = 'about' | 'projects' | 'project' | null;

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
  protected readonly seasons = inject(SeasonService);
  protected readonly copy = SEASON_COPY[this.seasons.season];
  protected readonly store = inject(ProjectsService);
  private readonly visit = inject(VisitService);

  protected readonly scroll = signal<OpenScroll>(this.visit.arrived ? null : 'about');
  protected readonly focused = signal<number | null>(null);
  protected readonly worldState = signal<'loading' | 'ready' | 'unavailable'>('loading');
  /** Stays set while the project scroll rolls up, so its text does not vanish early. */
  protected readonly chosen = signal<Project | null>(null);
  protected readonly steerHint = computed(() => this.worldState() === 'ready' && !this.scroll() && !this.hasMoved());
  private readonly hasMoved = signal(false);

  private readonly canvas = viewChild.required<ElementRef<HTMLCanvasElement>>('view');
  private readonly signs = viewChildren<ElementRef<HTMLElement>>('sign');
  private world: World | null = null;

  constructor() {
    let destroyed = false;
    afterNextRender(async () => {
      await this.store.loaded;
      const { World } = await import('../world/world');
      if (destroyed) return;
      const projects = this.store.projects();
      try {
        this.world = new World({
          canvas: this.canvas().nativeElement,
          season: this.seasons.season,
          projects: projects.map((project) => project.name),
          startAt: projects.findIndex((project) => project.name === this.visit.lastProject),
          calm: matchMedia('(prefers-reduced-motion: reduce)').matches,
          events: {
            focus: (index) => this.focused.set(index),
            open: (index) => this.openLandmark(index),
            frame: () => this.moveSigns(),
          },
        });
        this.world.setPaused(this.scroll() !== null);
        this.worldState.set('ready');
      } catch (error) {
        // No WebGL: the projects stay reachable through the list.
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
    this.scroll.set(scroll);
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
      this.world?.travelTo(index);
    }
    this.show(project ? 'project' : 'about');
  }

  protected walkTo(index: number): void {
    this.world?.travelTo(index);
  }

  /** Signs follow their landmark on screen; this runs on every frame, outside change detection. */
  private moveSigns(): void {
    this.signs().forEach((sign, index) => {
      const point = this.world?.screenPoint(index);
      const style = sign.nativeElement.style;
      style.visibility = point?.visible ? 'visible' : 'hidden';
      if (!point?.visible) return;
      const half = sign.nativeElement.firstElementChild!.clientWidth / 2 + 8;
      const x = Math.max(half, Math.min(innerWidth - half, point.x));
      style.transform = `translate(${x.toFixed(1)}px, ${point.y.toFixed(1)}px)`;
    });
  }
}
