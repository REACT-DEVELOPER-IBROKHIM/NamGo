# Guide attachments: photos, voice, PDFs

## Why

Visitors often can't name what they're looking at, or can't type comfortably in the app's languages. Letting them show a photo or speak lets the Guide answer "how much is this?" and "what do I do?" the way a local friend would. Today the composer accepts a photo but only shows it in the chat. The Guide never receives it and asks the visitor to name the item instead.

## Goals

- **Photos** reach the Guide. Claude identifies the item and checks prices with the existing tools, so the answer comes with a real price card.
- **Voice**: a mic button turns speech into text in the composer. The visitor can edit it before sending.
- **PDFs** (a ticket, a booking, a receipt) reach the Guide and are read directly.

## Non-goals

- Video, audio files and other file types.
- More than one attachment per message.
- Storing attachments on the server.
- An `identifyProduct` tool. Claude reads the image itself.

## Anti-goals

- Breaking text-only chat on an older web or API deploy.
- Running up AI costs by sending every past photo again on every turn.
- A mic button that does nothing on browsers without speech recognition.

## Constraints

- Web and API deploy separately, so the new request field must be optional (CLAUDE.md).
- Lambda takes about 6 MB per request. Next server actions take 1 MB by default.
- AI budget is about $4. Tests use the scripted fake client, with one live call at the end.

## Approaches

- **Picked: send attachments as base64 inside the existing JSON `POST /assistant`.** This adds no storage and no new infrastructure, and it fits within the size limits once photos are shrunk.
- _Upload to S3 and send a URL._ This handles large files better, but needs a bucket, signed URLs and cleanup. That's too much for a hackathon.
- _Voice transcribed on the server (a paid speech-to-text API)._ This works on every browser, but adds a provider, a cost and the audio upload path. The browser's own speech recognition is free and needs no API change, so it's the first step.

## Design

**Shared types** (`packages/shared`)

```ts
type GuideAttachment =
  | { kind: "image"; mediaType: "image/jpeg"; data: string } // base64
  | { kind: "pdf"; mediaType: "application/pdf"; data: string; name: string };
type AssistantRequest = { message: string; history?: GuideTurn[]; attachment?: GuideAttachment };
```

**API** (`assistant.ts` checks the request, `guide.ts` calls Claude)

- `message` may be empty when an attachment is present. If there's no attachment, the 1–500 character rule still applies.
- An image may be up to 1.5 MB of base64 and a PDF up to 4 MB. Anything larger gets a 400 response.
- The attachment goes on the current user turn only, as a Claude `image` or `document` block, followed by the text.
- The system prompt gains a line: for a photo of goods, name the item and look up its price. If unsure what it is, say so.

**Web**

- **Composer:** the camera button becomes an attach button that accepts `image/*,application/pdf`. Photos are shrunk in the browser to 1568 px on the long side as JPEG (canvas). A PDF shows as a file chip in place of a thumbnail.
- **Voice:** a mic button sits beside the text field, but only where `SpeechRecognition` / `webkitSpeechRecognition` exists. Recognition uses the app language (`uz-UZ`, `ru-RU`, `en-US`). Words stream into the text field, and tapping the button again stops listening. The Guide face shows "listening" while the mic is on.
- `askGuide` passes the attachment through after checking its kind and size. `next.config` sets `serverActions.bodySizeLimit` to `"5mb"`.
- **History:** a past turn that had an attachment is sent as its text plus "(sent a photo)" or "(sent a PDF: name)". The file itself is never sent again. _(my call: keeps cost flat)_
- The chat shows a sent PDF as a chip with its file name.
- The `photoSoon` reply goes away. The i18n strings for attach, PDF and mic labels, plus "only photos and PDFs up to 3 MB", are added in en, uz and ru. If the mic fails, it just stops listening. _(my call)_

## Tests

- **API:** valid image and PDF requests pass the attachment through. Bad kind, bad media type and oversized data each get a 400. An empty message without an attachment still gets a 400. `guide.ts` builds image and document blocks (checked with the scripted fake client).
- **Live:** one call with a real photo before calling it done.

## Left to the builder

- The exact icons for mic and PDF.
- How to label the PDF chip.
- The JPEG quality setting, which should be about 0.8.
