# personal-website

My personal website: who I am, what I've built, and a bit of life outside work.

**Live site:** https://parashie.github.io/personal-website/

## How it's built

Plain HTML, CSS, and JavaScript. No frameworks, no build step, no dependencies.

- `index.html`: all page content
- `styles.css`: styling, including light and dark themes
- `script.js`: small interactions (theme toggle, intro screen, "work me / real me" switch)

To run it locally, open `index.html` in a browser.

## How it's checked and deployed

All changes go through a pull request; `main` is never pushed to directly.

- **Checks** ([check.yml](.github/workflows/check.yml)) run on every pull request:
  - **Validate HTML**: [html-validate](https://html-validate.org/) with the recommended rules ([.htmlvalidate.json](.htmlvalidate.json))
  - **Check links**: [lychee](https://github.com/lycheeverse/lychee) tests every link (LinkedIn is skipped because it blocks automated requests)
- **Deploy** ([deploy.yml](.github/workflows/deploy.yml)) runs on every merge to `main` and publishes `index.html`, `styles.css`, and `script.js` to GitHub Pages.
