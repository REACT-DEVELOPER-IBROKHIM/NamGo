# NamGo

Tour planner for Namangan city.

## Run it locally

You need Node 24, plus either Docker (for a local MongoDB) or a MongoDB connection string. To use a connection string, put it in `apps/api/.env` as `MONGODB_URI=...` and `npm run dev` skips Docker.

```sh
npm install
npm run dev
```

In a second terminal, run `npm run seed` once to add sample places, events and trending dishes, then open http://localhost:4001.

The 2026 Flower Festival is over, so to see it as live, set a demo date in `apps/web/.env.local`:

```sh
DEMO_TODAY=2026-06-04
```

The app then treats that date as today. Leave it unset to use the real date. Set it in Vercel too for the demo deployment.

| Command             | What it does                     |
| ------------------- | -------------------------------- |
| `npm run format`    | Fix formatting and lint problems |
| `npm run typecheck` | Check types                      |
| `npm test`          | Run tests (needs `npm run db`)   |
| `npm run build`     | Build both apps                  |

## How changes ship

1. Open a pull request. GitHub Actions runs lint, types, tests and builds, and Vercel posts a preview link.
2. Merge to `main`. GitHub Actions deploys the API to AWS, and Vercel deploys the website.

Preview sites use whichever `API_URL` is set for previews in Vercel.

## First-time production setup

Do these once, in order.

1. **MongoDB Atlas:** create a cluster in Frankfurt (`eu-central-1`) and a database user with a long random password. Under Network Access allow `0.0.0.0/0`, because Lambda has no fixed IP address.
2. **AWS:** open [CloudShell in Frankfurt](https://eu-central-1.console.aws.amazon.com/cloudshell/home?region=eu-central-1) and run:

   ```sh
   curl -O https://raw.githubusercontent.com/REACT-DEVELOPER-IBROKHIM/NamGo/main/infra/bootstrap.yaml
   aws cloudformation deploy --stack-name namgo-bootstrap --template-file bootstrap.yaml --capabilities CAPABILITY_NAMED_IAM
   aws cloudformation describe-stacks --stack-name namgo-bootstrap --query "Stacks[0].Outputs"
   ```

3. **GitHub:** in the repo folder, save the Atlas connection string and the `DeployRoleArn` from step 2:

   ```sh
   gh secret set MONGODB_URI
   gh variable set AWS_ROLE_ARN
   ```

4. **First API deploy:** run `gh workflow run ci.yml`. The API address appears in the run summary.
5. **Vercel:** import this repo, set Root Directory to `apps/web`, and add `API_URL` with the address from step 4.
6. **Protect `main`:** in GitHub under Settings > Rules, require a pull request and the `check` status.

To add the sample places to production: `MONGODB_URI="<connection string>" npm run seed`.
