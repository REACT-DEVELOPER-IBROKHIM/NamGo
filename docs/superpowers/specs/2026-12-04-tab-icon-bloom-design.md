# Tab icon bloom: design

Status: approved 2026-12-04.

## Intent

Switching tabs should feel smooth and unlike other apps. When a tab becomes active, a flower opens
in the festival colors and folds into that tab's icon. It ties the tab bar to the City of Flowers.

## Scope

- **In:** the tab bar, on every switch between Explore, Map and My trip, including browser Back.
- **Out:** animating the screens themselves, and changing the icons' final look.
- **Must not:** delay navigation, or stutter while the Map screen loads.

## Approaches

- **A. Each icon does its job.** The needle swings, the map unfolds, the calendar flips. Most
  personality, but every new tab needs its own animation.
- **B. Drawn by hand.** The icon sketches itself in coral. Simplest, but familiar.
- **C. Flower turns into the icon (picked).** One animation works for every tab. The icon is hidden
  for about half a second on each switch.

## Behavior

1. The light pill glides to the new tab in about 0.5s. Its front edge arrives first, so it stretches.
2. The flower opens over the first 0.35s: six petals in coral, pink and sun, with an ink center.
3. From about 0.4s the flower spins closed while the icon grows out of it. All done by 0.95s.

Details not covered by the mockup:

- Nothing plays on page load or when tapping the tab that is already active.
- A quick second tap moves straight on to the newest tab.
- With reduced motion turned on, tabs switch instantly, as they do today.
- Labels and screen reader behavior stay the same.

## Build notes

- CSS animations with the existing color tokens, and no new dependency. React's view transitions
  were ruled out because they skip browser Back.
- Changes go in `components/TabBar.tsx`, `app/globals.css` and a new flower component.
- The active tab must look right before JavaScript loads.
- Check it in a browser at phone width, especially the switch to Map.
- How the pill finds its position is left to the implementation plan.
