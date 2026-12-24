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

const text = (value: unknown): string => (typeof value === 'string' ? value : '');
const https = (value: unknown): string => (text(value).startsWith('https://') ? text(value) : '');

/** Reads projects.json. Entries without a name are dropped and wrong fields become empty. */
export function parseProjects(data: unknown): Project[] {
  const list = (data as { projects?: unknown } | null)?.projects;
  if (!Array.isArray(list)) throw new Error('projects.json has no list of projects');
  const entries = list.filter((entry) => text(entry?.name) !== '') as Record<string, unknown>[];
  const unique = new Map(entries.map((entry) => [entry['name'], entry]));
  return [...unique.values()].map((entry) => ({
    name: text(entry['name']),
    description: text(entry['description']),
    language: text(entry['language']),
    topics: Array.isArray(entry['topics']) ? entry['topics'].map(text).filter(Boolean) : [],
    stars: Number(entry['stars']) || 0,
    fork: entry['fork'] === true,
    updated: text(entry['updated']),
    repoUrl: https(entry['repoUrl']),
    siteUrl: https(entry['siteUrl']),
    playUrl: text(entry['playUrl']),
  }));
}

const PLAY_PATH = /^\/[A-Za-z0-9._-]*[A-Za-z0-9_-][A-Za-z0-9._-]*\/$/;

/** Address of a project that runs on this site, or null. Only a single folder of this site is accepted. */
export function playAddress(project: Project, params: Record<string, string>): string | null {
  if (!PLAY_PATH.test(project.playUrl)) return null;
  const query = new URLSearchParams(params).toString();
  return query ? `${project.playUrl}?${query}` : project.playUrl;
}

/** "seasonal-tic-tac-toe" reads better as "Seasonal tic tac toe". */
export function projectTitle(name: string): string {
  const words =
    name
      .replace(/([a-z])(?=[A-Z])/g, '$1 ')
      .replace(/[-_.]+/g, ' ')
      .trim() || name;
  return words[0].toUpperCase() + words.slice(1);
}

export function projectSummary(project: Project): string {
  if (project.description) return project.description;
  return project.fork ? 'A fork of an open source project.' : 'No description yet.';
}
