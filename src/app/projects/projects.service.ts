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
      const reply = await fetch('/projects.json');
      if (!reply.ok) throw new Error(`projects.json: ${reply.status}`);
      this.projects.set(parseProjects(await reply.json()));
      this.state.set('ready');
    } catch (error) {
      console.error(error);
      this.state.set('failed');
    }
  }
}
