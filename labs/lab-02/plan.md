# Plan: Status field (open / in progress / solved) + status filter

## Context
Problems are currently just "completed" or not (a checkbox, `completed` + `completedAt`). The user wants a three-state `status` — open, in progress, solved — and a way to filter the list by status, alongside the title search added earlier.

Everything lives in `labs/lab-02/problem-tracker/index.html` (plain HTML/CSS/JS, no build, localStorage under `problem-tracker.problems`, per `CLAUDE.md`).

## Key decision: status replaces "completed"
"Solved" is the same thing as today's "completed". Keeping both would let them disagree, so `status` becomes the single source of truth:
- `completed: true` → `status: "solved"`; `completed: false` → `status: "open"`.
- `completedAt` is kept (same field name, so no storage churn) and means "when it was solved".
- The checkbox stays as a fast toggle: checking sets `solved`, unchecking sets `open`.

## Changes — `problem-tracker/index.html`

### Data & migration
- Add `const STATUSES = ["open", "in-progress", "solved"]` and `STATUS_LABELS = { open: "Open", "in-progress": "In progress", solved: "Solved" }`. `capitalize()` can't produce "In progress".
- In `loadProblems()`, normalize each record: if `status` is missing or invalid, derive it from `completed`, then `delete p.completed`. Old data loads cleanly and is rewritten on the next save.
- New problems get `status: "open"`, `completedAt: null` (the form submit handler); `completed` is dropped.

### Status changes
- Replace `toggleCompleted(id, completed)` with `setStatus(id, status)`. It sets `completedAt = now` when moving into `solved` and `null` when moving out (only if the status actually changed), then `saveProblems()` and `render()`.
- Checkbox handler: `setStatus(p.id, check.checked ? "solved" : "open")`.
- Editor (`renderEditor`): add a third select, "Status", using the existing `fillSelect()` helper. `fillSelect` capitalizes the values, so give it an optional label function (or pass the labels map) to show "In progress". On save, change the status through the same logic as `setStatus` so `completedAt` stays correct.

### Rendering
- `renderItem`: class `done` becomes `p.status === "solved"` (the existing `li.done` styles are reused). Add a status badge (`badge status status-<value>`) on **every** problem, placed first in `.badges`. Colours, as the user asked:
  - **Open: red** (`.status-open { background: #d1242f; color: #fff; }`)
  - **In progress: yellow** (`.status-in-progress { background: #f2c94c; color: #3b2a00; }`, dark text so it stays readable)
  - **Solved: green** (`.status-solved { background: #1a7f37; color: #fff; }`)

  These are solid fills, unlike the pastel frequency badges and outlined urgency badges, so status reads as its own thing. Exempt the status badge from the `li.done .badge { opacity: 0.6 }` rule so the green stays vivid on solved items. Use the same colour as a small dot or left border on the matching options of the status filter, if the native select allows it. Otherwise the filter stays plain text. Set `li.dataset.status = p.status`.
- Sorting in `render()`: keep newest-first, with solved sunk to the bottom (same as now, keyed on `status`).
- Summary: `(X open, Y in progress, Z solved)`.

### Status filter
- Inside the existing `#search-wrap`, add a `<select id="status-filter">` next to the search input: All statuses / Open / In progress / Solved. Put both in a flex row that stacks on narrow screens (same pattern as the `.row` media query).
- Generalize `applySearch()` → `applyFilters()`: an item is shown if it matches the title query **and** the status filter. The item being edited (no `data-*` attributes) stays visible, as it does today. `render()` and both controls' `input`/`change` events call it. It still hides/shows instead of re-rendering, so an open editor isn't disturbed.
- No-matches message: reworded to cover both filters, e.g. `No in-progress problems match "printer".` or `No solved problems yet.`
- Changing a problem's status re-renders, and `applyFilters` then runs, so an item whose new status no longer matches the filter disappears. That is expected.

## Also update
- `problem-tracker/CLAUDE.md` overview: describe the status field instead of "marked as completed".

## Verification
1. Syntax check: extract the `<script>` and run `node --check` (as done before).
2. Migration: before loading, seed localStorage with old-format records (`completed: true/false`) and confirm they show as Solved/Open with their completion dates intact. Confirm saved JSON has `status` and no `completed`.
3. In the browser (`Start-Process index.html`):
   - Add a problem; it should be Open.
   - Edit it to In progress; the badge shows and the summary counts update.
   - Check the box; it becomes Solved, moves to the bottom and shows a completed date. Uncheck it; it goes back to Open and the date clears.
   - Each status filter option shows only matching items. Combined with the title search, both must match. The no-matches message is correct.
   - While editing, changing the search or filter keeps the editor open and doesn't steal focus.
   - At phone width the search and filter stack cleanly.
