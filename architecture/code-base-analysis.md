# Code Base Analysis: `app/`

> **Note (2026-12-17):** this analysis is a snapshot of v1 from 2026-11-29. Since then the app
> saves to Supabase instead of localStorage (Lab 6) and reads Gonzaga's real course data from CSV
> files (PR #15). For the system as it is now, see [`diagram.md`](diagram.md) and
> [`data-flow.md`](data-flow.md).

A tour of the "My Schedule" app's code, written for someone learning how web apps are put together.
Snapshot taken 2026-11-29.

## The big picture first

A web app has up to three places where code can live:

- **The browser** (the "client"): code that runs on the user's own computer, inside Chrome or Safari.
  It draws the screen and reacts to clicks and typing.
- **The server**: code that runs on a computer you control (here, Vercel). It can keep secrets,
  talk to a database, and do work before the page reaches the user.
- **Configuration**: files that run no app logic. They tell the tools (Next.js, TypeScript,
  Tailwind, the test runner) how to behave.

This app, v1, is almost entirely browser code. It has **no backend yet**: no database, no sign-in,
no API routes (an API route is a server address the browser can call for data). Everything the
student types is saved in the browser's `localStorage`, a small storage area built into every
browser that keeps data between visits on that one computer. Supabase, the planned database, has
not been added yet.

## 1. Every directory and its purpose

```
app/
├── public/                    Static files served as-is (images, icons)
├── src/                       All the code you write
│   ├── app/                   Pages: each folder is a web address (URL)
│   │   ├── results/           The /results page (the weekly calendar of schedules)
│   │   └── setup/             The /setup page (the five-step setup wizard)
│   ├── components/            Reusable building blocks of the screen
│   │   ├── results/           Pieces of the results page (calendar, sidebar, popups)
│   │   └── wizard/            Pieces of the setup wizard (one file per step)
│   ├── data/                  Sample course catalog and program requirements
│   ├── lib/                   The "brains": pure logic with no screen code
│   └── state/                 Remembers the student's answers and saves them
├── node_modules/              Downloaded libraries (not your code, not counted)
└── .next/                     Build output Next.js makes for you (not counted)
```

| Directory | Purpose |
|---|---|
| `app/` (root) | Holds the configuration files and the `README.md`. |
| `public/` | Files the browser can download directly, like `next.svg`. These are the starter logos from the Next.js template. |
| `src/` | All of the app's own code. |
| `src/app/` | **Routing.** In Next.js's "App Router", the folder structure *is* the list of web addresses. `src/app/page.tsx` is the home page (`/`), `src/app/setup/page.tsx` is `/setup`, and `src/app/results/page.tsx` is `/results`. `layout.tsx` is the frame (header, fonts) wrapped around every page, and `globals.css` holds styles for the whole site. |
| `src/app/setup/` | The setup wizard page. It walks the student through year, program, courses taken, next term, and time limits. |
| `src/app/results/` | The results page. It shows every schedule that fits, one at a time, on a weekly calendar. |
| `src/components/` | **Components** are reusable pieces of user interface (UI), written in React. `AppHeader.tsx` is the top bar shown on every page. |
| `src/components/results/` | Pieces used on the results page: `WeekCalendar`, `Sidebar`, `SummaryBar`, `SectionPanel` (swapping sections), `FavoritesList`, `NoFit` (shown when nothing fits), and pop-up dialogs. |
| `src/components/wizard/` | One component per setup step (`YearStep`, `ProgramStep`, `ChecklistStep`, `NextTermStep`, `LimitsStep`), plus `steps.tsx` (the list and order of steps) and the problem-message dialogs. |
| `src/data/` | Sample data that stands in for a real database: `program.ts` (majors and requirements) and `sections.ts` (Spring 2027 class sections). The README notes it is made up for testing. |
| `src/lib/` | **Business logic**, meaning the rules of the system with no screen code mixed in. `scheduler.ts` builds every schedule that fits, `requirements.ts` works out what the student still needs, `limits.ts` checks time limits, `swap.ts` handles swapping sections, `time.ts` does time math, and `types.ts` defines the shapes of the data (what a `Section` or `StudentProfile` looks like). Keeping logic here makes it easy to test. |
| `src/state/` | **State** is the data the app is remembering right now. `appData.ts` defines what gets saved and how it is read from and written to `localStorage`. `store.ts` keeps one shared copy that every page can use. |

**Test files.** Any file ending in `.test.ts` or `.test.tsx` sits next to the file it checks
(for example, `scheduler.test.ts` beside `scheduler.ts`). Vitest finds and runs them with `npm test`.

## 2. Browser, server, or configuration?

### How Next.js decides

In Next.js, a component runs on the **server by default**. Putting `"use client"` on a file's first
line marks it as browser code, and everything that file imports comes along to the browser too.
One wrinkle: Next.js also runs client components once on the server to produce the first HTML
(called **pre-rendering**), so the page appears fast. After that, the browser takes over. So
"browser code" here means code whose real job happens in the browser.

### Runs in the browser

These files start with `"use client"` because they respond to clicks, use React hooks such as
`useState` (a way for a component to remember a value), or touch `localStorage`, which exists only
in the browser.

- **Pages:** `src/app/page.tsx`, `src/app/setup/page.tsx`, `src/app/results/page.tsx`
- **Components:** `AppHeader.tsx`, every file in `components/results/` and `components/wizard/`
- **State:** `src/state/store.ts`

These files have no `"use client"` line, but they are only imported by browser files, so they also
end up running in the browser:

- `components/results/SummaryBar.tsx`, `components/results/WeekCalendar.tsx`,
  `components/wizard/nextTermChecks.ts`
- Everything in `src/lib/` and `src/data/`, plus `src/state/appData.ts`

The `lib` and `data` files are **shared code**: plain TypeScript that would work on either side.
If you later add server code, it could import the same `scheduler.ts` without changes.

### Runs on the server

- `src/app/layout.tsx`: the only **Server Component** (a component that runs only on the server).
  It sets the page title, loads the Geist fonts, and wraps every page with `AppHeader`. The browser
  receives its finished HTML, not its code.

That is all. There are no API routes, no database calls, and no secrets (`process.env` is never
used). When you add Supabase, the code that reads and writes the database, and anything using a
secret key, will be new server code.

### Runs only on your computer (tests)

The 22 `.test.ts` / `.test.tsx` files run in Node.js when you type `npm test`. They use `jsdom`,
a fake browser, so they can check components without opening Chrome. They are never sent to users.

### Configuration

| File | What it configures |
|---|---|
| `package.json` | The project's ID card: its libraries ("dependencies") and its commands (`npm run dev`, `npm test`, and so on). |
| `package-lock.json` | Generated by npm. Records the exact version of every library so everyone installs the same ones. Never edit it by hand. |
| `next.config.ts` | Settings for Next.js. |
| `tsconfig.json` | Settings for TypeScript, including the `@/` shortcut that means `src/`. |
| `next-env.d.ts` | Generated by Next.js. Tells TypeScript about Next.js's types. |
| `tsconfig.tsbuildinfo` | Generated cache that makes type-checking faster. Git ignores it. |
| `postcss.config.mjs` | Turns on Tailwind CSS (a styling tool where you style things with class names like `text-lg`). |
| `eslint.config.mjs` | Settings for ESLint, which flags likely mistakes and style problems. |
| `vitest.config.mts` | Settings for the Vitest test runner. |
| `.gitignore` | Lists files Git should not save, such as `node_modules/` and `.env*` (secret files). |
| `README.md`, `AGENTS.md` | Notes for people and AI tools. `AGENTS.md` is written by `next dev` and warns that this Next.js version differs from older ones. |

## 3. Total lines of code

Counted with `wc -l`, excluding `node_modules/` and `.next/`.

| Category | Lines |
|---|---:|
| App code (non-test `.ts` / `.tsx`) | 3,159 |
| Tests (`.test.ts` / `.test.tsx`) | 2,721 |
| CSS (`globals.css`) | 27 |
| **Code you wrote, total** | **5,907** |
| Configuration (excluding the lock file) | 164 |
| Docs (`README.md`, `AGENTS.md`) | 60 |
| `package-lock.json` (generated, not really "code") | 8,491 |

Where the app code lives:

| Folder | App code | Tests |
|---|---:|---:|
| `src/app/` (pages and layout) | 276 | 1,236 |
| `src/components/` (`AppHeader`) | 27 | 0 |
| `src/components/results/` | 872 | 161 |
| `src/components/wizard/` | 895 | 0 |
| `src/lib/` | 732 | 1,049 |
| `src/state/` | 188 | 138 |
| `src/data/` | 169 | 137 |

### What the numbers tell you

- **Almost half the code is tests** (2,721 of 5,880 TypeScript lines). That is a healthy ratio.
- **`src/lib/` has more test lines than code** (1,049 vs. 732). Pure logic is the easiest thing to
  test, which is one reason to keep it separate from the screen.
- **`components/wizard/` has no test files of its own** (895 lines). Some of it gets checked
  through `src/app/setup/page.test.tsx`, but it is the largest folder without direct tests.
- **The lock file is bigger than everything else combined.** That is normal and is why it is left
  out of "code you wrote".

## How a click travels through this app

1. The student opens `/setup`. Next.js serves `src/app/setup/page.tsx` inside `layout.tsx`.
2. A wizard step (for example `components/wizard/YearStep.tsx`) shows the form in the browser.
3. On "Next", the step's answers are checked by `lib/setupChecks.ts` and stored through
   `state/store.ts`, which saves them to `localStorage`.
4. On `/results`, the page reads the saved answers, asks `lib/scheduler.ts` to build every schedule
   that fits using the sections in `data/sections.ts`, and draws them with `WeekCalendar.tsx`.

Every step happens in the browser. Once Supabase is added, step 3 would also send the data to a
database through server code, so it could follow the student to another device.
