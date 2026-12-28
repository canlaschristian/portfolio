# Portfolio

Christian Canlas's portfolio: one page, told as a ride in a jeepney. Scrolling drives it. The jeepney pulls up, takes the fare from hand to hand (what I do), fills its sixteen seats (tools), drives through a town for every job, shows the projects in its windows, and stops at the last stop, where you can get in touch.

It is built with Angular 22 and three.js, and prerendered to static files, so it can be hosted anywhere that serves HTML. The design it implements is `docs/design/mockup-jeepney.html`.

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

What you are most likely to change is in `src/app/content/`:

| File            | What it holds                                                     |
| --------------- | ----------------------------------------------------------------- |
| `profile.ts`    | Name, email address, GitHub and LinkedIn links, CV file           |
| `services.ts`   | The three things under "What I do"                                |
| `tools.ts`      | The sixteen tools, one for each seat                              |
| `experience.ts` | The five jobs. They are also the towns, and the years on the road |
| `projects.ts`   | The three projects: Longhall, and two samples                     |

The ride counts on these numbers: three services, sixteen tools, five jobs, three projects. The tests fail if one of them is off, and a comment in each file says what else to change.

The rest of the text is in the section it belongs to, in the `.html` files under `src/app/sections/`. Some of it stands in more than one place, so change it everywhere at once:

- "4+ years of experience": `sections/hero/hero.html` and `layout/short-version/short-version.html`
- "Full-stack .NET developer": the same two, and `src/index.html`
- "Metro Manila, GMT+8. Available for freelance and full-time work": all of these, and `sections/contact/contact.html`

Some words are painted on the 3D models:

| File                                   | What is painted there                                      |
| -------------------------------------- | ---------------------------------------------------------- |
| `src/app/ride/jeepney/wording.ts`      | Everything on the jeepney, from the visor to the mud flaps |
| `src/app/ride/cargo/words.ts`          | The load on the roof, one word for each job                |
| `src/app/ride/projects/screens.ts`     | The pictures of the projects on the three screens          |
| `src/app/ride/projects/rain-covers.ts` | The words across the rain covers                           |
| `src/app/ride/road/arch.ts`            | The greeting over the name of each town                    |

Two things are still placeholders:

- **CV.** Put the PDF in `public/` and set `cvUrl` in `profile.ts` to its file name. Until then there is no "Download CV" link.
- **Projects.** Two of the three are samples, and the text above them says so. To replace one, change it in `projects.ts` and that text in `sections/projects/projects.html`. Then put a picture of 920 by 552 pixels into `public/`, and its name into `ride/projects/screens.ts` in place of the painted one. When the last sample goes, change "Malapit na" ("coming soon") to "Kasya pa" in all three places: on the rain covers in `ride/projects/rain-covers.ts`, and in the giant word and the text in `sections/projects/projects.html`. That text is then `<b lang="fil">Kasya pa</b> means “there’s still room”. Your project could be next.`

Three files in `public/` are pictures of the ride itself, so take them again when the jeepney changes: `jeepney-wide.webp` and `jeepney-tall.webp` stand in where there is no ride, or when it takes too long to load (their measures are in `sections/hero/parked-jeepney.ts`), and `preview.jpg` is what a chat or a post shows for a link to the page. The jeepney on the loading screen is a drawing, in `layout/loading-screen/boarding.html`. The live one takes its place, line for line as it looks from the side, so change that one with it. `longhall.webp` is a picture of Longhall, for its screen in the first window.

## How it works

The page is ordinary HTML that can be read without the ride. That is also what search engines, screen readers and old browsers get. `src/app/ride/` is fetched later, and only by a browser that can draw it.

