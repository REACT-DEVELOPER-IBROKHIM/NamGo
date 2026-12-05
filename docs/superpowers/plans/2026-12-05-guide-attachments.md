# Guide Attachments Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Visitors can send the Guide a photo or a PDF, and can speak instead of typing.

**Architecture:** One optional `attachment` (base64) rides on the existing `POST /assistant` JSON. The API checks it and hands it to Claude as an `image` or `document` block on the current turn only. Voice is browser-only: `SpeechRecognition` fills the text field, so it needs no API change.

**Tech Stack:** Hono, `@anthropic-ai/sdk`, Next.js App Router server actions, Zustand, Tailwind, node:test.

**Spec:** `docs/superpowers/specs/2026-12-05-guide-attachments-design.md`

## Global Constraints

- The API change is additive. `attachment` is optional, and text-only requests behave exactly as today.
- The API checks the base64 size: at most 1,500,000 characters for an image and 4,000,000 for a PDF.
- The web app rejects a PDF over 3 MB raw before sending. Photos are shrunk to 1568 px on the long side as JPEG at quality 0.8.
- One attachment per message. Only the current turn carries the file. Past turns carry a text note: `(sent a photo)` or `(sent a PDF: <name>)`.
- The API uses `.ts` import extensions and `import type`, with no enums. `packages/shared` stays types-only.
- Tests use the scripted fake client (`apps/api/test/guide.test.ts`), with one live call total at the end.
- Every user-facing string is added in en, uz and ru.
- No commits unless the user asks. The branch already holds unrelated dish-photo changes, so leave those alone.

## Review Focus

1. **A photo with no text** must reach the Guide and get an answer, not a 400 or the old "name the item" nudge. Pinned in Task 1 and Task 2.
2. **A conversation that continues after a photo** must keep that turn as context ("(sent a photo)"), not drop it as an empty turn. Pinned in Task 3.
3. **A data-URL prefix or junk in `data`** (e.g. `data:image/jpeg;base64,...`) gets a clean 400, not an SDK error that becomes a 503. Pinned in Task 1.
4. **An iPhone HEIC photo or a corrupt image the browser can't decode** shows the "only photos and PDFs" message, not a silent failure. Handled in Task 4 (`readAttachment` returns `"rejected"`).
5. **Leaving the Guide tab while the mic is on** stops recognition and clears the face's listening state. Handled in Task 5 (hook cleanup).

---

### Task 1: Shared types and API request checks

**Files:**

- Modify: `packages/shared/src/index.ts` (next to `GuideTurn`, around line 139)
- Modify: `apps/api/src/assistant.ts`
- Test: `apps/api/test/assistant.test.ts`

**Interfaces:**

- Produces:

  ```ts
  export type GuideAttachment =
    | { kind: "image"; mediaType: "image/jpeg"; data: string }
    | { kind: "pdf"; mediaType: "application/pdf"; data: string; name: string };
  export type AssistantRequest = { message: string; history?: GuideTurn[]; attachment?: GuideAttachment };
  ```

  `AskGuide` now receives `Required<Omit<AssistantRequest, "attachment">> & Pick<AssistantRequest, "attachment">`. Export that as `GuideRequest` from `guide.ts`, replace `Required<AssistantRequest>` in both files, and update the `calls` type in the test.

- [ ] **Step 1: Write failing tests** in `assistant.test.ts`:
  - `"POST /assistant passes a photo on, with or without text"`: post `{ message: "", attachment: { kind: "image", mediaType: "image/jpeg", data: "QUJD" } }`. Expect 200, and `calls.at(-1)` deep-equals `{ message: "", history: [], attachment: {…same}, locale: "en" }`. Do the same with `message: "How much?"`.
  - `"POST /assistant passes a PDF on with its name"`: `{ kind: "pdf", mediaType: "application/pdf", data: "QUJD", name: "ticket.pdf" }`. Expect 200 and the attachment passed through.
  - `"POST /assistant rejects a bad attachment"`: each of these gets 400:
    - `{ message: "" }` (no attachment, empty message, still rejected)
    - kind `"video"`
    - an image with mediaType `"image/png"`
    - a PDF without `name`
    - `data: "data:image/jpeg;base64,QUJD"`
    - an image with `data: "A".repeat(1_500_004)`
    - a PDF with `data: "A".repeat(4_000_004)`
    - a PDF with `name: "x".repeat(201)`
  - The existing tests stay unchanged and must still pass.
