# Seasonal personal webpage

Dave's (Blondestan) public page: a low-poly 3D world that follows the season, with one landmark for each public GitHub repository. Static Angular and Three.js site on GitHub Pages. There is no server, database or login, on purpose: nothing to hack, patch or pay for.

## Commands

- `npm run data` writes a sample `public/projects.json`. `python3 scripts/build_projects.py` writes the real one.
- `npm start` serves on http://localhost:4200. Add `?season=spring|summer|autumn|winter` to see a season, and `&time=21:30` to see a time of day.
- `npm run test:py`, `npm test`, `npm run format:check` are the quick checks.
- `npm run data && npm run build && npm run e2e` runs the browser and security tests on the production build. Set `CHROMIUM_PATH` to use an installed Chromium.
- `npm run format` fixes formatting. `python3 scripts/gen_ornaments.py` redraws the scroll garlands.

## Where things are

- `content/profile.json`: text of the introduction scroll, with the links to certificates and publications.
- `content/projects.config.json`: GitHub owner, whether to show forks, and repositories to hide.
- `src/app/season/`: which season it is. By whole months: spring starts in March, winter in December.
  `daylight.ts` works out the height of the sun from the clock, for about 45° north, with the length of day of the season on the screen. It asks for no location and has no imports besides `season.ts`, so other projects can copy it.
- `src/app/world/seasons/*.ts`: one theme per season with its home, six premade landmarks, plants and weather. To add a landmark, write a `SceneBuilder` and add it to `landmarks`.
- `src/app/world/layout.ts`: where projects stand and which landmark each gets. A newly created repository goes last, so it never moves the others.
- `src/app/world/world.ts`: rendering, camera and input. `traveller.ts`: Dave, the boat and the skis.
- `src/app/world/lighting.ts`: colours of day, dusk and night. By day they are exactly those of the theme. `lamps.ts`: bakes lamp light into the shapes when it first gets dark, which is much cheaper than real lights. Every `light` or `bulb` of a `Sculpt` is a lamp; use `flat` for bright things that are not.
- `src/app/scroll/`: the parchment dialog. `src/app/project-page/`: the subpage of a project.

## How a project gets listed

1. Make the repository public and give it a description. Forks and names under `exclude` stay hidden.
2. Turn on GitHub Pages for it if "Check it out" should open the project itself at `/<name>/`. Without Pages it opens a subpage at `/project/<name>`.
3. The daily run picks it up, or run "Test and deploy" under Actions to list it at once. No code changes are needed.

A project links back to `/` and may use the `season` option it gets in its address.

## Rules for this project

- Never commit the CV. A test checks `profile.json` for phone numbers and email addresses.
- Text from GitHub is untrusted. Clean it in `scripts/build_projects.py` and show it only through Angular bindings, never `innerHTML`.
- Keep the content policy in `src/index.html` strict: no inline scripts and no other servers. Fonts are bundled.
- Links to projects that run on this site come only from `playAddress`. Never use `bypassSecurityTrust...`.
- `seasonal-tic-tac-toe`, `medallion-data-pipeline` and `machine-learning-playground` copy the palettes and fonts in `src/styles.css`. Change them together. Those three also follow the visitor's hemisphere; this page always uses northern seasons.

## Dave's standing rules

The same in all four repositories. Change them together.

- One look: the season picks the scenery, the scroll and the colours. New projects get names without a season.
- Every feature gets tests, and every bug fix a test that fails without it. All of them run in CI.
- Check every change for security problems. Never commit private details such as a phone number, a home or email address, or a key.
- Before publishing a larger change, have separate agents review the code, try to break it and judge the design.
- Every push to `main` is tested and then goes live. Never skip a failing check. Pin GitHub Actions to a commit and give each job only the permissions it needs.
- Don't duplicate code. Keep it clean, and keep pages fast on a phone.
- Save cost: Python scripts for whatever can be generated, small models for simple work.
- Small commits with short messages in the imperative.
- Dave's copy is in `D:\Programiranje\PersonalWebpage`. Bring it up to date after publishing; don't ask Dave to pull.
- Keep this file short and true. Update it in the commit that changes what it describes.
