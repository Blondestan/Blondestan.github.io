import { Component, computed, effect, inject, input } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { RouterLink } from '@angular/router';
import { VisitService } from '../home/visit.service';
import { playAddress, projectSummary, projectTitle } from '../projects/project';
import { ProjectsService } from '../projects/projects.service';
import { SeasonService } from '../season/season.service';

@Component({
  selector: 'app-project-page',
  imports: [RouterLink],
  templateUrl: './project-page.html',
  styleUrl: './project-page.css',
})
export class ProjectPage {
  /** From the address: /project/:name */
  readonly name = input.required<string>();

  protected readonly title = projectTitle;
  protected readonly summary = projectSummary;
  protected readonly store = inject(ProjectsService);
  protected readonly seasons = inject(SeasonService);
  protected readonly project = computed(() => this.store.projects().find((project) => project.name === this.name()));
  protected readonly playAt = playAddress;
  protected readonly visit = inject(VisitService);

  constructor() {
    const page = inject(Title);
    this.visit.arrived = true;
    effect(() => {
      const project = this.project();
      page.setTitle(project ? `${projectTitle(project.name)}, David Ivušić` : 'Project, David Ivušić');
      if (project) this.visit.lastProject = project.name;
    });
  }
}
