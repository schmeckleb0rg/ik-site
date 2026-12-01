# Portfolio: backend and admin handoff

**For:** Claude Code
**Status:** the public front end is a finished draft. The admin is a **backend feature that still has to be built**. It must not appear anywhere in the public site.

## Paste-ready prompt

> Read `BACKEND-HANDOFF.md`. Take `portfolio-draft.html` (the public site) and turn it into a real site with a backend and a password-protected `/admin`, following sections 3 to 7. Use `seed-data.json` as the initial data. `admin-reference-prototype.html` shows exactly how the admin should behave, but don't ship its code. Keep the public site's behaviour and responsive layout unchanged (section 6). Ask me before choosing hosting or an auth provider.

---

## 1. Files in this handoff

| File | What it is |
|---|---|
| `portfolio-draft.html` | The public site. One static file, vanilla JS, no build step. **No admin code, link or route.** Data is embedded in `<script type="application/json" id="site-data">`. |
| `seed-data.json` | Sample data in the final schema: `{ settings, entries }`, 19 entries plus a sample `settings.profile`. Placeholder content to be replaced. |
| `admin-reference-prototype.html` | A working admin UI built against a throwaway mock database. **UX reference only.** It shows the intended fields, validation messages, flows and mobile behaviour. |
| `BACKEND-HANDOFF.md` | This note. |

## 2. Goal

- The owner can **add, edit and delete work experiences** and **edit categories** in a protected admin.
- Every public view updates automatically from that one data set: the timeline, the cumulative-experience chart, the filters, the search, **The Work** panel and the case-study pages. Nothing is stored in more than one place.
- Admin lives at `/admin` behind authentication. The public bundle contains no admin route, no admin link and no write code.

## 3. Data model (field names the front end already uses)

### Entry

| Field | Type | Notes |
|---|---|---|
| `id` | string | Slug: `[a-z0-9_-]`, unique, immutable. Generated as `slug(company)-startYear`, with `-2`, `-3` if taken. Used in URLs (`#case-<id>`). |
| `company` | string | **Required.** |
| `title` | string | **Required.** Project or position title. |
| `role` | string | **Required.** |
| `industry` | string | Free text. Admin suggests existing values. |
| `engagement` | string | Id from `settings.engagement`. **Required.** |
| `startYear` | int | **Required**, 1950 to current year + 1. |
| `endYear` | int | Must be ≥ `startYear` unless `ongoing`. |
| `ongoing` | bool | If true, `endYear` is treated as the current year and shown as "2023–Present". |
| `region` | string | e.g. "Europe". Filter value. |
| `location` | string | e.g. "Berlin, DE". Shown with a globe placeholder. |
| `clients` | string[] | First client is the "Client" filter value. Falls back to `company`. |
| `skills` | string[] | Ids from `settings.skills`. Drives the cumulative chart. |
| `description` | string | **Required.** One or two sentences, used on cards and in search. |
| `highlights` | string[] | Bullet list on the case study. |
| `tools` | string[] | |
| `companySite` | string | `https://` URL or empty. |
| `portfolioUrl` | string | `https://` URL or empty. |
| `shape` | enum | `square`, `wide`, `vertical`, `banner`. Placeholder-logo shape used when `logo` is empty. |
| `logo` | string | Image URL or empty. Rendered inside a uniform square frame with `object-fit: contain`, so differently shaped logos look the same size. |
| `case` | object | `{ overview, challenge, approach, outcome, hero, gallery:[{src, caption}] }`. Every part is optional. Empty sections are hidden on the public page. |
| `updatedAt` | int | Epoch ms, set by the server on every write. |

### Settings (one record)

```
siteName    string
tagline     string          blank means "Work history, MIN–MAX"
engagement  [{ id, name, color:"#RRGGBB", desc }]     ordered; colours the timeline bars
skills      [{ id, name, short, color:"#RRGGBB", desc }]   ordered; the cumulative-chart categories
profile     { bio, interests, media }                      see below
```

