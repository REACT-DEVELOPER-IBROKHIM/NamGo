# NamGo

Tour planner for Namangan city. npm workspaces monorepo, TypeScript, Node 24.

- `apps/web`: Next.js App Router, deployed by Vercel
- `apps/api`: Hono on AWS Lambda, MongoDB native driver
- `packages/shared`: types for the JSON the API returns, used by both apps
- `infra/bootstrap.yaml`: one-time AWS setup, applied by hand

## Commands

- `npm run dev`: MongoDB (Docker, skipped when `apps/api/.env` sets `MONGODB_URI`), API on :4000, web on :4001
- `npm run seed`: add sample places
- `npm run format`, `npm run typecheck`, `npm test`, `npm run build`: run all four before calling a change done. Tests need MongoDB running (`npm run db`).

## Rules

- Web and API deploy separately on merge to `main`, in no fixed order. Keep API changes backward compatible: add fields, and remove old ones in a later PR.
- Only server code in `apps/web` calls the API. There is no CORS setup, and `API_URL` is not exposed to the browser.
- Node runs the API's TypeScript directly: use `.ts` import extensions and `import type`. No enums or parameter properties.
- API tests use the real MongoDB, not mocks.
- The GitHub repo is public. Never commit connection strings or keys.
