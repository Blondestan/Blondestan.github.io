# blondestan.github.io

My personal page as a small 3D world that follows the seasons. Walk through spring and autumn, sail between islands in summer and ski in winter. Every public repository has its own landmark.

Built with Angular, Three.js and a few Python scripts, and published on GitHub Pages.

## Run it

You need Node 22.22.3 or newer and Python 3.

```
npm ci
npm run data
npm start
```

Open http://localhost:4200/?season=summer&time=21:30, or any other season and time. Without them the page follows the date and the clock.

## Publish it

Every push to `main` runs the tests and then publishes the site. A new public repository appears after the daily run, or at once with "Run workflow" under Actions.

To turn publishing on:

1. Make this repository public (Settings, General, Danger Zone).
2. Set Settings, Pages, Source to "GitHub Actions".
3. Run the "Test and deploy" workflow, or push to `main`.

GitHub pauses the daily run after 60 days without a commit; it can be turned on again under Actions.

## Add a project

Make a repository public and give it a description. To let "Check it out" open it directly, turn on GitHub Pages for it. Forks are not shown. To hide another repository, add its name to `exclude` in `content/projects.config.json`.
