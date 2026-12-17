# Architecture Diagrams: My Schedule

The system as it is today: Supabase sign-in and storage (Lab 6), the AI limits helper, the holidays API, and Gonzaga's real course data (PR #15). Snapshot taken 2026-12-17.
The first version (2026-11-29, before the database) is in git history. How the student's data moves is traced step by step in [`data-flow.md`](data-flow.md).

These diagrams use **Mermaid**, a way of writing diagrams as text. GitHub draws them automatically.
In VS Code, install the "Markdown Preview Mermaid Support" extension, then press `Ctrl+Shift+V`.

**How to read them**

- Boxes grouped together run in the same place (your laptop, GitHub, Vercel, the browser, Supabase, outside services).
- A cylinder is a place where data is **stored**.
- Solid arrows happen while someone is using the app. Dotted arrows happen only when you
  **deploy**, meaning you publish a new version.
- Numbers show the order things happen in.
- Pink boxes hold **secrets** (keys that must never be committed or sent to the browser).

---

## Diagram 1: the system today

```mermaid
flowchart LR
    subgraph DEV["Your laptop"]
        code["app/ source code<br/>+ data/gonzaga_business_data/*.csv"]
        env[".env.local<br/>Supabase URL + publishable key<br/>Anthropic key + model<br/>(git-ignored)"]
    end

    subgraph GH["GitHub"]
        repo["Repo: main + branches"]
        ci["GitHub Actions<br/>npm test on every push and PR"]
    end

    subgraph VERCEL["Vercel (hosting)"]
        build["Build step<br/>next build<br/>(CSV files shipped with /api/catalog)"]
        cdn["Edge network<br/>HTML, JS, CSS"]
        venv["Environment variables<br/>same names as .env.local"]
        subgraph ROUTES["Next.js server routes"]
            catalog["GET /api/catalog<br/>reads + checks the 6 CSV files<br/>once per server start"]
            ai["POST /api/parse-limits<br/>AI limits helper"]
            hol["GET /api/holidays?year=<br/>5-second timeout"]
        end
        csv[("CSV files<br/>3,891 courses, 2,206 sections,<br/>programs, requirements,<br/>equivalents, rules")]
    end

    subgraph BROWSER["Student's browser"]
        gate["AuthGate + SignInForm<br/>sign-in before any page"]
        ui["Pages: /setup wizard, /results<br/>components/wizard, components/results"]
        store["state/store.ts<br/>AppData in memory<br/>updateData() saves changes"]
        cat["data/catalog.ts<br/>catalog indexed by<br/>course code and CRN"]
        logic["lib/: requirements, prerequisites,<br/>scheduler, ranking, swaps"]
        ls[("localStorage<br/>hand-added courses +<br/>Supabase session")]
    end

    subgraph SUPA["Supabase"]
        auth["Supabase Auth<br/>email + password"]
        db[("Postgres<br/>15 tables, RLS on every table:<br/>user_id = auth.uid()")]
    end

    subgraph EXT["Outside services"]
        claude["Claude API (Anthropic)<br/>model from ANTHROPIC_MODEL"]
        nager["Nager.Date<br/>US public holidays"]
    end

    code -. "1. git push" .-> repo
    repo -. "2. runs tests" .-> ci
    repo -. "3. deploy (main = live,<br/>branches = previews)" .-> build
    build -. "4. finished files" .-> cdn
    env -. "copied by hand<br/>(never committed)" .-> venv
    venv -. "read at run time" .-> ai

    ui -- "5. GET page" --> cdn
    cdn -- "6. HTML + JS" --> ui
    gate -- "7. sign in" --> auth
    auth -- "8. session token" --> gate
    store -- "9. GET /api/catalog (once per visit)" --> catalog
    catalog -- "reads" --> csv
    catalog -- "10. catalog JSON (~156 KB gzipped)" --> cat
    store -- "11. select own rows + token" --> db
    db -- "12. only rows RLS allows" --> store
    ui -- "13. student edits: updateData()" --> store
    store -- "14. insert / update / delete<br/>(changed parts only)" --> db
    store -- "hand-added courses" --> ls
    ui -- "15. picks + limits" --> logic
    cat -- "sections, requirements" --> logic
    logic -- "16. ranked schedules" --> ui
    ui -- "17. POST text" --> ai
    ai -- "18. prompt + schema<br/>(API key stays here)" --> claude
    claude -- "19. limits as JSON" --> ai
    ai -- "20. checked limits" --> ui
    ui -- "21. GET /api/holidays?year=2027" --> hol
    hol -- "22. GET PublicHolidays/2027/US" --> nager
    nager -- "23. holidays" --> hol
    hol -- "24. date + name only" --> ui

    classDef storage fill:#fff4d6,stroke:#b8860b,color:#000
    classDef external fill:#eef,stroke:#669,color:#000
    classDef secret fill:#fde,stroke:#a36,color:#000
    class ls,db,csv storage
    class claude,nager,auth external
    class env,venv secret
```

