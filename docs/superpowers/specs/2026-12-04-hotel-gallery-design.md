# Hotel photo gallery: design

Status: approved 2026-12-04.

## Intent

Visitors should be able to see a hotel's photos close up. The hotel card only shows a small, cropped
strip.

## Scope

- **In:** a full-screen viewer opened from the photos on the hotel card.
- **Out:** a grid of all photos, API changes, and storing photos ourselves.
- **Must not:** take people off the map, or leave the page zoomed in after closing.

## Approaches

- **A. The browser's own dialog and swiping (picked).** No new dependency.
- **B. A gallery library.** Adds weight for little gain.
- **C. A separate page.** Takes people off the map.

## Behavior

- Tapping a photo opens that photo, uncropped. Swiping shows the others, and a counter shows the position.
- Pinch or double-tap zooms. Moving to another photo resets the zoom.
- ✕, Escape and the browser's Back button all close it, and the hotel card is still open behind it.
- On a computer, arrow keys and on-screen arrows change the photo.
- Google photos load in a larger size. Yandex photos keep their stored size.
