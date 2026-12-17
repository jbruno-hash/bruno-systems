# Holidays during the term, spec

## Intent
For students looking at their Spring 2027 schedules. A schedule says which days classes meet, but not which of those days the university is likely closed. The results screen lists the US public holidays that fall during the term, so the student can see at a glance which class days a holiday lands on.

Built in Lab 6 (commit `6234548`) to practice calling an outside API from the app's own server, including what happens when that API is down, slow or sends something unexpected. Lab notes: [labs/lab-06/api-test.md](../labs/lab-06/api-test.md).

This isn't one of the requirements in [discovery/requirements.md](../discovery/requirements.md); it was added for the lab.

## Stories and acceptance criteria
See [specs/user-stories.md](user-stories.md):
- S6 (Lab 6): See the holidays during the term I'm planning (new)

## Screens and flow
A "Holidays during Spring 2027" box under the schedule calendar on the results screen (`components/results/HolidaysInTerm.tsx`):
- **Under the heading:** the approximate term dates and the source, e.g. "Jan 12, 2027 – May 7, 2027 (approximate term dates) · US public holidays".
- **While loading:** "Checking for holidays…"
- **Loaded:** one line per holiday in the term, e.g. "Mon, Jan 18  Martin Luther King, Jr. Day", in date order. If there are none: "No public holidays fall during this term."
- **On failure:** a yellow message with a **Try again** button. The rest of the results screen keeps working.

How the data moves:
1. The browser asks the app's own server for `GET /api/holidays?year=2027`.
2. The server route (`app/api/holidays/route.ts`) calls the Nager.Date API at `https://date.nager.at/api/v3/PublicHolidays/2027/US`, with a 5-second timeout.
3. The server checks the answer and sends back only `{ holidays: [{ date, name }] }`.
4. The browser keeps the holidays between the term's start and end dates (`holidaysBetween`).

The browser never calls nager.at itself.

## Data
- **Holiday:** date ("2027-01-18"), name ("Martin Luther King, Jr. Day"). Nothing else from the API is kept.
- **Term dates:** `TERM_DATES` in `lib/terms.ts`. Spring 2027 is 2027-01-12 to 2027-05-07 (approximate). A term with no dates shows no holidays box.
- **Storage:** nothing. Holidays are fetched each time the results screen opens; nothing goes to the database.

Server route answers:

| Case | Status | Body |
|---|---|---|
| Worked | 200 | `{ holidays: [...] }` |
| Missing or bad year | 400 | `{ error: "Ask for a 4-digit year, e.g. /api/holidays?year=2027.", kind: "bad-request" }` |
| API down, or answered with a server error | 502 | `{ error, kind: "down" }` |
| No answer within 5 seconds | 504 | `{ error, kind: "slow" }` |
| Answer isn't a list of holidays with a date and name | 502 | `{ error, kind: "unexpected" }` |

## Decisions already made
- **Call the API from the server, not the browser.** The server controls the timeout and the error messages, the browser only talks to this app, and a key (if one were ever needed) would stay on the server.
- **Give up after 5 seconds** (`HOLIDAY_TIMEOUT_MS`), so a slow service can't keep the box loading forever.
- **Check the answer before using it** (`parseHolidays`). Anything that isn't a list of holidays with a "YYYY-MM-DD" date and a name counts as "unexpected". Duplicate holidays (the API lists some, like Good Friday, once per group of states) are kept once.
- **Each failure has its own message,** and none of them blocks the schedules:
  - Down: "The holiday service is down right now, so holidays can't be shown. Your schedules aren't affected."
  - Slow: "The holiday service took more than 5 seconds to answer, so holidays can't be shown right now. Try again in a minute."
  - Unexpected: "The holiday service sent back something unexpected, so holidays can't be shown right now."
  - App's server unreachable: "Couldn't reach the app's server to check for holidays. Check your internet connection and try again."
- **Dates are shown in UTC,** so a holiday can't shift a day with the computer's time zone.
- **Nager.Date:** free and needs no key (NFR-5).

## Considered and rejected
- **Calling Nager.Date from the browser:** no control over timeouts or messages, and every student's browser would contact an outside site.
- **Saving holidays in the database:** they change once a year and the API is free, so fetching is simpler.
- **Marking holidays on the weekly calendar:** the calendar shows a typical week, not specific dates, so the list sits under it instead.

## Out of scope
- Gonzaga's own academic calendar (spring break, Easter break, finals week). The API only knows US public holidays.
- Counting how many meetings of each class a holiday cancels.
- Terms other than Spring 2027 (no dates in `TERM_DATES` yet).

## Open questions
- Does Gonzaga close for every US public holiday listed (e.g. Lincoln's Birthday), or only some? If only some, a Gonzaga-specific list would be more accurate than the API.
- Should spring break be shown, and where would its dates come from?
- Should the term dates come from Gonzaga's published academic calendar instead of being approximate?