### What this diagram shows

- **Three server routes, all in `app/src/app/api/`.** They're the only server code that runs while a student uses the app.
  - **`/api/catalog`** reads the CSV files in `app/data/gonzaga_business_data/`, checks them, and keeps the result in memory. If a requirement or section names an unknown course, it answers 500 with the list of problems instead of half-right data.
  - **`/api/parse-limits`** holds the Anthropic API key and is the only place Claude is called (AI-7 in [specs/ai-feature.md](../specs/ai-feature.md)). Its answer is checked against a schema before the browser gets it.
  - **`/api/holidays`** calls Nager.Date with a 5-second timeout and passes back only each holiday's date and name ([specs/holidays-spec.md](../specs/holidays-spec.md)).
- **The browser talks to Supabase directly** (arrows 7–8 and 11–14), with the publishable key. That's safe because Row Level Security (RLS) runs inside the database: every one of the 15 tables only lets a signed-in student read and change rows where `user_id` is their own ([policies.sql](policies.sql)). There's no server code for saving ([specs/accounts-spec.md](../specs/accounts-spec.md)).
- **Schedules are built in the browser** (arrows 15–16), from the student's saved picks and limits and the catalog loaded in arrow 10. They're never saved; they're rebuilt whenever the inputs change.
- **What's stored where:**
  - The course catalog is in CSV files deployed with the app.
  - The student's answers are in Supabase, saved by course code and CRN.
  - Courses typed in by hand and the sign-in session are in the browser's localStorage.
  - Holidays aren't stored.
- **Secrets** are in `app/.env.local` on your laptop and in Vercel's environment variables, never in the repo. The Anthropic key is only read by server code. The Supabase publishable key is meant for the browser; the app refuses to start if it's given the secret key instead.
- **GitHub Actions** runs `npm test` on every push and pull request. **Vercel** deploys `main` to https://bruno-systems.vercel.app and builds a preview for each pull request.

---

## Diagram 2: one visit, in order

The same system over time, for a student who signs in, changes something, builds schedules and uses the AI helper.

```mermaid
sequenceDiagram
    autonumber
    actor S as Student
    participant B as Browser (app)
    participant V as Vercel (Next.js)
    participant A as Supabase Auth
    participant D as Supabase Postgres (RLS)
    participant C as Claude API
    participant N as Nager.Date

    S->>B: Opens bruno-systems.vercel.app
    B->>V: GET / (HTML + JS)
    B->>A: Session from localStorage still valid?
    alt not signed in
        B-->>S: Sign-in form
        S->>B: Email + password
        B->>A: signInWithPassword
        A-->>B: Session token
    end
    B->>V: GET /api/catalog
    V-->>B: Courses, programs, requirements, sections (from CSV)
    B->>D: select profile, programs, taken courses, plan, limits, favorites (with token)
    D-->>B: Only this student's rows
    B-->>S: Wizard step or results, where they left off
    S->>B: Checks off a course
    B-->>S: Redraws right away
    B->>D: delete + insert taken_course rows (in the background)
    S->>B: Types "no classes before 10" and presses Fill in for me
    B->>V: POST /api/parse-limits
    V->>C: Prompt + text + schema (API key on the server)
    C-->>V: Limits as JSON
    V-->>B: Checked limits
    S->>B: Reviews them, then Build my schedule
    B->>B: buildRankedSchedules() in the browser
    B->>V: GET /api/holidays?year=2027
    V->>N: GET PublicHolidays/2027/US (5 s timeout)
    N-->>V: Holidays
    V-->>B: Date + name of each
    B-->>S: Ranked schedules on the calendar, holidays below
```

---

## New terms

- **Server route (API route)**: a file in `app/src/app/api/` that runs on Vercel's server instead of in the browser. The browser calls it with `fetch()`. It's where secrets and calls to outside services go.
- **Row Level Security (RLS)**: rules inside the database (`architecture/policies.sql`) such as "a student can only read and change their own rows". The database checks them on every request, so one student can't see another's data even if the browser asks for it.
- **Session**: proof that a student signed in. Supabase gives the browser a token, keeps it in localStorage, and sends it with each database request.
- **Publishable key vs. secret key**: the publishable key is safe in the browser because RLS limits it. The secret key skips RLS, so it is never used by the app.
- **Environment variables**: settings kept outside the code, like keys. Locally they're in `app/.env.local`; on Vercel they're in the project settings.
- **Preview deployment**: a separate copy of the app that Vercel builds for a pull request, so a change can be tried before it's merged into `main`.
