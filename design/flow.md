# Flow: S3, Get my best schedules

Story: [S3 in specs/user-stories.md](../specs/user-stories.md)

One user (the student), so no swimlanes are needed.

```mermaid
flowchart TD
  A[Student opens Build my schedule] --> B{Setup finished?}
  B -- No --> C[Send to setup: Choose your missing field] --> A
  B -- Yes --> D[Show Still needed courses]
  D --> D2[Enter credit target for next term]
  D2 --> E[Pick courses for next term, running credit total shown]
  E --> F{At least one course picked?}
  F -- No --> G[Error: Pick at least one course for next term] --> E
  F -- Yes --> F2{Credits match target?}
  F2 -- No --> F3[Warning: You picked X credits, your target is Y] --> F4{Keep these courses?}
  F4 -- No --> E
  F4 -- Yes --> H
  F2 -- Yes --> H{Every picked course offered next term?}
  H -- No --> I[Warning: course is not offered next term, remove it] --> E
  H -- Yes --> J[Click Build my schedule]
  J --> K{Any schedule with no overlaps and no hard limit broken?}
  K -- No --> L[No schedule fits your hard limits, names the conflict]
  L --> M{What to change?}
  M -- Courses --> E
  M -- Time limits --> N[Edit hard limits, S2] --> J
  K -- Yes --> O{More than one schedule fits?}
  O -- No --> P[Show the one schedule and which preferences it misses]
  O -- Yes --> Q[Rank by soft preferences met] --> R[List schedules best first, each showing missed preferences]
```

## Error and empty states covered
- Setup not finished: sent back to setup (S1).
- No courses picked: error message.
- Credits picked don't match the target: warning, keep or change courses.
- Picked course not offered next term: warning, remove it.
- No schedule fits the hard limits: names the conflict and lets the student change courses or limits.
- Only one schedule fits: shown without ranking.
