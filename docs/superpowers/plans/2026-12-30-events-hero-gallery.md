# Events hero gallery implementation plan

## Implementation status

Implemented the settings editor, gallery chooser, server validation, public settings loading, reusable collage preview and image fallbacks. The shared types and normalization live together in `lib/events/hero.ts`. Saving event media now also invalidates `/events`. The editor remounts upload controls after a selection or save so the shared uploader cannot treat saved hero photos as replaceable draft uploads.

Reviewed the changed source and ran `git diff --check` successfully. Formatting, lint, typecheck and test suites were not run under the repository's opt-in rule. Browser rendering, authenticated uploads and the save-to-public workflow remain unverified.

## Goal and scope

Allow administrators to replace each of the five images in the `/events` hero using a direct upload or a photo from a past event gallery. Preserve the current collage shapes and responsive layout. This document covers planning only.

## Findings

- `components/events/events-landing.tsx` hardcodes five illustrations under `/events/hero/` with individual alt text.
- `app/(public)/events/page.tsx` fetches published event listings but does not read hero settings.
- `components/admin/settings/site-settings-form.tsx` exposes a single Events Page image and text fields saved as `events_hero`. These do not control the current landing page.
- `components/admin/events/event-media-form.tsx` manages `event.gallery` as a URL array. Gallery removal deletes the underlying storage file.
- `lib/actions/admin-settings.ts` already provides role checks, validation, audit logging and saving. It currently invalidates `/admin/settings` and `/`, so saving the new hero also needs `/events` invalidation.

## Recommended experience

Keep management in Admin Settings → Page Hero Images. Replace the Events Page card with a dedicated five-slot collage editor. Each numbered slot offers Upload image, Choose from past events, Edit description, and Restore default. Show a preview using the current collage arrangement, with explicit Save and Cancel controls and save errors.

The gallery chooser searches published past events, displays their titles and dates, and opens a thumbnail grid for the selected event. Only gallery photos are selectable. Use the same past-event rule as `/events`, comparing the end date or start date against today's date in Asia/Kathmandu. Include loading, empty and failure states. Fetch gallery data when the chooser opens and paginate event results.

Selections remain fixed until edited. Do not automatically rotate images or replace them when newer events finish. Uploads and gallery selections can be mixed across slots.

## Data and lifecycle decisions

Extend `events_hero` with a versioned `collage` field containing exactly five nullable slots. Null means use that position's existing illustration. Each populated slot contains a source discriminator, URL and editable alt text. Gallery selections additionally contain `eventId`. Keep the existing legacy fields in stored settings to avoid destructive migration, but replace the ineffective Events Page controls with the collage editor.

Use a discriminated type named `EventsHeroSlot` in `lib/types/events-hero.ts`, with upload and event-gallery variants. Store gallery selections as references, without copying files. At save time, check that a gallery URL still belongs to the referenced published past event. At public render time, resolve all selected source events in one query and use defaults for unpublished, missing or removed sources. On image load failure, use the slot's default illustration and its matching alt text. The admin editor must visibly mark unavailable references.

Restoring a hero slot removes its reference only. It must never delete a source gallery photo. Preserve existing gallery deletion behavior and document that removing a selected source photo restores the corresponding default hero image. Direct upload cleanup should follow existing storage conventions without introducing automatic deletion of potentially shared files.

No new database table is expected because site settings already store JSON. Confirm the existing validation registry and storage configuration before implementation.

## Implementation tasks

### 1. Add the typed settings contract and persistence

- [ ] Read the installed Next.js caching/server-action guides and relevant repository instructions before coding.
- [ ] Add `lib/types/events-hero.ts` for the five-slot contract and `lib/events/hero.ts` for the five defaults and settings normalization.
- [ ] Extend `lib/validations/settings.ts` to validate slot count, supported source types, URLs, source IDs and alt text for `events_hero` while preserving legacy values.
- [ ] Add `lib/actions/events-hero.ts` for authenticated gallery lookup and saving. Reuse existing settings role checks and audit logging. Validate source membership on the server, including past-event eligibility, rather than trusting browser input.
- [ ] Update `lib/actions/admin-settings.ts` so a successful Events hero save invalidates `/events`. Return and display save failures without success notifications.
- [ ] Review malformed settings, unauthorized calls, legacy-only settings and removed source images as acceptance cases.

### 2. Connect the public collage

- [ ] Add `getEventsHeroSettings()` in `lib/data/site-settings.ts` to read, normalize and resolve selected gallery references, returning five renderable images with defaults.
- [ ] Load this alongside event listings in `app/(public)/events/page.tsx` and pass the result into `EventsLanding`.
- [ ] Extract the existing collage markup into `components/events/events-hero-collage.tsx`, retaining CSS selectors, clipping shapes, image sizing and loading priorities. Use unique SVG IDs if the preview and public renderer can coexist.
- [ ] Render resolved URLs and descriptions, including load-error fallbacks. Replace the illustration-only figure caption with wording suitable for mixed photos and illustrations.
- [ ] Read the full public accessibility standards before edits. Preserve contrast modes, reduced motion and responsive behavior.
- [ ] Review all-default, mixed-source and broken-image rendering, plus source removal and event unpublishing.

### 3. Add the admin editor and past-event chooser

- [ ] Create `components/admin/settings/events-hero-editor.tsx` for five numbered slots, editable descriptions, upload controls, restore defaults, preview and explicit save/cancel behavior.
- [ ] Create `components/admin/settings/event-gallery-picker.tsx` for search, paginated event selection and gallery thumbnails. Preserve the draft while switching events or closing the chooser.
- [ ] Reuse the existing `FileUpload` and `hero-images` upload configuration after checking their replacement/deletion behavior. Check permitted remote image sources before rendering uploaded URLs.
- [ ] Integrate the editor in `components/admin/settings/site-settings-form.tsx`, replacing the Events entry in the generic single-image form. Preserve other page editors.
- [ ] Show unavailable selections, server validation errors and pending save state. A failed save must retain draft changes.
- [ ] Review mobile layout, keyboard operation, dialog focus return, cancel behavior and a gallery changing while the chooser is open.

## Acceptance and verification

- All five positions can independently use uploads, past-event gallery images or defaults.
- A saved configuration survives reload and appears on `/events` without waiting for its five-minute revalidation interval.
- Upcoming, draft and unpublished events are excluded from the chooser and rejected as gallery sources on save.
- Unavailable source images fall back gracefully and are flagged in the editor.
- Restoring a slot leaves the source event gallery and its storage file intact.
- Existing installations retain the current five illustrations until admins configure the new collage.
- Public collage layout and accessibility modes remain usable on mobile and desktop.

Follow the repository's opt-in verification rule. Do not run formatting, lint, typecheck or test suites unless requested. When authorized, prioritize targeted settings validation and source-resolution tests plus the admin save-to-public-display workflow. Record any manual checks not performed.

## Decisions for review

The proposed defaults are five fixed positions, management within existing site settings, published past events only, and source references with illustration fallbacks after deletion. These are recommendations for this feature rather than existing product requirements. Implementation can proceed in this session after the user reviews the plan.
