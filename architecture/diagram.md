# Architecture Diagrams: My Schedule

Based on [`code-base-analysis.md`](code-base-analysis.md) and [`data-flow.md`](data-flow.md).
Snapshot taken 2026-11-29.

These diagrams use **Mermaid**, a way of writing diagrams as text. GitHub draws them automatically.
In VS Code, install the "Markdown Preview Mermaid Support" extension, then press `Ctrl+Shift+V`.

**How to read them**

- Boxes grouped together run in the same place (your laptop, Vercel, the browser, Supabase).
- A cylinder is a place where data is **stored**.
- Solid arrows happen while someone is using the app. Dotted arrows happen only when you
  **deploy**, meaning you publish a new version.
- Numbers show the order things happen in.

---

## Diagram 1: v1 today (no database)

```mermaid
flowchart LR
    subgraph DEV["Your laptop"]
        code["app/ source code<br/>VS Code + Claude Code"]
    end

    gh["GitHub<br/>stores the repo"]
    gf["Google Fonts<br/>Geist font files"]

    subgraph VERCEL["Vercel (hosting)"]
        build["Build step<br/>next build"]
        next["Next.js server<br/>pre-renders layout.tsx<br/>and the pages"]
        cdn["Vercel edge network<br/>serves HTML, JS, CSS"]
    end

    subgraph BROWSER["Student's browser"]
        ui["Pages and components<br/>app/page.tsx, setup/, results/<br/>components/wizard, components/results"]
        store["state/store.ts<br/>current (in memory)<br/>updateData / getData"]
        logic["lib/scheduler.ts<br/>buildRankedSchedules()<br/>+ data/sections.ts, data/program.ts"]
        ls[("localStorage<br/>key: my-schedule:v1<br/>all of AppData")]
    end

    code -. "1. git push" .-> gh
    gh -. "2. new commit starts a deploy" .-> build
    build -. "3. downloads font files once" .-> gf
    build -. "4. finished files" .-> next
    next -. "5. HTML + JS bundles" .-> cdn

    ui -- "6. HTTPS GET / (first page load)" --> cdn
    cdn -- "7. HTML + JS, course data built in" --> ui

    ui -- "8. read: useAppData()" --> store
    store -- "9. loadData(): getItem" --> ls
    ls -- "10. saved JSON (or nothing)" --> store

    ui -- "11. navigate or prefetch:<br/>GET /setup?_rsc=, /results?_rsc=, /?_rsc=" --> cdn
    cdn -- "12. RSC payload, 57 B to 2 kB<br/>200, or 304 = use cached copy<br/>(page structure, no student data)" --> ui

    ui -- "13. student types or clicks: updateData()" --> store
    store -- "14. saveData(): setItem" --> ls
    store -- "15. notify(): redraw" --> ui
    ui -- "16. plan + limits" --> logic
    logic -- "17. ranked schedules" --> ui

    classDef storage fill:#fff4d6,stroke:#b8860b,color:#000
    classDef external fill:#eef,stroke:#669,color:#000
    class ls storage
    class gh,gf external
```

### What this diagram shows

- **There is no server code that handles student data.** The server's only work is Next.js
  pre-rendering `layout.tsx` and the pages, and sending them to the browser. That happens as the
  first HTML (arrow 7) and later as small page payloads (arrow 12).