- [ ] **Step 2: Run** `npm run db && npm test -w @namgo/api`. Expect the new tests to FAIL.
- [ ] **Step 3: Implement** `readAttachment(value: unknown): GuideAttachment | undefined | string` in `assistant.ts`:
  - It returns `undefined` when there's no attachment, or the error reason as a string.
  - Base64 must match `/^[A-Za-z0-9+/]+={0,2}$/`.
  - Limits: `MAX_IMAGE = 1_500_000`, `MAX_PDF = 4_000_000`, `MAX_NAME = 200`.
  - `readRequest` lets `message` be empty only when an attachment is present. It still caps at 500 characters.
  - Return `attachment` only when present, so the existing deep-equal tests stay green.
- [ ] **Step 4: Run** `npm test -w @namgo/api`. Expect PASS.

### Task 2: Claude sees the attachment

**Files:**

- Modify: `apps/api/src/guide.ts`
- Test: `apps/api/test/guide.test.ts`

**Interfaces:**

- Consumes: `GuideRequest` and `GuideAttachment` from Task 1.
- Produces: no new exports.

- [ ] **Step 1: Write failing tests** using `scripted(answer("…"))`:
  - `"a photo goes to Claude as an image block before the text"`:
    - Call with `{ message: "How much?", history: [], attachment: image }`.
    - The last user message's `content` deep-equals `[{ type: "image", source: { type: "base64", media_type: "image/jpeg", data: "QUJD" } }, { type: "text", text: "How much?" }]`.
  - `"a photo alone is sent without an empty text block"`: with `message: ""`, the content is the image block only.
  - `"a PDF goes as a document block with its name as title"`: `{ type: "document", source: { type: "base64", media_type: "application/pdf", data }, title: "ticket.pdf" }`, then the text block.
  - `"history turns stay plain text"`: with history and an attachment, every earlier message's `content` is a string.
  - Find "the current user message" as the message right before the trailing `{ role: "system" }` one.
- [ ] **Step 2: Run** `npm test -w @namgo/api`. Expect FAIL.
- [ ] **Step 3: Implement** `toContent(message: string, attachment?: GuideAttachment): Anthropic.MessageParam["content"]` in `guide.ts`:
  - With no attachment it returns the plain string, so today's request shape is unchanged.
  - Use it for the current user turn.
  - Add one sentence to `SYSTEM`, after the tools paragraph: `If they send a photo of goods or food, name what it is and look up its price; if you can't tell what it is, say so and ask. If they send a document, use what it says to help.`
- [ ] **Step 4: Run** `npm test -w @namgo/api`. Expect PASS.

### Task 3: Web chat state carries attachments

**Files:**

- Modify: `apps/web/lib/assistant/store.ts`
- Create test: `apps/web/lib/assistant/store.test.ts`

**Interfaces:**

- Produces:

  ```ts
  export type ShownAttachment = { kind: "image"; url: string } | { kind: "pdf"; name: string };
  // user message: { id; role: "user"; text: string; attachment?: ShownAttachment }  (replaces photoUrl)
  export const toHistory: (messages: ChatMessage[]) => GuideTurn[];
  ```

- [ ] **Step 1: Write failing tests** in `store.test.ts`:
  - `"a photo-only turn becomes a note"`: `[{ role:"user", text:"", attachment:{ kind:"image", url:"blob:x" } }]` maps to `[{ role:"user", text:"(sent a photo)" }]`.
  - `"text and a PDF keep both"`: `text:"Is this right?"` with a PDF named `ticket.pdf` maps to `"Is this right? (sent a PDF: ticket.pdf)"`.
  - `"failed replies are left out"`: this keeps the current behavior.
- [ ] **Step 2: Run** `npm test -w @namgo/web`. Expect FAIL.
- [ ] **Step 3: Implement** the type change and `toHistory`. The note is English on purpose: only the model reads it.
- [ ] **Step 4: Run** `npm test -w @namgo/web`. Expect PASS. `npm run typecheck` will fail in `Messages.tsx` and `GuideChat.tsx` until Task 4, which is expected.

### Task 4: Send photos and PDFs from the composer

**Files:**

- Create: `apps/web/lib/assistant/attachments.ts`
- Modify: `apps/web/components/guide/Composer.tsx`, `GuideChat.tsx`, `Messages.tsx`
- Modify: `apps/web/lib/assistant/actions.ts`, `apps/web/lib/api.ts` (only if the type needs it), `apps/web/next.config.ts`
- Modify: `apps/web/components/icons.tsx`, `apps/web/lib/i18n/dictionaries/{en,uz,ru}.ts`

**Interfaces:**

- Consumes: `GuideAttachment` (Task 1) and `ShownAttachment` (Task 3).
- Produces:

  ```ts
  export type Draft = { attachment: GuideAttachment; shown: ShownAttachment };
  export async function readAttachment(file: File): Promise<Draft | "rejected">;
  export function dropDraft(draft?: Draft): void; // revokes the image object URL
  // Composer: onSend(text: string, draft?: Draft) => void
  // actions.ts: askGuide(text: unknown, history: unknown, attachment?: unknown): Promise<AssistantReply>
  ```

