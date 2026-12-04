# Guide face: a living, mood-aware avatar

## Why

The Guide tab is easy to miss. A cute face that's quietly alive on every screen draws people to it,
and if its expression follows the chat, the assistant feels present instead of looking like a static icon.

## Goals

- One face, used in all three places: the tab bar icon, the Home `GuideCard`, and the chat avatar.
- Alive when idle: it blinks, glances around, and its outline gently redraws itself (the "living line").
- Expressions you can read at 28px.
- Its mood follows the chat and the user.

## Non-goals / anti-goals

- Not childish: no yellow face, no petals, no big cartoon eyes. Calm, drawn features.
- No new dependencies (no Rive, no Framer Motion).
- Must not distract during reading: motion stays slow and soft, and stops entirely under `prefers-reduced-motion`.

## Look (approved in mockups)

- Cream body `#fffaf5` with a hand-drawn coral (`--color-coral`) outline, about 5.5/100 stroke.
- Ink pill eyes at the "Bigger" size (+30%) with a small white shine. The mouth is scaled ~27% and set lower,
  for clear space between the eyes and mouth at small sizes.
- Pink blush only when happy.
- Living line: the outline morphs between 4 blob shapes over ~2.4s, eased.
- Mockup reference: `.superpowers/brainstorm/*/content/face-border.html` (option 1, local only).

## Moods

| Mood      | When                                                    | Face                                      |
| --------- | ------------------------------------------------------- | ----------------------------------------- |
| idle      | default                                                 | small smile, blinks, glances around       |
| listening | composer has text or a photo                            | eyes look down toward the input           |
| thinking  | waiting for an answer (replaces `logo-thinking`)        | eyes up and to the side, small flat mouth |
| happy     | ~2.5s after a normal answer lands, then idle            | smiling eye arcs, wider smile, blush      |
| serious   | latest reply has a `contacts` card (emergency / report) | narrower eyes, brows, straight mouth      |

Moods switch with a short crossfade or ease, not a hard cut.

## Approaches

- **A · One SVG React component + CSS keyframes + SVG path morph. Chosen.** No dependencies, it matches how
  `TabFlower` and the pull-to-refresh loader already animate, and it's cheap to run on every screen.
- B · Rive state machine. Richest transitions, but ~150KB of runtime and a separate design tool.
- C · Framer Motion. Nice springs, but it's a new dependency, and CSS covers what we need.

## Decided

- `components/guide/GuideFace.tsx`: `<GuideFace mood live className />`, a single 100×100 SVG viewBox, sized by the caller.
  The blink and glance keyframes live in `globals.css` inside the existing `prefers-reduced-motion: no-preference` blocks.
- The mood comes from a small hook over the Guide store. `pending` moves from `GuideChat`'s `useTransition`
  into `useGuideStore`, so the tab-bar face shows _thinking_ even outside the chat. The composer reports
  "has draft" to the store for _listening_.
- The Guide tab icon is 28px; the other tabs keep their sizes.
- `GuideIcon` stays in `icons.tsx` for the "report" starter tile, which is a different use.

## Builder's calls (marked)

- Only the newest guide avatar in the chat is live and mood-aware. Older avatars render a static idle face,
  so a long chat doesn't run dozens of morphing outlines. _(my call)_
- Whether the `TabFlower` bloom still plays when switching to the Guide tab. Keep it unless it clashes visually. _(my call)_
- The face is `aria-hidden`; the tab label and chat text already carry the meaning.
