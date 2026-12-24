import { Project, parseProjects, playAddress, projectSummary, projectTitle } from './project';

const project = (fields: Partial<Project>): Project => ({
  name: 'game',
  description: '',
  language: '',
  topics: [],
  stars: 0,
  fork: false,
  updated: '',
  repoUrl: '',
  siteUrl: '',
  playUrl: '',
  ...fields,
});

describe('project', () => {
  it('opens only a folder on this site', () => {
    expect(playAddress(project({ playUrl: '/game/' }), {})).toBe('/game/');
    expect(playAddress(project({ playUrl: '/game/' }), { season: 'winter' })).toBe('/game/?season=winter');
    expect(playAddress(project({ playUrl: '/game/' }), { time: '21:30' })).toBe('/game/?time=21%3A30');
    for (const playUrl of [
      '',
      '/',
      '//evil.com/',
      'https://evil.com/',
      '/../',
      '/./',
      '/a/b/',
      'javascript:alert(1)',
      '/a/?x=',
      '/\\evil/',
      '/a/\n',
    ]) {
      expect(playAddress(project({ playUrl }), {})).toBeNull();
    }
  });

  it('reads only what it can use from projects.json', () => {
    for (const bad of [null, {}, { projects: null }, { projects: {} }, 'x']) expect(() => parseProjects(bad)).toThrow();
    const [read, ...rest] = parseProjects({
      projects: [
        null,
        5,
        {},
        { name: '' },
        { name: 'a', topics: null, stars: 'x', repoUrl: 'data:text/html,x', siteUrl: 'javascript:x' },
        { name: 'a' },
      ],
    });
    expect(rest).toEqual([]);
    expect(read).toEqual(project({ name: 'a' }));
    expect(parseProjects({ projects: [{ name: 'b', repoUrl: 'javascript:x' }] })[0].repoUrl).toBe('');
  });

  it('makes readable titles', () => {
    expect(projectTitle('seasonal-tic-tac-toe')).toBe('Seasonal tic tac toe');
    expect(projectTitle('graphy_server')).toBe('Graphy server');
    expect(projectTitle('SecurityCheckSample')).toBe('Security Check Sample');
    expect(projectTitle('---')).toBe('---');
  });

  it('always has a summary', () => {
    expect(projectSummary(project({ description: 'Hi' }))).toBe('Hi');
    expect(projectSummary(project({ fork: true }))).toContain('fork');
    expect(projectSummary(project({}))).toBe('No description yet.');
  });
});
