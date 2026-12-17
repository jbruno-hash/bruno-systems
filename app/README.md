# My Schedule (v1)

A class schedule builder for college students. A five-step setup collects year, graduation term, program, courses already taken, next term's courses and credit target, and time limits. The app then builds every schedule that fits, ranks them by preference, and shows them one at a time on a weekly calendar. On the results screen the student can swap sections (with alerts for overlaps and broken limits), make quick edits from the left sidebar, and star schedules to keep them in Favorites.

- What it should do: [`../specs/v1-spec.md`](../specs/v1-spec.md) and [`../specs/user-stories.md`](../specs/user-stories.md)
- Task plan and progress: [`../specs/v1-tasks.md`](../specs/v1-tasks.md)

Built with Next.js (App Router), TypeScript, and Tailwind CSS, with tests in Vitest. Students sign in with Supabase, and everything they enter is saved to their account in Supabase's database, protected by Row Level Security (see [`../specs/accounts-spec.md`](../specs/accounts-spec.md)). Server routes load the course data, call Claude for the AI limits helper, and fetch holidays. Courses, class times and School of Business requirements are Gonzaga's real data for Spring 2027 (see "Course data" below).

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
| `npm run check-data` | Reads and checks the CSV files in `data/gonzaga_business_data` and prints a summary |
| `npm run build` | Builds the production version, the same build Vercel runs |
| `npm start` | Serves the production build (run `npm run build` first) |

## Where things are

| Path | What's there |
|---|---|
| `src/app/setup/` | The five-step setup wizard (`/setup`) |
| `src/app/results/` | The results screen with the calendar (`/results`) |
| `src/components/wizard/` | One form per setup step, plus the step list and checks |
| `src/components/results/` | Calendar, schedule arrows, section panel and swap alerts, sidebar and its pop-ups, favorites, summary bar, and the "No schedule fits" box |
| `src/lib/` | Plain logic with tests next to each file: times, terms, requirements, limits, schedule building and ranking, swaps, favorites |
| `data/gonzaga_business_data/` | The course data as CSV files: the source of truth (its `README.md` explains every column) |
| `src/data/` | Loading and checking those CSV files, and the catalog the app reads (indexed by course code) |
| `src/test/` | Test setup: a small sample catalog in the same CSV format, and a helper to load the real files |
| `src/state/` | The shared store, and saving and loading the student's data in Supabase (`remote.ts`) |

## Course data

The app reads six CSV files from `data/gonzaga_business_data/`: `programs.csv`, `requirements.csv`,
`courses.csv`, `course_equivalents.csv`, `rules.csv` and `sections_spring2027.csv`. The server reads
and checks them once (`src/data/loadFromDisk.ts`, served at `/api/catalog`); the browser downloads
them once per visit. If a requirement or section names a course code that isn't in `courses.csv`,
loading stops with a list of the problems instead of showing half-right data.

To use a newer sections file with the same columns: replace `sections_spring2027.csv` (or change
`SECTIONS_FILE` and `SECTIONS_TERM` in `src/data/sectionsLoader.ts`), run `npm run check-data`, then
`npm test`. Nothing else needs to change.

Requirements cover the School of Business only. The `verify_status` column in `programs.csv` is
loaded but not shown; instead the Program step says the requirements are from the 2026–27 catalog and
to confirm the plan with an advisor. There's no seat or enrollment data on purpose: this is a planning tool.

## Deploy on Vercel

1. In Vercel, choose **Add New → Project** and import this GitHub repository.
2. Set **Root Directory** to `app`. Vercel then detects Next.js and fills in the build settings.
3. Add the environment variables, with the same names and values as in `app/.env.local`: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `ANTHROPIC_API_KEY` and `ANTHROPIC_MODEL`. Then click **Deploy**.

After that, every push to `main` redeploys the app.
