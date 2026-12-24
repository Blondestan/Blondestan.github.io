import { Injectable } from '@angular/core';

/** What to remember between the world and the project pages during one visit. */
@Injectable({ providedIn: 'root' })
export class VisitService {
  /** The introduction scroll opens only on arrival. */
  arrived = false;
  /** Name of the last opened project, where the traveller waits on return. */
  lastProject = '';
}
