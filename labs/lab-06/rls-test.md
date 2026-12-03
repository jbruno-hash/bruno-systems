# RLS test

## RLS on
- As A I created: a time limit, "Never: No classes 12:01 AM–9:00 AM on Mon."
- As B I tried to: find A's time limit in the app and see, edit, or delete it.
- Result: B didn't see any of A's changes. B could edit freely, but only B's own data.

## RLS off (table: time_limit)
- As B I could see: A's time limit still did not show up in the app.
- Why: the app only asks the database for the signed-in user's own rows, so the screen still hides A's data. With RLS off, the database itself is no longer blocking it. Anyone who skipped the app and queried the table directly with the public key could read A's rows.

## RLS back on
- Turned RLS back on for time_limit and reloaded as B. A's time limit was still hidden.