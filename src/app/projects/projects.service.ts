import { Injectable, signal } from '@angular/core';
import type { Project } from './project';

@Injectable({ providedIn: 'root' })
export class ProjectsService {
  readonly projects = signal<Project[]>([]);
  readonly state = signal<'loading' | 'ready' | 'failed'>('loading');
  /** Resolves once the list is ready, or empty after a failure. */
  readonly loaded = this.load();

  private async load(): Promise<void> {
    try {
      const reply = await fetch('/projects.json');
      if (!reply.ok) throw new Error(`projects.json: ${reply.status}`);
      const data = (await reply.json()) as { projects: Project[] };
      this.projects.set(data.projects);
      this.state.set('ready');
    } catch (error) {
      console.error(error);
      this.state.set('failed');
    }
  }
}
