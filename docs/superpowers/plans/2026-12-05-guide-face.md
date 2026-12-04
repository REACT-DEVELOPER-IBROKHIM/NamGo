# Guide Face Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the Guide's tab icon, Home card icon and chat avatar with one living, mood-aware drawn face.

**Architecture:** A pure `guideMood()` function derives the mood from the Guide store (pending, draft, last reply). A client hook feeds it to `<GuideFace>`, a 100×100 SVG: CSS keyframes handle the blink and glance, and SMIL `<animate>` morphs the outline (the "living line"). Only "live" faces animate; older chat avatars are static.

**Tech Stack:** Next.js App Router, React 19, Zustand 5, Tailwind 4, `node --test` with native TS.

**Spec:** `docs/superpowers/specs/2026-12-05-guide-face-design.md`

## Global Constraints

- No new dependencies.
- Not childish: cream body `#fffaf5`, coral outline (`var(--color-coral)`), ink features, pink blush only when happy.
- Eyes at the "Bigger" scale `S = 1.3`; mouth scale `1 + (S-1)*0.9`; eyes shifted up 3, mouth down 3 (viewBox units).
- Living line: 4 blob paths, 2.4s loop, eased `keySplines=".45 0 .55 1"`.
- All motion off under `prefers-reduced-motion: reduce` (the face still shows its mood).
- The face is `aria-hidden`.
- Commits only once the user has said to commit (user preference); otherwise stop at each commit step and stage.
- Before calling it done: `npm run format`, `npm run typecheck`, `npm test`, `npm run build`.

## Review Focus

1. **A failed/offline reply** must not look happy. → test in Task 1.
2. **Sending while a draft exists:** the draft clears and the face goes straight to _thinking_ (pending beats listening). → test in Task 1.
3. **A serious reply is followed by leaving the chat:** the face stays serious on the tab bar until the next message, then returns to normal. → test in Task 1.
4. **Leaving the Guide tab mid-draft:** the face must not stay stuck on _listening_. Composer clears `hasDraft` on unmount. → manual check in Task 4.
5. **Reduced motion:** no blink, no glance, no outline morph, and no layout jump on hydration. → manual check in Task 4.

---

### Task 1: Mood logic and store state

**Files:**

- Create: `apps/web/lib/assistant/mood.ts`
- Create: `apps/web/lib/assistant/mood.test.ts`
- Modify: `apps/web/lib/assistant/store.ts`
- Modify: `apps/web/package.json` (add `"test": "node --test 'lib/**/*.test.ts'"`)
- Modify: `apps/web/tsconfig.json` (add `"allowImportingTsExtensions": true`, so the test can import `./mood.ts`)

**Interfaces:**

- Produces:
  - `type GuideMood = "idle" | "listening" | "thinking" | "happy" | "serious"`
  - `const HAPPY_MS = 2500`
  - `type MoodInput = { pending: boolean; hasDraft: boolean; last?: ChatMessage; lastReplyAt?: number }`
  - `guideMood(input: MoodInput, now: number): GuideMood`
  - Store additions: `pending: boolean; setPending(v: boolean): void; hasDraft: boolean; setHasDraft(v: boolean): void; lastReplyAt?: number` (`add()` sets `lastReplyAt = Date.now()` for guide messages)
  - `ChatMessage` guide variant gains `failed?: true`

Rule order in `guideMood`: pending → `thinking`; hasDraft → `listening`; last is a guide message with `failed` → `idle`; last guide reply's `card?.kind === "contacts"` → `serious`; `now - lastReplyAt < HAPPY_MS` → `happy`; else `idle`.

- [ ] **Step 1: Write the failing tests** in `mood.test.ts` (`node:test` + `node:assert/strict`, import `./mood.ts` with `import type` for types):
  - `idle with nothing going on`: `guideMood({pending:false, hasDraft:false}, 0) === "idle"`
  - `thinking beats listening`: `{pending:true, hasDraft:true}` → `"thinking"`
  - `listening while drafting`: `{pending:false, hasDraft:true}` → `"listening"`
  - `happy right after a reply, idle after HAPPY_MS`: guide reply `{text:"ok"}`, `lastReplyAt:1000`; `now=1000+HAPPY_MS-1` → `"happy"`; `now=1000+HAPPY_MS` → `"idle"`
  - `serious for contacts and stays serious`: reply with `card:{kind:"contacts", title:"t", contacts:[]}`, `lastReplyAt:0`, `now=1e9` → `"serious"`
  - `failed reply is never happy`: guide message `{failed:true, reply:{text:"offline"}}`, `lastReplyAt:1000`, `now=1001` → `"idle"`
  - `only a guide reply can be happy`: last = user message, `lastReplyAt:1000`, `now=1001`, not pending → `"idle"`

