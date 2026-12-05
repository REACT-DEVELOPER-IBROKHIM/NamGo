# NamGo

Tour planner for Namangan city.

## Run it locally

You need Node 24, plus either Docker (for a local MongoDB) or a MongoDB connection string. To use a connection string, copy `apps/api/.env.example` to `apps/api/.env` and fill in `MONGODB_URI`, and `npm run dev` skips Docker.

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

## Hotels API

Read-only. Hotels live in the Atlas database and `npm run seed` doesn't add them, so a local Docker database shows an empty map.

| Endpoint              | Returns                                                             |
| --------------------- | ------------------------------------------------------------------- |
| `GET /hotels`         | `{ data, meta }`, filtered, sorted and paged                        |
| `GET /hotels/near`    | Hotels around a point, nearest first, each with `distance_m`        |
| `GET /hotels/filters` | Types, cities, amenities and stars with counts, and the price range |
| `GET /hotels/:slug`   | One hotel, or 404                                                   |

- **`/hotels` filters:** `q`, `type`, `city`, `stars`, `min_stars`, `min_rating`, `price_min`, `price_max`, `has_price=true`, `amenities`. `type` and `amenities` take comma-separated lists.
- **`/hotels` sorting and paging:** `sort` is `rating`, `price`, `reviews` or `name`, with `-` in front for descending. Hotels without a value come last. `limit` is 20 by default and 50 at most.
- **`/hotels/near`:** needs `lat` and `lng`. Also takes `radius_km` (3 by default, 50 at most), `type`, `min_rating` and `limit`.
- Bad parameters return 400 with `{ "error": "..." }`. Prices are whole UZS per night.

```sh
curl "http://localhost:4000/hotels?type=hotel,hostel&min_rating=4.5&sort=price"
curl "http://localhost:4000/hotels/near?lat=41.0007&lng=71.6683&radius_km=1"
curl "http://localhost:4000/hotels/filters"
curl "http://localhost:4000/hotels/milliy-hotel"
```

## Restaurants API

Read-only, over the 94 restaurants, cafes, fast food places, canteens and tea houses in the Atlas `restaurants` collection, scraped from Google Maps and Yandex Maps. `npm run seed` doesn't add them.

| Endpoint                   | Returns                                                                              |
| -------------------------- | ------------------------------------------------------------------------------------ |
| `GET /restaurants`         | `{ data, meta }`, filtered, sorted and paged                                         |
| `GET /restaurants/near`    | Restaurants around a point, nearest first, each with `distance_m`                    |
| `GET /restaurants/filters` | Types, cuisines, services and cities with counts, and the range of `price.max`       |
| `GET /restaurants/:slug`   | One restaurant with every field, plus `open_now` (`true`, `false` or `null`), or 404 |

- **`/restaurants` filters:** `q` (name or other spellings), `type`, `cuisine` (any of them, any case), `services` (all of them), `min_rating`, `min_reviews`, `max_price` (budget per person), `has_price=true`, `has_photos=true`, `open_now=true`. `type`, `cuisine` and `services` take comma-separated lists.
- **`/restaurants` sorting and paging:** `sort` is `rating`, `reviews`, `price` or `name`, with `-` in front for descending, and `-reviews` by default. Price sorts on `price.max`. Places without a value come last. `limit` is 20 by default and 50 at most.
- **`/restaurants/near`:** needs `lat` and `lng`. Also takes `radius_km` (2 by default, 30 at most), `type`, `cuisine`, `min_rating`, `open_now=true` and `limit`. Places whose pin is only the city centre are left out unless `include_imprecise=true`.
- **Open now** uses Tashkent time and follows hours that run past midnight. `open_now=true` leaves out places whose hours are unknown, and its results aren't cached.
- List and nearby results leave out `alt_names`, `links` and `category`. Prices are whole UZS per person. Show `price.label` as it is.

```sh
curl "http://localhost:4000/restaurants?type=restaurant,cafe&cuisine=Uzbek&min_reviews=50&sort=-rating"
curl "http://localhost:4000/restaurants?max_price=100000&open_now=true"
curl "http://localhost:4000/restaurants/near?lat=41.0007&lng=71.6683&radius_km=1"
curl "http://localhost:4000/restaurants/filters"
curl "http://localhost:4000/restaurants/oqtepa-lavash-namangan-1"
```

## Sights API

