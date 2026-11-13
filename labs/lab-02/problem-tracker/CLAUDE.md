# Problem Tracker

## Project Overview

A small single-page app for capturing problems noticed throughout the day. Each problem has a title, an optional description, a frequency (daily, weekly, monthly, rarely), an urgency (critical, high, medium, low), a status (open, in-progress, solved), and a capture timestamp. Problems can be edited; the checkbox toggles between open and solved. Solved problems record when they were solved (`completedAt`) and move to the bottom of the list. Older records with a boolean `completed` field are migrated to `status` on load. The list can be filtered by title search and by status.

Open `index.html` directly in a browser to run it.

## Tech Stack

- Plain HTML, CSS, and JavaScript, all in a single `index.html`
- Browser `localStorage` for persistence, under the key `problem-tracker.problems` (a JSON array of problem objects)

## Development Notes

- No frameworks and no build step: everything stays in index.html.
- Never store data on a server; localStorage only.