- [ ] **Step 1: Implement `readAttachment`**:
  - **Images:** `createImageBitmap(file)`, then a canvas scaled so the long side is ≤ 1568, then `toBlob("image/jpeg", 0.8)`, then base64. `shown.url` is `URL.createObjectURL` of the shrunk blob.
  - **PDFs:** must be ≤ 3 MB. Read as base64. `shown.name` is `file.name`.
  - Anything else, or any decode error, returns `"rejected"`.
- [ ] **Step 2: Update the composer**:
  - Accept `image/*,application/pdf`. Swap `CameraIcon` for a new `AttachIcon` (paperclip, same 24px stroke style as the other icons).
  - Show the image thumbnail as today, or a PDF chip with a new `FileIcon` and the name truncated to one line.
  - On `"rejected"`, show `t.guide.fileRejected` under the input in `text-ink-muted`. Clear the message when the next file is picked or sent.
- [ ] **Step 3: Update `GuideChat.send(input, draft?)`**: store `shown` on the message and pass `draft?.attachment` to `askGuide`. `Messages.tsx` renders the image as today, or the PDF chip, for user turns.
- [ ] **Step 4: Update `askGuide`**:
  - Drop the `photoSoon` early return.
  - If there's no text and no attachment, return `t.guide.unavailable`. This is unreachable from the UI and only guards bad calls.
  - Pass `attachment` through. The API checks it, and a 400 lands in the existing catch.
  - `next.config.ts`: `experimental: { serverActions: { bodySizeLimit: "5mb" } }`, with a one-line comment that a 4 MB base64 PDF plus history has to fit.
- [ ] **Step 5: Update i18n** in all three languages:
  - Change `attach` to "Add a photo or PDF", and rename `removePhoto` to `removeAttachment` ("Remove attachment").
  - Add `pdf: "PDF"` and `fileRejected: "Only photos and PDFs up to 3 MB"`.
  - Delete `photoSoon`.
- [ ] **Step 6: Verify** with `npm run typecheck && npm test && npm run build`. Expect all to pass. With the dev servers and a fake key, check by hand that a photo-only send renders, the request reaches the API (watch the API log), and a 5 MB PDF shows the rejection.

### Task 5: Voice dictation

**Files:**

- Create: `apps/web/lib/assistant/useDictation.ts`
- Modify: `apps/web/components/guide/Composer.tsx`, `icons.tsx`, the dictionaries

**Interfaces:**

- Produces:

  ```ts
  export const SPEECH_LANG: Record<Locale, string> = { en: "en-US", uz: "uz-UZ", ru: "ru-RU" };
  export function useDictation(onText: (transcript: string) => void): {
    supported: boolean; listening: boolean; toggle: () => void;
  };
  ```

- [ ] **Step 1: Implement `useDictation`**:
  - Detect `window.SpeechRecognition ?? window.webkitSpeechRecognition` after mount, so server render and first client render agree and the mic is hidden there.
  - Declare a minimal local type for the recognizer. TypeScript's DOM lib doesn't cover the webkit one.
  - Set `interimResults = true`, `continuous = false`, and `lang = SPEECH_LANG[useLocale()]`.
  - `onresult` calls `onText` with the joined transcript of all results so far. `onend` and `onerror` set `listening` to false.
  - Call `abort()` on unmount.
- [ ] **Step 2: Update the composer**:
  - Show the mic button (new `MicIcon`) between the text field and Send, only when `supported`.
  - When listening, it shows `bg-coral-soft` and has `aria-pressed`.
  - On start, remember the current text as `base`. Then each transcript sets the text to `base ? \`${base} ${transcript}\` : transcript`, capped at 500.
  - `setHasDraft(hasDraft || listening)` so the face listens while the mic is on.
  - i18n: `mic: "Speak"` and `micStop: "Stop listening"` in all three languages. Use them as the aria-label, based on `listening`.
- [ ] **Step 3: Verify** with `npm run typecheck && npm run build`. In Chrome, tap the mic, speak, and the words appear. Tap again and it stops. Switch tabs mid-listen and the face goes back to idle. In Firefox, no mic button shows.

### Task 6: Full check and one live call

- [ ] **Step 1: Run** `npm run format && npm run typecheck && npm test && npm run build`. All must pass.
- [ ] **Step 2: Make one live call** with the real key in `apps/api/.env`. Send a photo of a product that's in the seed data (e.g. plov). Expect a reply that names it and a price card. That's the only live call for this change.
- [ ] **Step 3:** Report the results to the user and ask whether to commit.
