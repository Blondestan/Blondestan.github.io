import { Injectable } from '@angular/core';

const LEFT_FOR = 'left-for-project';

/** What to remember between the world and the projects during one visit. */
@Injectable({ providedIn: 'root' })
export class VisitService {
  /** Name of the last opened project, where the traveller waits on return. */
  lastProject = this.takeStored();
  /** The introduction scroll opens only on arrival, not on the way back from a project. */
  arrived = this.lastProject !== '';

  /** A project that runs at its own address replaces this page, so the way back needs a note. */
  leaveFor(name: string): void {
    try {
      sessionStorage.setItem(LEFT_FOR, name);
    } catch {
      // Storage can be blocked. The introduction then opens again, which is fine.
    }
  }

  private takeStored(): string {
    try {
      const name = sessionStorage.getItem(LEFT_FOR) ?? '';
      sessionStorage.removeItem(LEFT_FOR);
      return name;
    } catch {
      return '';
    }
  }
}
