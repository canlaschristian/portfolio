# Portfolio

Christian Canlas's one-page portfolio: hero, about, services, selected work, experience, stack and contact.

It is built with Angular 22 and prerendered to static files, so it can be hosted anywhere that serves HTML. The design it implements is `docs/design/mockup-landing-v2.html`.

## Commands

Needs Node.js 22 (22.22.3 or newer), 24 (24.15 or newer) or 26 and up.

| Command                    | What it does                                                         |
| -------------------------- | -------------------------------------------------------------------- |
| `npm install`              | Installs the dependencies                                            |
| `npm start`                | Dev server at http://localhost:4200, reloads on save                 |
| `npm test`                 | Unit tests, re-run on save (`npm test -- --watch=false` for one run) |
| `npm run build`            | Production build into `dist/portfolio/browser`                       |
| `npx prettier --write src` | Formats the code                                                     |

## Editing the content

Most text and links live in `src/app/content/`:

| File            | What it holds                                             |
| --------------- | --------------------------------------------------------- |
| `profile.ts`    | Name, email, location, GitHub and LinkedIn links, CV file |
| `about.ts`      | The About paragraph and the four "How I work" tiles       |
| `services.ts`   | The three "What I build" cards                            |
| `projects.ts`   | The project cards                                         |
| `experience.ts` | Employers, roles, dates and bullet points                 |
| `stack.ts`      | Skill chips and the logos in the orbit                    |

The rest is in the section it belongs to, under `src/app/sections/`: each section's heading is in its `.html` file, and the hero's wording, typed roles and code snippet are in `hero/`. The figures in `about/about.html` ("3+" years, "2021") and the line "Five roles, each a step up." in `experience/experience.html` are plain text, so update them when the experience changes.

Two things are still placeholders:

- **CV.** Put the PDF in `public/` and set `cvUrl` in `profile.ts` to its file name. Until then the "Download CV" links do nothing.
- **Projects.** The three cards are samples. Replace them in `projects.ts`, drop `sample: true`, and give a card a `url` to make it clickable.

## Where things are

| Path                | What is there                                                       |
| ------------------- | ------------------------------------------------------------------- |
| `src/styles.css`    | Colours, fonts, text sizes and styles shared by several sections    |
| `src/app/sections/` | One folder per section of the page                                  |
| `src/app/layout/`   | Navigation bar and footer                                           |
| `src/app/shared/`   | Behaviour used in more than one place (scroll reveal, toast, ...)   |
| `src/testing/`      | Stand-ins for browser features the test environment lacks           |
| `public/`           | Files served as they are: favicon, logos, and the CV once it exists |

## Deploying

The site is published with GitHub Pages at https://canlaschristian.github.io/portfolio/. Every push to `main` starts `.github/workflows/deploy.yml`, which runs the tests, builds the site and publishes it. Progress shows under the repository's Actions tab, where the workflow can also be started by hand.

To host it somewhere else: `npm run build` writes a complete static site to `dist/portfolio/browser`. Upload that folder to any static host. The page is prerendered, so its content is in the HTML before any JavaScript runs.

If the site will sit in a sub-folder instead of at the root of a domain (say `https://example.com/portfolio/`), build it with `npm run build -- --base-href /portfolio/`.

## Accessibility

`npm test` runs axe over the whole page for names, roles, ARIA use and heading order. Colour contrast cannot be judged there, because the test environment does no painting: check it in a browser with Lighthouse or the axe DevTools extension.

## Credits

- Fonts: Geist and Geist Mono (SIL Open Font License), bundled through Fontsource.
- Logos in `public/icons/`: Devicon (MIT) and Simple Icons (CC0). The logos remain trademarks of their owners.
