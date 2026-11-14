# Art slots — redesign branch

Every image spot on the new home page is a **slot**. To fill one, save a file into the
`art/` folder named exactly after the slot — `art/obj-hearth.png`, for example — and reload
the page. Formats: `.webp`, `.png`, `.jpg`, or `.jpeg`. No code changes needed.

On the local preview, empty slots show as gold dashed boxes with their name and size;
filled ones get a thin green outline. Uncheck "show placeholder labels" in the orange
banner to see the page the way a visitor would.

Sizes are suggestions, not rules — anything with roughly the same shape works.

**Scene objects need transparent backgrounds** (PNG or WebP) so the room shows behind
them. Photos of a real object, cut out, work fine. So does a drawing on paper, scanned,
with the paper removed.

## The workshop scene

| Slot | Size | What it is | Links to | Made by |
|---|---|---|---|---|
| `scene-room` | 1920 × 1080 | The empty workshop — walls, floor, window light | — | |
| `obj-door` | 460 × 650 | A door, slightly open | Who we are | |
| `obj-calendar` | 500 × 520 | A hand-marked wall calendar | Holidays | |
| `obj-noticeboard` | 720 × 580 | Cork board with pinned notes | Events | |
| `obj-bookshelf` | 700 × 650 | Shelf of books, tapes, odd objects | Inspiration | |
| `obj-offering-jar` | 420 × 480 | A jar on a small shelf | Give | |
| `obj-forms-easel` | 800 × 1120 | Easel with a work in progress | Forms | |
| `obj-narrative-desk` | 840 × 1000 | Writing desk, maybe an instrument | Narrative | |
| `obj-hearth` | 840 × 1080 | Hearth, loom, pot, yarn | Hearth | |
| `obj-mechanica-bench` | 760 × 1160 | Bench with a 3D printer or laser cutter | Mechanica | |

Object positions live in `index.html` as `--x / --y / --w / --h` percentages on each
hotspot. Tell Claude "move the hearth left and make it bigger" rather than editing these
by hand, unless you want to.

## Elsewhere on the page

| Slot | Size | What it is | Made by |
|---|---|---|---|
| `steward-group` | 400 × 400 | Square portrait beside the welcome note | |
| `domain-forms` | 900 × 600 | Close-up for the Forms section | |
| `domain-narrative` | 900 × 600 | Close-up for the Narrative section | |
| `domain-hearth` | 900 × 600 | Close-up for the Hearth section | |
| `domain-mechanica` | 900 × 600 | Close-up for the Mechanica section | |
| `past-events` | 800 × 600 | A real photo from a past Day of Making | |

## Draft text

Text highlighted in orange on the preview is a placeholder, or a first draft for you to
rewrite: the welcome note, the holidays, and the inspiration shelf. Everything else is
copied from the current About page.

## Before this goes live

- [ ] All slots filled, or the empty ones removed
- [ ] All draft text replaced
- [ ] "Made by" credits filled in, here and in the page footer
- [ ] Checked on a phone
- [ ] Merge `redesign` into `main` (that's the step that publishes)