- [ ] **Step 2: Run** `npm test -w @namgo/web`. Expected: FAIL (module `./mood.ts` not found).

- [ ] **Step 3: Implement `guideMood`** in `mood.ts` (types only from `./store.ts` / `@namgo/shared` via `import type`, so Node can run it without the store's runtime), then add the store fields above to `store.ts`.

- [ ] **Step 4: Run** `npm test -w @namgo/web` and `npm run typecheck -w @namgo/web`. Expected: all 7 pass, no type errors.

- [ ] **Step 5: Commit** (see Global Constraints) `feat(web): derive the Guide's mood from chat state`

### Task 2: `GuideFace` component and its motion

**Files:**

- Create: `apps/web/components/guide/GuideFace.tsx`
- Create: `apps/web/lib/useReducedMotion.ts`
- Modify: `apps/web/app/globals.css` (new `/* Guide face */` section)

**Interfaces:**

- Consumes: `GuideMood` from Task 1.
- Produces:
  - `GuideFace(props: SVGProps<SVGSVGElement> & { mood?: GuideMood; live?: boolean })`: defaults `mood="idle"`, `live=false`. Sized by the caller (`className="size-7"` or `width/height="100%"`).
  - `useReducedMotion(): boolean`: `useSyncExternalStore` over `matchMedia("(prefers-reduced-motion: reduce)")`; server snapshot `true`.

Geometry (viewBox `0 0 100 100`; values come from the approved mockup `face-border.html`, option 1):

- Blobs (same command structure, so they can morph):
  `M50 5 C77 4 96 22 95 50 C95 78 76 96 49 95 C22 95 4 77 5 50 C6 23 24 6 50 5Z`
  `M52 3 C80 6 97 25 94 52 C92 79 73 97 47 94 C20 93 3 74 6 47 C8 21 26 4 52 3Z`
  `M48 6 C75 2 94 20 96 48 C97 76 78 94 51 96 C24 97 6 79 4 52 C3 25 22 8 48 6Z`
  `M51 4 C79 5 95 24 95 51 C94 77 75 95 50 96 C23 96 5 76 5 49 C5 22 23 4 51 4Z`
- Body: blob 1, fill `#fffaf5`, stroke coral, width 5.5. When `live && !reduced`, child `<animate attributeName="d" dur="2.4s" repeatCount="indefinite" calcMode="spline" values="b1;b2;b3;b4;b1">` with 4 keySplines `.45 0 .55 1`.
- Pill eye at `(x, y0)` with base height `h`: `y = y0-3`, `w = 8*S`, `hh = h*S`, rect rx `w/2`, plus a white shine circle at `(x+w*.18, y-hh*.25)`, r `w*.2`.
- Mouth group: `translate(0 3) translate(50 64) scale(1.27) translate(-50 -64)`.
- Moods (stroke ink, round caps):
  - idle: eyes (38,46),(62,46) h13 inside a `.face-look` group; mouth `M41 62 Q50 70 59 62` w4
  - listening: idle's eyes and mouth, with the eye group translated `(0 4)` (looking down at the composer)
  - happy: arcs `M31 45 Q38 36 45 45 M55 45 Q62 36 69 45` w4.5; mouth `M39 60 Q50 73 61 60` w4.5; blush ellipses (27,59),(73,59) rx6 ry3.5, pink, opacity .55
  - thinking: eyes h11 in a group translated `(4 -4)`; mouth `M45 65 L56 63` w4
  - serious: eyes (38,47),(62,47) h10; brows `M31 32 L44 34 M69 32 L56 34` w3.5; mouth `M43 64 L57 64` w4
- Eyes get class `face-eye` (blink). The mood group is keyed by mood with class `face-mood` (fade in on change).

CSS (inside `@media (prefers-reduced-motion: no-preference)`, scoped to `.guide-face[data-live]`):

- `.face-eye`: `transform-box: fill-box; transform-origin: center;` blink 4.2s infinite, `scaleY(.08)` at 95%
- `.face-look`: glance 7s ease-in-out infinite (`translate(4px,-1px)` at 48–60%, `translate(-3px,0)` at 68–78%)
- `.face-mood`: fade/scale-in 0.2s on mount

- [ ] **Step 1: Implement** `useReducedMotion` and `GuideFace` as above. The root `<svg>` gets `className="guide-face …"`, `data-live={live || undefined}`, `aria-hidden="true"`, `viewBox="0 0 100 100"`, `overflow-visible`.
- [ ] **Step 2: Add the CSS** and remove the now-unused `.logo-thinking` rules (and its comment) from `globals.css`.
- [ ] **Step 3: Check it visually:** temporarily render all 5 moods, live and static, on the Guide page; confirm in the browser (`npm run dev`, :4001/guide) that they match the mockup, then remove the temporary render.
- [ ] **Step 4: Run** `npm run typecheck -w @namgo/web`. Expected: clean.
- [ ] **Step 5: Commit** `feat(web): add the GuideFace drawn avatar`

### Task 3: Wire the face into the tab bar, Home and chat

**Files:**

- Create: `apps/web/components/guide/LiveGuideFace.tsx` (`"use client"`)
- Create: `apps/web/lib/assistant/useGuideMood.ts`
- Modify: `apps/web/components/TabBar.tsx`, `apps/web/components/home/GuideCard.tsx`, `apps/web/components/guide/Messages.tsx`, `apps/web/components/guide/GuideChat.tsx`, `apps/web/components/guide/Composer.tsx`

**Interfaces:**

- Consumes: `guideMood`, `HAPPY_MS`, store fields (Task 1); `GuideFace` (Task 2).
- Produces:
  - `useGuideMood(): GuideMood`: reads the store, calls `guideMood(…, Date.now())`, and while a reply is still within `HAPPY_MS` sets one timeout to re-render when the window ends.
  - `LiveGuideFace(props: SVGProps<SVGSVGElement>)`: `<GuideFace {...props} mood={useGuideMood()} live />`

- [ ] **Step 1: Implement `useGuideMood` and `LiveGuideFace`.**
- [ ] **Step 2: GuideChat:** replace `useTransition` with an async `send` that calls `setPending(true)`, awaits `askGuide`, and in `finally` calls `setPending(false)`. Read `pending` from the store. On catch, add the guide message with `failed: true`.
- [ ] **Step 3: Composer:** report `hasDraft` (`text.trim() !== "" || photoUrl !== undefined`) to the store in an effect, and reset it to `false` on unmount.
- [ ] **Step 4: TabBar:** Guide tab `Icon: LiveGuideFace`, plus a new optional `iconSize` on `Tab` (`"size-7"` for Guide). The icon span uses it in both states; the other tabs keep `size-5` / `size-5.5`. Keep `TabFlower`.
- [ ] **Step 5: GuideCard:** replace the coral-soft circle and `GuideIcon` with `<LiveGuideFace className="size-11 flex-none" />`.
- [ ] **Step 6: Messages:** the pending row and the latest guide message (`m === last && !pending`) use `<LiveGuideFace className="mt-1 size-7.5 flex-none" />`; older guide messages use a static `<GuideFace className="mt-1 size-7.5 flex-none" />`. Drop the `Logo` import here (it stays in use by HomeHeader and PullToRefresh).
- [ ] **Step 7: Run** `npm run typecheck -w @namgo/web` and `npm test -w @namgo/web`. Expected: clean, 7 pass.
- [ ] **Step 8: Commit** `feat(web): the Guide's face follows the chat everywhere`

### Task 4: Verify in the app

- [ ] **Step 1: Run** `npm run format && npm run typecheck && npm test && npm run build` from the repo root (tests need `npm run db`). Expected: all pass.
- [ ] **Step 2: In the browser** (`npm run dev`, :4001), check each item:
  - Home: the card face blinks, glances and has a living outline. The tab bar face is 28px and alive in both active and inactive states.
  - Guide: typing shows _listening_; sending shows _thinking_ (in the chat and on the tab bar); a price answer shows _happy_ for about 2.5s, then _idle_; "emergency" shows _serious_.
  - Leave the Guide tab while typing (Review Focus 4): the tab face returns to idle.
  - Older chat avatars are static.
  - With reduced motion turned on in the OS: no motion anywhere, moods still visible, no jump on load (Review Focus 5).
- [ ] **Step 3: Commit** any fixes; `git add docs/superpowers` for the spec and plan.
