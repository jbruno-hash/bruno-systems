# Lab 07: Deploys

## Preview deploy
- PR #11 (adds the "Plan your next term in minutes" tagline):
  https://github.com/jbruno-hash/bruno-systems/pull/11
- Preview URL: https://bruno-systems-git-feature-visible-change-joey-fd5b.vercel.app
- The preview showed the tagline before merging, while the live site did not.
  After Squash and merge, the tagline appeared on the live site.

## Rollback
- Live site: https://bruno-systems.vercel.app
- Rolled back to (commit 0bdfa7d): [TODO: deployment URL. Copy it from the Vercel dashboard page for this deployment: https://vercel.com/joey-fd5b/bruno-systems/2sytZJEsdKkCzrH96c925nDANnkp]
- Used Vercel Instant Rollback on the 0bdfa7d deployment. The live site went back to
  the version without the tagline. Then promoted the latest deployment (7ef01c4) to
  production, and the tagline came back.
- Note: after an Instant Rollback, Vercel stops sending new merges to production
  until you promote a deployment again.

## CI checks (Part D)
- PR #10 (GitHub Actions test workflow): https://github.com/jbruno-hash/bruno-systems/pull/10
- A commit that broke a test made the check go red (checks-red.png); reverting it made
  it go green (checks-green.png). Then squash and merged.