- **The page waits for the ride.** Whoever scrolled on before it was there would never see the jeepney. So a loading screen covers everything until the ride has arrived: a jeepney takes five passengers on board, one for each fifth of it. If nothing new comes for fifteen seconds, or a file is missing, the page opens anyway, as the plain one. See `shared/hold-page.ts`, `shared/loading.ts` and `layout/loading-screen/`.
- **The loading screen turns into the first screen**, in one shot of 1.4 seconds. A light runs along the drawn jeepney and leaves the live one behind it. That one drives off, the camera goes round to its front, and the name comes up behind the road like the sun. Then the road sinks, uncovers the text, and becomes the kerb at the bottom. Scrolling, a click or a key makes it hurry. All of it hangs on one clock, in `ride/opening.ts`; `ride/show-opening.ts` brings the page to each moment of it. If the page opens anywhere else, or the letters are very large, the jeepney drives off and pulls the screen away.
- **Everything follows from the scroll position.** The same position always gives the same picture, so the ride runs backwards as well as forwards, and links, reload and the back button return to the right moment.
- **On a phone every scene takes its time.** One swipe brings the page to the next finished picture in less than half a second, and nobody would see eleven passengers get on in that. So there the picture follows the page by a timetable: `ride/timetable.ts` says how many seconds each scene takes. The ground and the text belong to the page, so they answer a swipe at once. Whoever swipes on hurries through the scenes in between, going back is faster, and a link cuts straight to its place. A mouse or a trackpad drives the ride as fast as the visitor likes. See `ride/keep-up.ts`.
- **Four classes on `<html>`** say what the page is doing: `flat` is the plain page, `loading` means that it waits for the ride behind the loading screen, `ready` that the ride is there, and `opening` that the loading screen is turning into the first screen. Windows less than 520 pixels high stay with the plain page. Where a browser enlarges all text, as phones have a setting for, that limit grows with it.
- **It rests when nothing changes.** Frames are drawn only while something moves.
- **Reduced motion** turns the ride into a few still pictures. The loading screen then fades, in a fifth of a second.
- **three.js stays at exactly 0.160.0.** The ride replaces some lines of its shaders, so a newer version may look different or not start at all. Compare every scene with the design before you update it.

While developing, `ride.to(section, through, change)` in the browser's console shows any moment: `ride.to(3, 0.5)` is half way through Experience. Sections count from 0. `ride.opening(700)` shows the opening after 700 milliseconds; wait until the page has been open for three seconds, because then the time limit of the real one has passed.

## Where things are

| Path                | What is there                                                               |
| ------------------- | --------------------------------------------------------------------------- |
| `src/styles.css`    | The global styles, from `src/styles/`: fonts, colours, shared pieces, print |
| `src/app/sections/` | One folder per section of the page                                          |
| `src/app/layout/`   | The menu with its cord, the short version, and the loading screen           |
| `src/app/shared/`   | What several parts use: links and history, sizes of the giant words, sounds |
| `src/app/ride/`     | The ride, see below                                                         |
| `src/testing/`      | Stand-ins for browser features the test environment lacks                   |
| `public/`           | Files served as they are: favicon, pictures, and the CV once it exists      |

In `src/app/ride/`, start reading at `start.ts`, `engine.ts` and `scenery.ts`:

| Path                                    | What is there                                                    |
| --------------------------------------- | ---------------------------------------------------------------- |
| `layout.ts`, `route.ts`, `cameras.ts`   | From the scroll position to the place on the road and the camera |
| `keep-up.ts`, `timetable.ts`            | How the picture follows the page, and its pace on a phone        |
| `opening.ts`, `show-opening.ts`         | How the loading screen turns into the first screen               |
| `jeepney/`                              | The model of the jeepney and its painted boards                  |
| `people/`                               | The passengers, the driver, and those who wait along the road    |
| `cargo/`, `fare/`, `road/`, `projects/` | The load, the coin, the five towns, the windows with the screens |
| `studio/`                               | Light, shadows, reflections and sharpness                        |

## Deploying

The site is published with GitHub Pages at https://canlaschristian.github.io/portfolio/. Every push to `main` starts `.github/workflows/deploy.yml`, which runs the tests, builds the site and publishes it. Progress shows under the repository's Actions tab, where the workflow can also be started by hand.

To host it somewhere else: `npm run build` writes a complete static site to `dist/portfolio/browser`. Upload that folder to any static host. The page is prerendered, so its content is in the HTML before any JavaScript runs.

If the site will sit in a sub-folder instead of at the root of a domain (say `https://example.com/portfolio/`), build it with both of these options. The second one is for the addresses of the fonts:

```
npm run build -- --base-href /portfolio/ --deploy-url /portfolio/
```

The addresses for link previews in `src/index.html` are whole ones, so change them when the site moves.

## Accessibility

`npm test` runs axe over the whole page for names, roles, ARIA use and heading order. Colour contrast cannot be judged there, because the test environment does no painting: check it in a browser with Lighthouse or the axe DevTools extension.

## Credits

- Fonts: Geist, Big Shoulders Display and Sansita Swashed (SIL Open Font License), bundled through Fontsource.
- 3D: three.js (MIT). The jeepney, the people and everything around them are made in code; there are no model files.
- The car in the picture of [Longhall](https://longhall.dev): [BMW M3 E30](https://sketchfab.com/3d-models/ac3c7013434e403e8faff87948caf422) by Martin Trafas, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), with [changes](https://longhall.dev/credits).
