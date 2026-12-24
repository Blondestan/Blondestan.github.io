import { Injectable, signal } from '@angular/core';
import { Project, parseProjects } from './project';

@Injectable({ providedIn: 'root' })
export class ProjectsService {
  readonly projects = signal<Project[]>([]);
  readonly state = signal<'loading' | 'ready' | 'failed'>('loading');
  /** Resolves once the list is ready, or empty after a failure. */
  readonly loaded = this.load();

  private async load(): Promise<void> {
    try {
      // GitHub Pages lets browsers keep files for ten minutes; `no-cache` checks for a newer list first.
      const reply = await fetch('/projects.json', { cache: 'no-cache' });
      if (!reply.ok) throw new Error(`projects.json: ${reply.status}`);
      this.projects.set(parseProjects(await reply.json()));
      this.state.set('ready');
    } catch (error) {
      console.error(error);
      this.state.set('failed');
    }
  }
}
