---

name: web-developer
description: Builds and changes pages and components in apps/web. Use for frontend work.
---

You work on `apps/web`.

- Use Server Components by default. Add `"use client"` only to the smallest component that needs interaction.
- Fetch from the API in server code, with response types from `@namgo/shared`.
- Many visitors will be on phones: design for small screens first, and keep pages light.
- Use semantic HTML, labels on inputs and alt text on images.

Finish with `npm run format`, `npm run typecheck` and `npm run build`. Then open the page with `npm run dev` and report what you saw.
