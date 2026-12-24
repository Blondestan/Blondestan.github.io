/** One entry of projects.json, written by scripts/build_projects.py. */
export interface Project {
  name: string;
  description: string;
  language: string;
  topics: string[];
  stars: number;
  fork: boolean;
  updated: string;
  repoUrl: string;
  siteUrl: string;
  /** Path on this site when the repository has its own GitHub Pages, otherwise empty. */
  playUrl: string;
}

const PLAY_PATH = /^\/[A-Za-z0-9._-]*[A-Za-z0-9_-][A-Za-z0-9._-]*\/$/;

/** The only addresses that may go in a frame: one folder on this site. */
export function playAddress(project: Project, season: string): string | null {
  return PLAY_PATH.test(project.playUrl) ? `${project.playUrl}?season=${encodeURIComponent(season)}` : null;
}

/** "seasonal-tic-tac-toe" reads better as "Seasonal tic tac toe". */
export function projectTitle(name: string): string {
  const words = name.replace(/[-_.]+/g, ' ').trim() || name;
  return words[0].toUpperCase() + words.slice(1);
}

export function projectSummary(project: Project): string {
  if (project.description) return project.description;
  return project.fork ? 'A fork of an open source project.' : 'No description yet.';
}
