import { Routes } from '@angular/router';
import { Home } from './home/home';

export const routes: Routes = [
  { path: '', component: Home, title: 'David Ivušić' },
  {
    path: 'project/:name',
    loadComponent: () => import('./project-page/project-page').then((m) => m.ProjectPage),
  },
  { path: '**', redirectTo: '' },
];