Read-only, over the sightseeing places in Namangan city and region in the `sights` collection: monuments, mosques, pilgrimage sites, museums, parks, bazaars, crafts, nature spots and festivals. They come from web research. Each fact is from a page listed in the place's `sources`, and fields no source states are `null`.

The data lives in [apps/api/data/sights.json](apps/api/data/sights.json). `npm run seed:sights` checks the whole file, then adds places whose slug isn't in the database yet. It never changes places already there, and touches no other collection. It writes to the database `MONGODB_URI` points at, or to local Docker without it.

| Endpoint                 | Returns                                                                   |
| ------------------------ | ------------------------------------------------------------------------- |
| `GET /sights`            | `{ data, meta }`, filtered, sorted by name and paged                      |
| `GET /sights/categories` | `{ data, meta }`: all 15 categories with counts, including zeros          |
| `GET /sights/near`       | `{ data, meta }`: places around a point, nearest first, with `distance_m` |
| `GET /sights/map`        | GeoJSON `FeatureCollection` of places with a location, for map pins       |
| `GET /sights/:slug`      | `{ data, meta }`: one place with every field, including `sources`, or 404 |

- **Language:** every endpoint takes `lang` (`en`, `uz` or `ru`, English by default) and returns `name` and `description` in it, English where a translation is missing. Lists sort by the name in that language.
- **`/sights` filters:** `category` (comma-separated), `district`, `city`, `tag` (comma-separated, any of them), `q` (the name in any language, or a tag). `district` and `city` match the whole value in any case, and any apostrophe matches Uzbek's ʻ, so `To'raqo'rg'on` finds `Toʻraqoʻrgʻon`. Places in the city have the district `Namangan city`.
- **Paging:** `page`, and `limit` (20 by default, 100 at most).
- **`/sights/near`:** needs `lat` and `lng`. Also takes `radius` in metres (5000 by default, 100000 at most), `category`, `limit` and `precise_only=true`. Places without a location never appear. Many points are only the town or village a place is in (`location_precise: false`), and `precise_only=true` leaves those out.
- `opening_hours` and `entry_fee` are free text as the source gives them, e.g. `"Mon–Fri 09:00–18:00"`, `"Free"`.
- Indexes (unique `slug`, `category` + `name`, `district`, `tags`, 2dsphere `location`) are created by the seed, and by the API on its first request after a start.
- **`/sights/map`:** takes `category`, `has_model=1` (only places with a 3D model) and `lang`. Each feature has `title` in that language, `name` in all three, `category`, `district` and `model3d` (or `null`). Served as `application/geo+json`.
- Bad parameters return 400 with `{ "error": "..." }`.

### 3D models

Six places have a stylized 3D model (`.glb`, real metres, +Y up, facade toward +Z) in [apps/web/public/models](apps/web/public/models). The website serves them with a one-year immutable cache, so a changed model needs a new file name. A place stores `model3d.path`, and the API returns `model3d.url`: `MODEL_BASE_URL` plus the path, or `/` plus the path when it's unset, which the browser loads from the website. `heading_deg` turns the model clockwise from facing south, and `scale` multiplies its size.

To add the models and OpenStreetMap points to a database seeded before them, run [apps/api/scripts/update-sights-3d.mongosh.js](apps/api/scripts/update-sights-3d.mongosh.js). It's safe to run again, and keeps any `heading_deg` or `scale` changed in the database:

```sh
mongosh "$MONGODB_URI" --file apps/api/scripts/update-sights-3d.mongosh.js
```

Locations © OpenStreetMap contributors (ODbL).

```sh
curl "http://localhost:4000/sights?category=historical,religious&lang=uz"
curl "http://localhost:4000/sights?district=Chust&tag=knives,spring"
curl "http://localhost:4000/sights?q=медресе&lang=ru"
curl "http://localhost:4000/sights/categories"
curl "http://localhost:4000/sights/near?lat=41.0007&lng=71.6683&radius=50000"
curl "http://localhost:4000/sights/akhsikent?lang=ru"
curl "http://localhost:4000/sights/map?has_model=1&lang=uz"
```

## ATMs API

Read-only, over 10 ATMs in Namangan city in the `atms` collection: Ipak Yo'li Bank, SQB, AVO and Paynet. Each point is an OpenStreetMap node, linked in its `source`. Locations © OpenStreetMap contributors (ODbL).

The data lives in [apps/api/data/atms.json](apps/api/data/atms.json). `npm run seed:atms` checks the whole file, then adds ATMs whose slug isn't in the database yet. Like the sights seed, it never changes ATMs already there and touches no other collection.

| Endpoint    | Returns                                     |
| ----------- | ------------------------------------------- |
| `GET /atms` | `{ data, meta }`: every ATM, sorted by bank |

- `opening_hours` has the same shape as a restaurant's: `open` and `close` per weekday, `00:00` to `24:00` for around the clock, or `null` when unknown.
- `phone` is the bank's helpline, or `null`.

## Dishes and trip planner API

Dishes and trip templates come from `npm run seed`. Restaurants and hotels live only in Atlas, so a local database plans trips without meal suggestions, and a picked dish comes back in `unplaced` as `not_available`. Every endpoint except `POST /trips/shared`, which stores no text, takes `lang` (`en`, `uz` or `ru`, English by default).

| Endpoint                | Returns                                                                     |
| ----------------------- | --------------------------------------------------------------------------- |
| `GET /dishes`           | All dishes, sorted by name in the requested language                        |
| `GET /dishes/:slug`     | One dish with the restaurants that serve it, or 404                         |
| `POST /trips/arrange`   | A day-by-day trip for the given preferences and picks                       |
| `GET /trips/templates`  | Ready-made trips in rank order                                              |
| `POST /trips/shared`    | Saves a trip layout and returns 201 `{ "id" }`, a 12-character base62 id    |
| `GET /trips/shared/:id` | `{ id, prefs, trip }`: the saved trip, arranged again in the language asked |

- **Keep-order mode:** send `layout` (one array of stops per day, as a trip returns it) with `POST /trips/arrange` and the visitor's order is kept: only times, travel, warnings and cost are worked out again, and of the picks only the hotel is read. Auto plans are timed the same way, so sending a trip's own `layout` back gives the same days.
- **`unplaced`:** picks that didn't go in, each with a reason: `closed` (closed at every time it could go), `no_room` (the days are full, or its day was cut from a saved layout), `not_available` (not in the data, or a dish no restaurant serves) and `not_on_dates` (an event that doesn't run on the trip's dates).
- **`warnings`** on a stop: `closed` (closed for some of it, or an event that doesn't run that day), `hours_unknown` (its hours aren't known) and `late` (an event kept at its start time though the stops before it end too late to get there; a day's first stop is never late).
- **Dishes:** a meal says "Serves …" only at a restaurant on the dish's own list. One found by cuisine says it usually has the dish, and in `GET /dishes/:slug` such places have `confirmed: false`.
- **Preferences not used yet:** `vegetarian`, `interests` and `withKids` are accepted for the web pick screen and the coming AI planner, but this rule-based planner doesn't use them to arrange a trip.
- **Limits:** a body is at most 32 KB (413 above that), with up to 7 days, 10 people and 40 picks. Bad or non-JSON bodies return 400 with `{ "error": "..." }`. Unknown fields are ignored.
- **Share links:** `POST /trips/shared` stores only `prefs`, `layout` and an optional `hotel` slug, never the text. `GET` re-arranges the layout against current data, so the text follows `lang`, and doesn't check dates, so past trips still open. An unknown or malformed id returns 404. Links expire 365 days after they are made.
- The share-link expiry index (and unique `slug` indexes on `dishes` and `trip_templates`) is created on the first request after a deploy, and by `npm run seed`. Run `npm run seed` with the Atlas `MONGODB_URI` to create it ahead of time.

```sh
curl "http://localhost:4000/dishes?lang=ru"
curl "http://localhost:4000/dishes/wedding-plov"
curl -X POST "http://localhost:4000/trips/arrange?lang=uz" -H "content-type: application/json" \
  -d '{"prefs":{"startDate":"2026-12-07","days":1,"people":2,"withKids":false,"withElders":false,"pace":"normal","budget":"mid","vegetarian":false,"interests":[]},"picks":[{"kind":"dish","slug":"wedding-plov"}]}'
curl "http://localhost:4000/trips/templates?lang=en"
curl -X POST "http://localhost:4000/trips/shared" -H "content-type: application/json" \
  -d '{"prefs":{"startDate":"2026-12-07","days":1,"people":2,"withKids":false,"withElders":false,"pace":"normal","budget":"mid","vegetarian":false,"interests":[]},"layout":[[{"kind":"rest"}]]}'
curl "http://localhost:4000/trips/shared/aB3dE5gH7jK9?lang=ru"
```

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
