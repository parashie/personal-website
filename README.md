# personal-website

My personal website: who I am, what I've built, and a bit of life outside work.

**Live site:** https://parashie.github.io/personal-website/

## How it's built

Plain HTML, CSS, and JavaScript. No frameworks, no build step, no dependencies.

- `index.html`: all page content
- `styles.css`: styling, including light and dark themes
- `script.js`: small interactions (theme toggle, intro screen shown on the first visit, "Work / Personal" switch, Spotify "now playing")

To run it locally, serve the folder and open http://localhost:5500:

```bash
python3 -m http.server 5500
```

Opening `index.html` directly as a file also works, but the Spotify section stays hidden, because the Worker only answers requests from the live site and from port 5500.

## Spotify "now playing"

The site shows what I'm listening to on Spotify, or the last song I played. GitHub Pages can only serve static files, and the Spotify API needs secret keys, so a small Cloudflare Worker (in a separate [`now-playing`](https://github.com/parashie/now-playing) repository) keeps the secrets, calls Spotify, and returns the song as JSON. `script.js` asks the Worker every 10 seconds while the tab is visible. With JavaScript off, or if the Worker can't be reached, the section stays hidden.

## How it's checked and deployed

All changes go through a pull request; `main` is never pushed to directly.

- **Checks** ([check.yml](.github/workflows/check.yml)) run on every pull request:
  - **Validate HTML**: [html-validate](https://html-validate.org/) with the recommended rules ([.htmlvalidate.json](.htmlvalidate.json))
  - **Check links**: [lychee](https://github.com/lycheeverse/lychee) tests every link (LinkedIn is skipped because it blocks automated requests)
- **Deploy** ([deploy.yml](.github/workflows/deploy.yml)) runs on every merge to `main` and publishes `index.html`, `styles.css`, and `script.js` to GitHub Pages.
