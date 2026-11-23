# Roster screenshot sources

Drop the four app captures here, then run `npm run shots`. The script writes
`public/roster/*.webp` (capture width plus 480w and 768w variants) and rewrites
`src/lib/roster-shots.json`, which supplies the width, height and srcset the
`/roster` page uses. Nothing else needs editing.

Expected file names (`.png`, `.webp`, `.jpg` or `.jpeg`):

| File | Screen |
| --- | --- |
| `roster-list` | Bench — rep cards with status, vertical, placement, filters |
| `offers` | Offers — offer cards with seats, needs tags, placed rep |
| `pipeline` | Board — placements in Sourcing / Interviewing / Onboarding / Live |
| `reports` | Reports — placement rate, reps placed, bench time, per-vertical split |

Capture at **1600px wide or more** in CSS pixels, with the app's full top nav
visible and no horizontal scrollbar. Below 1440px the app nav is cut off, and
the script warns. Capture width is used as-is, so a 2× capture at 1600 CSS px
would produce a 3200px-wide file — capture at 1× and let the browser upscale, or
keep the DPR-2 file only if you are happy with the weight.

Images here are gitignored; the generated WebP files in `public/roster/` are the
tracked output.
