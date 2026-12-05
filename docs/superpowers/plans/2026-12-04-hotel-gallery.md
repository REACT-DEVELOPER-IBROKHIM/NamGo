# Hotel Photo Gallery Implementation Plan

**Goal:** Tapping a photo on the hotel card opens it full screen.

**Architecture:** `HotelCard` keeps the opened photo's index. `HotelGallery` is a native `<dialog>` with a scroll-snap list. Opening adds a history entry, so Back closes the gallery.

**Tech Stack:** React 19, Next.js 16, Tailwind 4

**Spec:** `docs/superpowers/specs/2026-12-04-hotel-gallery-design.md`

## Global Constraints

- No new dependency. Existing color tokens only. New labels in English, Uzbek and Russian.
- Don't edit `HotelMap.tsx`, `CityMap.tsx` or the map's `loading.tsx`.
- Don't commit unless the user asks.

## Review Focus

- Closing while zoomed in: the map behind is at its normal size.
- Back, then Forward: the gallery stays closed and the page still works.
- A hotel with one photo: no arrows.
- A photo that fails to load: the placeholder shows, and swiping still works.

`apps/web` has no test runner, so this is checked in headless Chrome at 390px width.

### Task 1: Gallery

**Files:**

- Create: `apps/web/components/map/HotelGallery.tsx`, `apps/web/components/map/ZoomArea.tsx`
- Modify: `apps/web/components/map/HotelCard.tsx`, `apps/web/components/map/HotelPhoto.tsx`
- Modify: `apps/web/lib/i18n/dictionaries/{en,uz,ru}.ts`

- [ ] Add `isFullSize` to `HotelPhoto`: larger Google size, uncropped.
- [ ] Add `ZoomArea({ isActive, children })`: pinch and double-tap zoom up to 4x, reset when inactive.
- [ ] Add `HotelGallery({ hotel, startIndex, onClose })`.
- [ ] Open it from the photos in `HotelCard`.
- [ ] Check every behavior in the spec and every Review Focus line in a browser.
- [ ] Run format, typecheck, test and build.