### Profile (inside settings)

Shown at the top of the home page: a square photo/GIF/video at the top right, then a short bio and a one-line interests list above the "Work history" line. The home page does not show the site name (see section 6); the name is used on every other page.

| Field | Type | Notes |
|---|---|---|
| `profile.bio` | string | Plain text, max 1200 characters (aim for about 400). A blank line starts a new paragraph. Empty bio and empty interests hide the whole block. |
| `profile.interests` | `{ name, note? }[]` | Max 24 items. `name` max 40 characters; `note` is an optional description, max 160 characters, shown as a hover/tap tooltip on the site. Plain strings are also accepted (no note). Order is display order. |
| `profile.media` | object or `null` | `null` shows a monogram placeholder (initials on a soft pattern). |
| `profile.media.type` | `image` or `video` | An animated GIF is `image`. |
| `profile.media.src` | string | Image: `https://` URL, own-origin path (`/...`) or small `data:` URI (png, jpg, webp, gif). Video: `https://` URL or own-origin path only. |
| `profile.media.poster` | string | Optional still for video (same rules as an image). |
| `profile.media.alt` | string | Max 200 characters. **Required in the admin whenever media is set** (describes the image, or the video's content). |
| `profile.media.focus` | string | Optional `"x% y%"` focal point, default `"50% 50%"`. The media is shown as a square with `object-fit: cover` and this as `object-position`, so the admin should let the owner click the preview to choose it. |

### Not stored (computed in the browser)

Year range, cumulative years per skill, filter option lists, the search index, "deepest category" style counts.

### Integrity rules (enforce on the server too)

- `entry.engagement` and `entry.skills[]` must reference existing ids in settings.
- A category **cannot be deleted while any entry uses it**. Return a clear error naming how many entries use it.
- Category ids are generated from the name at creation (`slug(name)`, de-duplicated) and never change, so renaming never breaks entries.
- Keep at least one engagement type and one skill category.

## 4. API (suggested)

Public, cacheable (use ETag or `Cache-Control` with purge on write):

```
GET  /api/portfolio              -> { settings, entries }
```

Admin, **auth required, editor role only**:

```
PUT    /api/admin/entries/:id    upsert one entry (server sets id for new ones, updatedAt always)
DELETE /api/admin/entries/:id
PUT    /api/admin/settings       validates referential integrity before saving
POST   /api/admin/uploads        multipart image or video -> { url, poster? }
GET    /api/admin/export         full JSON backup
POST   /api/admin/import         replace-by-id import, validate each entry
```

### The one front-end change needed

In `portfolio-draft.html`, replace the body of `loadData()` (search for `DATA SOURCE (read-only)`) with:

```js
const r = await fetch('/api/portfolio'); const data = await r.json();
RAW = data.entries; SETTINGS_RAW = data.settings; Store.ready = true; recompute();
```

Everything else already reads from `RAW` and `SETTINGS_RAW`. Optional: poll or use server-sent events and call `recompute()` when data changes, so open tabs update live.

### Routing

The draft uses hash routes: `#work` (home) and `#case-<id>`. If you move to real paths, use `/` and `/work/:id`, and update the links built in `cardContent()`, `renderFeatured()`, `renderWork()`, `renderCase()` and the search suggestions. Add server-side rendering or meta tags per case study if sharing and SEO matter.

## 5. Admin feature spec

Mirror `admin-reference-prototype.html`. Three tabs.

### 5.1 Work experience

- **List** of all entries, newest first, with a filter box and a **New work experience** button. Colour dot = engagement type.
- **Form** with a live preview card (logo frame, company, role, years, coloured bar) that updates as you type. Sections:
  1. Basics: company, title, role, industry, engagement, start year, end year plus an **Ongoing** checkbox, region, location, clients (comma separated). Industry, role, region and location offer suggestions from existing values.
  2. Skill categories as checkbox pills.
  3. Story: description, highlights (one per line), tools (comma separated), company site, portfolio link.
  4. Logo: upload plus a placeholder-shape select and a remove button.
  5. Case study: overview, challenge, approach, outcome, hero image (3:1 works best), and a gallery with per-image captions and remove.
- **Actions:** Save (label is "Add to site" for new entries), Duplicate, View case study, Delete.
  - Delete is two-step: first click turns the button into "Click again to delete" for about 3.5 seconds.
- **Validation on save**, shown as a list above the form:
  - company, title, role and description are required;
  - start year is plausible, and end year is not before start unless ongoing;
  - an engagement type is chosen;
  - links must start with `https://`.
- **Unsaved changes:** show an "Unsaved changes" label. Switching entries while dirty asks for a second click to discard.
- **Feedback:** toast messages ("Added. It's live on the site.", "Saved.", errors in red).

### 5.2 Site, profile and categories

- Site name and tagline.
- **Profile card** (new). Edits `settings.profile`:
  - **Photo / GIF / video** upload into a square preview that matches the public frame. Accept png, jpg, webp, gif, mp4 and webm. Click the preview to set the focal point. A remove button returns to the monogram placeholder.
  - **Alt text** field, required when media is set.
  - **Poster** for video: upload one, or generate the first frame server-side.
  - **Bio** textarea with a live character counter (limit 1200) and a hint that a blank line makes a new paragraph.
  - **Interests** as a list editor: each row has a name (max 40) and an optional one-line description (max 160) that visitors see on hover or tap. Add, remove, drag to reorder, max 24.
  - A **live preview** of the header block (media, bio, interests) that updates as the owner types.
  - Saved together with the rest of the site settings, so the public page updates immediately.
- Engagement types and skill categories: colour picker, name, short name (skills only), description, add and remove.
- Removal is blocked, with a message, if the category is in use.
- One **Save** button. The site's colours, legends and chart update immediately.

### 5.3 Data and backup

- Counts: entries, categories, real logos, full case studies.
- **Export JSON** (download, plus a "Show JSON" fallback).
- **Import JSON:** replaces entries with the same id, never deletes others, and tolerates missing fields.

### 5.4 Behaviour requirements

- Writes are editor-only. Anyone else gets a read-only state with an explanation.
- After a successful save, the public site reflects the change without a code deploy (cache purge or live push).
- The primary action stays reachable on phones: **sticky bottom Save bar**.
- Mobile and tablet:
  - single column below 960px, and picking a list item scrolls to its form;
  - 16px inputs so iOS doesn't zoom;
  - `inputmode="numeric"` on year fields and `inputmode="url"` on link fields;
  - 44px touch targets on coarse pointers.

## 6. Public-site behaviour to preserve (acceptance checks)

**Home**
- **Header block** (top of the page): the editable site name as the large heading at the **top left of the home page**, then the bio, then an "Interests" line, then the "Work history, MIN–MAX" line. The **top bar is not shown on the home page** (it would only repeat the name); it appears on every other page. Interests are plain text on **one line**, separated by middots, with no chip or button styling. An interest that has a note is dotted-underlined and shows a small tooltip on hover or keyboard focus (tap on touch). If they do not fit the width, the line scrolls sideways with a soft fade at the edge. A square profile photo, GIF or video sits at the **top right** (176px on desktop, 148px on tablet, 92px on phones, where it sits beside the bio and the interests run full width underneath). With no media set, a monogram placeholder shows. Video autoplays muted and looped with a visible pause/play button, and starts paused when the visitor prefers reduced motion. An animated GIF cannot be paused, so the admin should recommend video.
- **Top bar on every other page:** just the editable site name (links to the home page). The home page has no top bar at all. There is **no "Work" link** anywhere.
- Search (also `/` to focus, with suggestions that jump to a work page), five filters (industry, role, engagement, client, region) plus a category filter from the chart, removable filter chips, and a count.
- **Legend and work-mix bar:** engagement legend with project counts, and a single bar showing each type's share of years. Both filter on click.
- **Timeline window:** a mini-map with a draggable window and edges, presets (All, Last 5 yrs, Last 3 yrs, Fit filters), **‹ − + › buttons** as a non-drag alternative. It drives both charts. The mini-map only marks which years have work (equal-height bars); it must **not** encode how many roles ran in a year.
- **Year readout:** not shown at all until a year is selected. Hovering a year on either chart (desktop), or tapping or clicking a year label or the cumulative chart (this pins it; click again or press Esc to release), makes it **drop down** above the work-history chart (about 0.3s, with a fade) and slide away when the pointer moves off. It shows that year and which roles were running (clickable names) plus each skill's years built up by then. The pointer counts as "on" the chart while it is over the chart area or the readout itself, so the layout change cannot cause flicker. A crosshair column marks the year in both charts. **The site never shows how many roles ran in a given year**: no "active roles" strip, no per-year counts, no "N roles" text.
- **Work-history chart (Gantt):** one row per role, bars coloured by engagement type with the duration inside (**no job titles on bars**), and a dot strip showing which skill categories each role used.
- **Cumulative-experience chart:** one line per skill category with a y-axis, shaded active years, a dot where each skill was first used, and end labels. Lines are drawn with explicit stroke attributes so they never depend on CSS. Totals respect filters.
- **Linked highlighting (both ways):**
  - Hovering a role features it in The Work and draws, on the cumulative chart, its years plus the stretch of each line it fed.
  - Hovering a line, legend entry or skill dot dims the roles and logos that did not use that skill.
- Bars grow in and lines draw in on load and filter changes (skipped for `prefers-reduced-motion`).

**The Work (always attached, never covers the page)**
- Screens 1024px and wider: a docked, sticky panel in a right-hand column beside the charts or work page. Featured role on top (small logo, badge, role, years, a **compact** locator bar showing where it sits in the full range, skill chips as "Ny of Ty", description, Company site and Clear buttons, plus a Case study button except when that work is already open), then a grid of **small logo tiles, six per row** (no text under them; the name and years are in the tooltip and the featured block).
- Under 1024px: **app-shell layout.** The page scrolls in a region that ends exactly where The Work bar begins, so the bar never overlaps the page. The bar is slim (about 97px): a one-line summary of the current work (**no Case study button**), a chevron, and a horizontally scrolling strip of small logos. The chevron expands the bar upward into a tray of logos and the page above it **shrinks and stays visible**. The tray is **exactly as tall as its content**: the header (The Work, Minimize, Home), about 8px of space, then the rows of logos, with about 13px below the last row. It is capped at about 46% of the screen height (the logos scroll beyond that). The height **animates** (about 0.34s) when the tray opens, closes, and whenever the number of logos shown changes (for example when filters or search reduce it from four rows to one). No backdrop; Esc or the Minimize button collapses it. Phones and tablets share this layout; only the Filters sheet on phones uses a backdrop.
- Logo sizes are about **half** of the earlier design: 42px featured logo and about 48px tiles on desktop, 28px tiles and a 26px summary logo in the bar. Tiles still have a 44px touch target on coarse pointers (padding, not a larger logo).
- **Expanded bar header** (phones and tablets) has two buttons: **Minimize** (collapses the tray, stays where you are) and **Home** (only while a work page is open; goes back to the main page focused on that job). Every control that returns to the main page is labelled **Home**, including the one in the bar's summary row and the desktop panel header.
- **Logo tiles are anchored to the bottom** of the desktop panel (bottom row about 15px from the edge); any spare height sits between the featured info and the logos, not below them. In the phone/tablet tray there is no spare height: the tray fits its content (see above).
- Interaction rule: hover (desktop) previews a role in the panel; **one click or tap on a Gantt row or a logo opens that work page** above the bar.
- **Home returns to the main page focused on the job.** Home means any of: the Home button in the bar's summary row (shown while a work page is open), the Home button in the expanded tray header, the Home button in the desktop panel (header and featured block, while a work page is open), tapping the already-open work's logo again, or Esc. The result is always the same: go back to the charts, scroll the most recently selected job's row to about a third of the way down the visible area, flash it briefly (soft pulse, then a persistent outline), keep it featured in The Work (bar or panel, logo scrolled into view), and keep its contribution overlay on the cumulative chart. If a filter hides that job, filters are cleared; if the timeline window excludes it, the window resets to All. Minimize never navigates. Using the site name at the top is a plain return to the main page and does **not** jump to a job.

**Work page (case study)**
- **No "All work" button.** The persistent The Work bar is the navigation. The site name at the top, the Home buttons, and tapping the open work's logo again return to the main page. Previous/next links remain at the end of the page (and at the top on wide screens).
- Order, top to bottom: title block (logo, role, company, badges), overview, challenge, approach, outcome, highlights, career context, facts sidebar, gallery, then the **large banner image** (hero image, or the generated placeholder), then More work, then previous/next. The banner is deliberately **not** under the title; it sits directly above More work.
- Overview, challenge, approach, outcome, highlights, facts sidebar with clickable skills, gallery, related work.
- **Where this sits in my career:** a thin bar for every role with this one outlined and overlapping roles emphasised (each bar links to its work page), plus "Running at the same time" chips.
- **What this added:** per skill, this role's years against the career total.
- The Work stays visible and features the current role.

**Responsive**
- Under 640px: stacked Gantt (company name above its bar), short category names in two columns, Filters in a bottom sheet.
- 640 to 1023px: standard chart layout plus the attached bar.
- **No horizontal scrolling at any width.** Charts size themselves to the container and re-fit on resize or rotation.
- Touch: tap replaces hover, targets are at least 44px, inputs are 16px.

**Accessibility:** rows and tiles are focusable and open with Enter or Space, visible focus, `prefers-reduced-motion` respected.

## 7. Security and quality

- Escape every piece of stored text before rendering. The draft already does this with `esc()` and `textContent`. Keep it that way.
- Only render links that start with `https://`. Only render images from `https://`, your own storage path, or small data URIs (`safeImg` in the draft).
- Profile media: validate `type` against the actual file, strip EXIF (especially GPS) from uploaded photos, cap video at about 10 seconds, 720×720 and a few MB, and re-encode to mp4/webm with a poster. Render bio and interests as text only (the draft uses `esc()`), and never render a `javascript:` or other non-https/own-origin `src`.
- Uploads: allow png, jpg, webp, gif and svg. **Sanitise SVG** server-side. Cap size (about 10 MB). Resize in the browser to 600px (logos) or 1400px (other images) before upload.
- Server-side validation must match the client rules. CSRF protection, rate limits and session expiry on all admin routes.
- Admin routes and bundle must be excluded from the public site and from search indexing.

## 8. Open items

- **Admin prototype is out of date:** `admin-reference-prototype.html` predates the profile fields, so it has no photo, bio or interests editing. Build those from section 5.2.
- **Fonts:** the draft uses the earlier reference version's EB Garamond and Inter, set by the `--font-display` and `--font-ui` CSS variables, so they are easy to change.
- **Unplaced terms:** "Add Motion", "UI/UX Pro Max" and "full design brain" were mentioned earlier but their meaning wasn't given, so they appear nowhere yet.
- **Real content:** replace the sample entries, logos and case studies. Several placeholders (links to `example.com`) are included only to show layout.
- **Globe:** the location globe is a placeholder. Swap in the interactive globe from the other project; each entry already passes `location`.
- **Hosting and auth provider** are not chosen. Confirm with the owner before building.