- **Moving between pages makes network requests (arrows 11 and 12).** Next.js's router does
  this. Your code doesn't make the requests itself. When the app goes to another page, or Next.js
  **prefetches** one (downloads it early in case it's needed), the browser asks Vercel for that
  page's **React Server Component (RSC) payload**. That's a compact description of the page,
  requested with `?_rsc=` on the end of the address. They appear in DevTools under
  **Network → Fetch/XHR** as `setup?_rsc=…`, `results?_rsc=…`, and `?_rsc=…`. What triggers them:
  - `router.replace("/setup")` or `router.replace("/results")` in `app/page.tsx`, after the saved
    data loads
  - `router.push("/results")` in `app/setup/page.tsx` ("Build my schedule →")
  - `router.replace("/setup")` in `app/results/page.tsx` and `router.push("/setup")` in
    `components/results/NoFit.tsx`
  - prefetching of `<Link href="/">` in `components/AppHeader.tsx` (the `?_rsc=` request) and
    `<Link href="/setup">` in `components/results/SummaryBar.tsx`

  The payloads are tiny (57 B to 2 kB) because every page is a client component, so the payload
  mostly points to JavaScript the browser already has. **304** ("Not Modified") means the browser
  reused its cached copy instead of downloading it again.
- **Student data never goes over the network.** Loading, saving, and building schedules
  (arrows 8 to 10 and 13 to 17) all happen inside the browser. The server can't see localStorage,
  so the RSC payloads hold only page structure, not the student's answers.
- **The course catalog is part of the code.** `data/sections.ts` arrives in the JavaScript in
  arrow 7. It isn't fetched from anywhere.
- **External services:**
  - **Vercel** hosts the app and builds it on each deploy.
  - **GitHub** stores the code. Pushing to it starts Vercel's deploy. This assumes Vercel is
    linked to the GitHub repo, which is the usual setup. If you deploy another way, arrow 2 changes.
  - **Google Fonts** is used only at build time. `next/font/google` in `layout.tsx` downloads the
    Geist fonts once and serves them from Vercel, so students' browsers never contact Google.
- **Storage:** one localStorage key, `my-schedule:v1`, on the student's own browser.
- **Not part of the app:** DevTools also showed a request from the **Loom** browser extension.
  Extensions run inside your browser and make their own requests, so they show up in the Network
  tab. That one isn't from My Schedule and isn't drawn here. To check that a request belongs to the
  app, look for the `bruno-systems.vercel.app` domain, or retest in an incognito window with
  extensions turned off.

---

## Diagram 2: after Lab 6 (with Supabase), planned

> This diagram is a **plan**, not the current code. The exact shape depends on choices you make in
> Lab 6. Those choices are listed below the diagram.

```mermaid
flowchart LR
    subgraph DEV["Your laptop"]
        code["app/ source code"]
        env[".env.local<br/>Supabase keys<br/>(git-ignored)"]
    end

    gh["GitHub"]

    subgraph VERCEL["Vercel (hosting)"]
        build["Build step"]
        cdn["Vercel edge network<br/>serves HTML, JS, CSS"]
        next["Next.js server code<br/>checks sign-in session<br/>server-side DB calls"]
        venv["Vercel environment variables<br/>Supabase URL + keys"]
    end

    subgraph BROWSER["Student's browser"]
        ui["Pages and components"]
        store["state/store.ts<br/>updateData / getData"]
        logic["lib/scheduler.ts<br/>buildRankedSchedules()"]
        ls[("localStorage<br/>optional cache")]
    end

    subgraph SUPA["Supabase (external service)"]
        auth["Supabase Auth<br/>sign-in, sessions"]
        db[("Postgres database<br/>tables from schema.sql<br/>Row Level Security<br/>from policies.sql")]
    end

    code -. "1. git push" .-> gh
    gh -. "2. deploy" .-> build
    build -. "3. finished files" .-> cdn
    env -. "copied by hand<br/>(never committed)" .-> venv
    venv -. "read at run time" .-> next

    ui -- "4. HTTPS GET /" --> cdn
    cdn -- "5. HTML + JS" --> ui

    ui -- "6. sign in" --> auth
    auth -- "7. session (who you are)" --> ui

    ui -- "8. page or RSC request (?_rsc=)<br/>+ session cookie" --> next
    next -- "9. check session" --> auth
    next -- "10. select this student's data" --> db
    db -- "11. only rows RLS allows" --> next
    next -- "12. student's AppData" --> ui

    ui -- "13. student edits: updateData()" --> store
    store -- "14. insert / update + session token" --> db
    db -- "15. saved (or error)" --> store
    store -. "16. optional: also cache" .-> ls
    store -- "17. notify(): redraw" --> ui
    ui -- "18. plan + limits" --> logic
    logic -- "19. ranked schedules" --> ui

    classDef storage fill:#fff4d6,stroke:#b8860b,color:#000
    classDef external fill:#eef,stroke:#669,color:#000
    classDef secret fill:#fde,stroke:#a36,color:#000
    class ls,db storage
    class gh,auth external
    class env,venv secret
```

### What changes from v1

| | v1 today | After Lab 6 |
|---|---|---|
| Where data is stored | localStorage, one browser only | Supabase Postgres, follows the student to any device |
| Sign-in | None | Supabase Auth |
| Server code | Only pre-rendering | Checks the session and may read or write the database |
| Network after page load | Only RSC page fetches (`?_rsc=`), with no student data | RSC page fetches, which may now carry the student's data from the server (arrows 8 to 12), plus every save to Supabase (arrow 14) |
| Who can see a student's data | Anyone using that browser | Only that student, enforced by Row Level Security (RLS) |
| Secrets | None | Supabase keys in `.env.local` and Vercel environment variables |
| Clearing the browser | Loses everything | Loses only the sign-in session; data is safe in the database |

**What stays the same:** `lib/scheduler.ts` still builds schedules in the browser (arrows 18 and
19), and schedules still aren't saved. Only the inputs move to the database. That is the payoff of
keeping logic in `lib/`, separate from storage.

### New terms

- **Row Level Security (RLS)**: rules inside the database, which you'll write in
  `architecture/policies.sql`, such as "a student can only read and change their own rows". The
  database checks them on every request, so one student can't see another's data even if the
  browser asks for it.
- **Session**: proof that a user signed in. Supabase gives the browser a token, usually stored in a
  cookie, and it's sent with each request.
- **Environment variables**: settings kept outside the code, like keys. Locally they live in
  `app/.env.local`. On Vercel you enter them in the project settings.
- **Anon (public) key vs. service role key**: Supabase gives you two kinds of key. The **anon key**
  is safe to send to the browser because RLS limits what it can do. The **service role key**
  skips RLS, so it must stay on the server (`next` in the diagram) and never be sent to the
  browser or committed.

### Choices you'll make in Lab 6

1. **Browser talks to Supabase directly (arrow 14), or everything goes through Next.js server code
   (arrows 8 to 12)?** Going direct is simpler and RLS keeps it safe. Going through the server
   gives you one place to check and validate data. Many apps mix both, as drawn here: the server
   loads data and the browser saves. Pick one and redraw the diagram to match.
2. **Keep localStorage?** You could drop it, keep it as a fast cache (arrow 16), or use it for
   students who haven't signed in yet.
3. **Move the course catalog into the database?** Today `data/sections.ts` is built into the code.
   Putting it in a table would let it change without a deploy, which adds another
   `select` from `db`.
