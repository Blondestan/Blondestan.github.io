# Seasonal personal webpage

Dave's (Blondestan) public page: a low-poly 3D world that follows the season, with one landmark for each public GitHub repository. Static Angular and Three.js site on GitHub Pages. There is no server, database or login, on purpose: nothing to hack, patch or pay for.

## Commands

- `npm run data` writes a sample `public/projects.json`. `python3 scripts/build_projects.py` writes the real one.
- `npm start` serves on http://localhost:4200. Add `?season=spring|summer|autumn|winter` to see a season.
- `npm run test:py`, `npm test`, `npm run format:check` are the quick checks.
- `npm run data && npm run build && npm run e2e` runs the browser and security tests on the production build. Set `CHROMIUM_PATH` to use an installed Chromium.
- `npm run format` fixes formatting. `python3 scripts/gen_ornaments.py` redraws the scroll garlands.

## Where things are

- `content/profile.json`: text of the introduction scroll.
- `content/projects.config.json`: GitHub owner, whether to show forks, and repositories to hide.
- `src/app/season/`: which season it is. By whole months: spring starts in March, winter in December.
- `src/app/world/seasons/*.ts`: one theme per season with its home, six premade landmarks, plants and weather. To add a landmark, write a `SceneBuilder` and add it to `landmarks`.
- `src/app/world/layout.ts`: where projects stand and which landmark each gets. A newly created repository goes last, so it never moves the others.
- `src/app/world/world.ts`: rendering, camera and input. `traveller.ts`: Dave, the boat and the skis.
- `src/app/scroll/`: the parchment dialog. `src/app/project-page/`: the subpage of a project.

## Rules

- Never commit the CV, a phone number, a home address or an email address. A test checks `profile.json`.
- Text from GitHub is untrusted. Clean it in `scripts/build_projects.py` and show it only through Angular bindings, never `innerHTML`.
- Keep the content policy in `src/index.html` strict: no inline scripts and no other servers. Fonts are bundled.
- Links to projects that run on this site come only from `playAddress`. Never use `bypassSecurityTrust...`.
- Pin GitHub Actions to a commit. Give each job only the permissions it needs.
- Every bug fix comes with a test that fails without it. Do not duplicate code.
- Small commits with short messages in the imperative.
- Keep the cost low: use small models and scripts for simple work.

## Related

"Check it out" opens a repository with GitHub Pages at its own address, `/<name>/`. The others get a subpage at `/project/<name>`. The game `seasonal-tic-tac-toe` shares the palettes and fonts in `src/styles.css`; tell its repository about changes.
