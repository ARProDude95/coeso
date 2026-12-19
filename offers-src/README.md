# Offers Board screenshot sources

Drop the six app captures here, then run `npm run shots:offers`. The script
writes `public/offers-board/*.webp` (capture width plus 480w and 768w variants)
and rewrites `src/lib/offers-shots.json`, which supplies the width, height and
srcset the `/offers-board` page uses. Nothing else needs editing.

Expected file names (`.png`, `.webp`, `.jpg` or `.jpeg`):

| File | Screen |
| --- | --- |
| `board` | The board — hero, counters, search, filters and the first row of offer cards |
| `members-only` | Sign-in gate — "Members only.", the two contact cards and the blurred board teaser |
| `offer` | Offer detail — commission, pay structure, requirements and the apply form |
| `compare` | The board with three offers picked and the side-by-side table open |
| `results` | Results — placements, combined commission, contract value, table |
| `control-room` | Control room — offer and application counters, needs-attention list |

Captures come from the Offers Board app (the code behind coeso.site) with its
demo dataset, at 1600px wide in CSS pixels and 1× density, with the app's full
top nav visible. The `board` capture is cropped to the top 1616px so the page
shows the hero and first card row instead of a 2900px column.

Images here are gitignored; the generated WebP files in `public/offers-board/`
are the tracked output.
