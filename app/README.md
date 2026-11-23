# My Schedule (v1)

A class schedule builder for college students. A five-step setup collects year, graduation term, program, courses already taken, next term's courses and credit target, and time limits. The app then builds every schedule that fits, ranks them by preference, and shows them one at a time on a weekly calendar. On the results screen the student can swap sections (with alerts for overlaps and broken limits), make quick edits from the left sidebar, and star schedules to keep them in Favorites.

- What it should do: [`../specs/v1-spec.md`](../specs/v1-spec.md) and [`../specs/user-stories.md`](../specs/user-stories.md)
- Task plan and progress: [`../specs/v1-tasks.md`](../specs/v1-tasks.md)

Built with Next.js (App Router), TypeScript, and Tailwind CSS, with tests in Vitest. v1 has no backend: everything the student enters is saved in the browser's localStorage. The program requirements and Spring 2027 sections are sample data in `src/data/`, made up for testing.

## Run it

Needs Node.js 20.9 or newer.

```bash
cd app
npm install
npm run dev
```

Then open http://localhost:3000 (or the live app at https://bruno-systems.vercel.app). A new visitor goes to `/setup`, and a student who has finished setup goes to `/results`.

## Commands

| Command | What it does |
|---|---|
| `npm run dev` | Starts the app at http://localhost:3000 and reloads it as you edit |
| `npm test` | Runs every test once (`npm run test:watch` keeps re-running as you edit) |
| `npm run typecheck` | Checks the TypeScript types |
| `npm run lint` | Checks code style with ESLint |
| `npm run build` | Builds the production version, the same build Vercel runs |
| `npm start` | Serves the production build (run `npm run build` first) |

## Where things are

| Path | What's there |
|---|---|
| `src/app/setup/` | The five-step setup wizard (`/setup`) |
| `src/app/results/` | The results screen with the calendar (`/results`) |
| `src/app/state/` | A testing page that shows the saved data (`/state`, linked in the footer) |
| `src/components/wizard/` | One form per setup step, plus the step list and checks |
| `src/components/results/` | Calendar, schedule arrows, section panel and swap alerts, sidebar and its pop-ups, favorites, summary bar, and the "No schedule fits" box |
| `src/lib/` | Plain logic with tests next to each file: times, terms, requirements, limits, schedule building and ranking, swaps, favorites |
| `src/data/` | The sample program requirements and Spring 2027 sections |
| `src/state/` | Saving and loading the student's data in localStorage |

## Deploy on Vercel

1. In Vercel, choose **Add New → Project** and import this GitHub repository.
2. Set **Root Directory** to `app`. Vercel then detects Next.js and fills in the build settings.
3. Leave the environment variables empty, since v1 needs none, and click **Deploy**.

After that, every push to `main` redeploys the app.
