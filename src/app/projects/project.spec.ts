import { Project, playAddress, projectSummary, projectTitle } from './project';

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
  it('frames only a folder on this site', () => {
    expect(playAddress(project({ playUrl: '/game/' }), 'winter')).toBe('/game/?season=winter');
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
      expect(playAddress(project({ playUrl }), 'winter')).toBeNull();
    }
  });

  it('makes readable titles', () => {
    expect(projectTitle('seasonal-tic-tac-toe')).toBe('Seasonal tic tac toe');
    expect(projectTitle('graphy_server')).toBe('Graphy server');
    expect(projectTitle('---')).toBe('---');
  });

  it('always has a summary', () => {
    expect(projectSummary(project({ description: 'Hi' }))).toBe('Hi');
    expect(projectSummary(project({ fork: true }))).toContain('fork');
    expect(projectSummary(project({}))).toBe('No description yet.');
  });
});
