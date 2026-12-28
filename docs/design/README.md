# Portfolio design

**The site is built from the jeepney ride, `mockup-jeepney.html`, described at the end of this file.** What comes before it is history: the earlier directions, and what was decided for them.

---

# First direction: light editorial page (`mockup.html`)

Open `mockup.html` in a browser to see the current design. It's a single file and needs an internet connection for the skill logos and smooth-scroll library.

## Purpose
- **Recruiters / hiring managers** (linked from job applications): skim role, stack, experience, download resume.
- **Freelance clients**: see what I build and get in touch. Target work: .NET, Angular, React.
- Keep text minimal; modern look.

## Decided
- **Style:** light editorial (off-white, serif headlines, orange accent) with a dark mode toggle.
- **Sections:** Hero → Services → Experience → Skills → Projects → Contact.
- **Hero:** headline, "Work with me" + "Download resume" buttons, availability badge, photo.
- **Services:** APIs & backends · Web apps · Full-stack delivery.
- **Experience:** one line per role; Global-health ended Sep 2026.
- **Skills:** two-row logo carousel: "Languages & frameworks" / "Databases & tools". No VS Code / Visual Studio.
- **Projects:** four generic placeholder cards marked "Sample", to be replaced with real work.
- **Contact:** email, LinkedIn, GitHub, resume + short form with "freelance / full-time" dropdown. No phone number.
- **Motion** (inspired by inacionakiti.com, not copied): loading counter, word-by-word headline reveal, scroll reveals, smooth scroll, custom cursor, magnetic buttons, code-scramble hover, hide-on-scroll nav, film grain. Respects reduced-motion settings.

## Still open
- Which motion effects to keep or drop.
- Headline wording ("I build web apps that hold up in production." is a placeholder).
- Keep React / TypeScript in skills before they're on the resume?
- "Metro Manila" vs "Mandaluyong City".
- Real photo, or drop the photo slot.
- How it gets built and hosted (framework, domain, contact form backend).

---

# Variant: experience-led page (`mockup-experience.html`)

Same look, dark mode and motion as `mockup.html`, but the work history is the showcase instead of sample projects.

- **Hero:** "From reviewing apps to *building* them." Your path from Accenture app reviews to full-stack development, plus three stats: 2021 · 5 roles at 4 companies · 3+ years full-stack.
- **Journey:** on desktop, scrolling moves sideways through one card per role (2021 → 2025). A big year counter and a timeline rail track your place. It ends on a "Next chapter: your team, or your project" card with the call to action. On phones it becomes a simple vertical list.
- **Strengths:** six tiles (Full-stack .NET, Mobile, Quality-minded, Client-facing, Agile, AI-assisted), each tagged with the roles it came from.
- **Toolbox:** the same two-row logo carousel.
- **Contact:** big "Let's build what's next." with the email, a copy button, LinkedIn, GitHub and resume.
- No projects section. The experience cards stand in for it.

Wording to confirm: the "Promoted" tag on the iRely Application Developer card, "5 roles at 4 companies" (counts B3Advisors as one), and the sample prompts in the AI tile's terminal.

---

# New direction: dark "developer" landing page (`mockup-landing.html`)

A fresh start. It doesn't follow the earlier choices above (light editorial style, dark-mode toggle, logo carousel, motion set). Only the resume facts and the two audiences carry over.

- **Look:** dark only, electric-lime accent. Space Grotesk headlines, Inter body text, JetBrains Mono for small labels (Google Fonts).
- **Hero:** big name, then a typing line that cycles Full-stack developer → .NET developer → Angular developer → React developer (tech word in lime). Every phrase fits on one line on phones. With reduced motion it shows "Full-stack .NET developer" instead. A C# code window types out a `Developer` object, then shows "Build succeeded". The background dot grid lights up and ripples around the cursor, and the code window tilts with it.
- **Services:** Backend & APIs · Web apps · End-to-end delivery. Cards get a spinning lime border on hover.
- **Work:** three placeholder projects marked "Sample", each drawn as a small UI picture (dashboard, booking calendar, mobile app), with no screenshots needed. Swap in real projects later.
- **Experience:** one tab per company, with a sliding lime marker. iRely shows both roles (Junior → Application Developer).
- **Stack:** grouped skill chips (Backend / Frontend / Data & tools) next to an orbit of logos with .NET in the centre. Hovering a chip lights up its logo.
- **Contact:** "Have a project or a role in mind? Let's talk." Email button, copy-email button, LinkedIn, GitHub, CV. The footer shows the local time in Manila.
- **Scrolling:** on desktop (mouse or trackpad) each scroll glides to the next section, and every section fills the screen with its content centred. Work is taller than the screen, so it scrolls freely and then moves on. This only switches on when every section fits the screen; on short laptop windows the page scrolls normally. Phones and tablets scroll normally too (every section is taller than the screen there), with tighter gaps between sections.
- No photo, no contact form, no phone number.

To confirm: the playful lines (`OpenToWork = true`, `BuildAsync(yourIdea)`), React shown alongside .NET and Angular, and "3+ years" (counted from Mar 2023).

---

# The one that is built: the jeepney ride (`mockup-jeepney.html`)

Another fresh start, with an idea of its own: the page is a ride in a jeepney, drawn live in 3D, and scrolling drives it. The mockup is a single file and needs an internet connection for the fonts.

- **Look:** one flat, bright colour for every section, and giant words that fill the screen like the lettering on a jeepney. Big Shoulders Display for words and headings, Sansita Swashed for the names painted on the jeepney, Geist for the text.
- **First screen:** the jeepney drives in and parks in front of the name. Drag it to turn it, click it to sound the horn.
- **What I do:** the roof lifts off. The fare goes from hand to hand to the driver, and the change comes back: app, API, database, and back again.
- **Tools:** passengers fill the sixteen seats, one for each tool.
- **Experience:** one road through five towns, one for each job, with the employer's name on the arch and the year on the ground. Every job adds a piece to the load on the roof.
- **Projects:** three windows with a screen in each, behind rain covers that roll up. The projects are samples.
- **Contact:** the last stop, at night. The brake lights glow when you point at "Email me".
- **The cord:** it hangs from the menu, like the one in a real jeepney. Pull it, and the jeepney stops at the last stop.
- **Filipino phrases** open the sections, each with its meaning in English.
- **Without 3D, in a low window or on paper:** the same text as a plain page, or the short version on one sheet. With reduced motion: still pictures instead of a ride.
- No photo, no contact form, no phone number.

The site has moved on from the mockup in six places: a loading screen, on which a jeepney takes passengers on board, covers the page until the ride is there and then turns into it, the first screen has one paragraph under the heading instead of two, it says "4+ years of experience" instead of "3+ years", a button at the last stop leads back to the top, the second job at iRely says "promoted from junior" instead of "up from junior after 18 months", and the first window shows a real project, Longhall, in place of the client booking portal.

To confirm: "Welcome to" above the employers' names, and the two jokes painted on the jeepney ("FOR HIRE" and "Katas ng .NET").
