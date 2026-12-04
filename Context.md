# NamGo: Project Context for Agents

Read this file before working on anything in this project. It explains what NamGo is, who it is for, what we are building during the hackathon, and the rules to follow while building it.

**Design reference:** [`docs/design/namgo-app-design.html`](docs/design/namgo-app-design.html) shows the visual direction we are leaning towards. It is not final: use it for layout, tone, and flow, not as a pixel-exact spec.

---

## 1. What NamGo is

NamGo is a travel planning app for visitors to **Namangan, Uzbekistan**. A visitor picks an event they want to attend, tells the app how many days they will stay, and gets a complete, personalized plan for the whole trip: how to get there, where to stay, where to park, where to eat, and what to see each day.

The **Namangan International Flower Festival** is the centerpiece of the product. Everything else in the app (other events, places, restaurants, hotels) exists to support a great visit, and the Flower Festival is the visit we design for first.

NamGo has a **second main feature: the Guide assistant**, an AI chat that keeps visitors safe and treated fairly once they are in the city. It tells them the honest local price of a taxi ride or a product, and helps them report a problem to the right people (section 5.10).

**One-line pitch:** Pick an event in Namangan, tell us how long you are staying, and NamGo plans your whole trip with AI, then stays with you as an honest local guide while you are here.

**Context:** Built during a hackathon in the tourism track. Speed and a convincing demo matter more than completeness.

---

## 2. The problem

- Visitors coming for the Flower Festival (domestic and foreign) have no single place to plan the trip. Information about events, hotels, parking, and food is scattered across Telegram channels, government news pages, and map apps.
- The festival runs for weeks and has many events on different days and venues, so it is hard to know what to attend and when.
- During the festival the city is crowded, so parking, accommodation, and restaurant choices become real pain points.
- **Tourists are often overcharged.** Taxi drivers and sellers may quote visitors a higher price than locals pay, and a visitor has no way to know the fair price for a ride or a product.
- **Tourists do not know where to turn when something goes wrong.** They may want to complain about a driver or a seller, or report an incident, but do not know which organization handles it or how to reach them, especially without Uzbek or Russian.

---

## 3. Target users

1. **Domestic tourists** traveling from other regions of Uzbekistan (Tashkent, Fergana, Andijan, etc.), often by car with family.
2. **Foreign tourists** visiting for the festival who do not know the city and may not speak Uzbek or Russian.
3. **Locals** who want to know what is happening in their city this week.

Supported UI languages (target): Uzbek, Russian, English. For the hackathon, English plus one local language is enough.

---

## 4. Core user flow

```
Open app
  -> Home: list of current and upcoming events in Namangan
       (Flower Festival shown as a large hero card at the top)
  -> Tap an event (e.g. Flower Festival)
  -> Event detail page: description, dates, venues, program highlights
  -> "Plan my visit" button
  -> Trip setup:
       - Arrival date and number of days (e.g. 2 days)
       - Starting location (current GPS location or a typed city)
       - Travel mode (own car, bus/train, taxi)
       - Budget level (economy / mid / premium)
       - Interests (food, history, photography, kids, shopping, nightlife)
  -> AI generates the itinerary
  -> Itinerary page:
       - Route from starting point to Namangan
       - Suggested place to stay
       - Day-by-day plan (morning / afternoon / evening blocks)
       - Festival events slotted into the right days
       - Restaurants for meals, parking near each stop
  -> User can edit: swap a restaurant, remove a stop, ask the AI to change something
  -> Save / share the plan

At any point (bottom tab bar, or the map button on an event page)
  -> Map: the whole city on one screen
       - Pins for festival venues, landmarks, food, stays and parking
       - Bottom sheet below the map is a feed of the same places
       - Filter chips change the pins and the feed together
       - Tap a pin or a feed card: details, route there, add to plan

At any point (4th tab in the bottom bar, or the entry card on Home)
  -> Guide assistant: a chat with NamGo's AI guide
       - "How much is a taxi from Tashkent to Namangan?" -> usual price range
       - Photo of a product, or "how much is plov?" -> usual local price range
       - "A driver overcharged me" -> who to contact, and help filing a report
       - "Emergency" -> emergency numbers right away
```

The map and the feed are **one experience, not two separate pages**. Whatever the user filters or selects on the map is what the feed shows, and the other way round.

---

## 5. Features

### 5.1 Events feed (Home)

- List of events happening in Namangan, sorted by date.
- **Flower Festival gets priority placement**: large hero card, banner, countdown to opening when it is upcoming, "Live now" badge when it is running.
- Other events appear as smaller cards (concerts, exhibitions, sports, food events).
- Filters: date range, category.

### 5.2 Event detail

- Name, dates, main venue(s), short description, photo gallery.
- Program highlights by day (for the festival: opening car parade, exhibitions, concerts, food events, etc.).
- Map of venues.
- Primary call to action: **Plan my visit**.

### 5.3 Trip planner (AI itinerary)

- Input: event, arrival date, number of days, starting location, travel mode, budget, interests.
- Output: a structured, day-by-day itinerary (see the data model in section 8).
- Each item has a time slot, place, type (event, sight, meal, hotel, parking, transfer), short reason, and coordinates.
- The user can chat with the planner to adjust ("make day 2 more relaxed", "I want plov for lunch", "we have kids").

### 5.4 Getting there

- Route from the user's current location (or chosen city) to Namangan.
- Show distance and estimated travel time for the selected travel mode.
- Inside the city, routes between consecutive itinerary stops.

### 5.5 Stay

- Hotel and guesthouse suggestions near the festival venues, filtered by budget.
- Show distance to the main venue and whether parking is available.

### 5.6 Parking

- Parking spots near each itinerary stop, with a simple availability indicator.
- For the hackathon, availability can be mocked (clearly labeled as demo data).

### 5.7 Food and trending

- Restaurant suggestions for each meal slot, matched to budget and location.
- **"Trending now" section**: popular dishes or places right now (example: a specific dish at a specific restaurant that is getting attention). Shown as a pop-up card or a horizontal carousel on Home and inside the itinerary.

### 5.8 Famous places

- Must-see places in Namangan (parks, historical sites, bazaars, viewpoints) that the planner can include in free time slots.

### 5.9 City map (map + feed in one)

- A full-screen map of Namangan with a draggable bottom sheet. The sheet is a feed of places, and it always matches what the map shows.
- **Pin categories**, each with its own shape and color from the brand's flower geometry:
  - Festival: the main venue (Babur Park), event locations, the parade route
  - Landmarks: historical and famous places (see section 6.1)
  - Food: restaurants and cafes, with trending ones highlighted
  - Stay: hotels and guesthouses
  - Parking: parking spots with an availability indicator
- **Filter chips** at the top (All, Festival, Landmarks, Food, Stay, Parking) filter the pins and the feed at the same time.
- **Selecting** a pin highlights its feed card, and tapping a feed card highlights its pin. The selected place shows a callout with "Route" and "Add to plan".
- **Festival layer**: during the festival, the main venue area and event locations are drawn as a highlighted zone, and events show what is on now or next.
- **Search** for a place by name.
- **"Locate me"** button that centers the map on the user.
- Itinerary stops can also be shown on the map as a numbered route for the selected day.
- Map tiles and routing come from a third-party provider (see section 9). The places themselves (pins, categories, trending flags) come from our own data, so the map stays the same whichever provider we use.

### 5.10 Guide assistant (safety and fair prices)

The second main feature. A chat where the visitor asks NamGo's AI guide for help in any situation they hit in the city. It is a guide for **safety and fair treatment**, not for sightseeing (the planner covers that).

- **Where it lives:** the 4th tab in the bottom bar ("Guide"), plus an entry card on Home under the festival hero. The card must stay smaller than the hero.
- **Fair taxi fares:** "How much is a taxi from Tashkent to Namangan?" or "from the bazaar to Babur Park". The answer is a **price range** (usual low to usual high), not one number, plus tips (agree the price before you get in, shared taxi vs. private). When we have no data for the exact route, estimate from the nearest known route or from distance, and say it is an estimate.
- **Fair product prices:** the visitor names a product or sends a photo of it. The guide answers with the usual local price range at Namangan markets and shops, and how to bargain politely.
- **Reports and complaints:** the visitor describes what happened (overcharged, rude driver, lost item, theft, unsafe situation). The guide works out how serious it is and answers with the right organization, its phone number or contact, and what to tell them. Later the guide can draft or file the report itself, or place the call.
- **Emergencies:** any message that sounds like an emergency gets the emergency numbers first, before anything else.
- **Languages:** the guide answers in the UI language. Foreign tourists are the main audience, so English must always work.
- **Honesty:** every price shows where it comes from and how fresh it is. Demo data is labeled as a demo estimate in the UI.

**Build stages**

1. **Done (v1, demo):** the chat screen, answered by a rule-based responder over demo price data.
2. **Now:** the API's `POST /assistant` runs an LLM (Claude Haiku 5.5 while building) with the tools in section 7: `get_fare_range`, `get_price_range` and `get_contacts`, over the `prices` and `contacts` collections (`npm run seed`). Cards are built from tool results, never from the model's text. The web app sends recent turns as `history`, and shows a short "try again, or call 112" message when the API fails. Photos are accepted, but the guide asks the visitor to name the item.
3. **Later:** photo recognition for products, price data from real sources (local markets, taxi apps, crowd reports), drafting and filing reports for the visitor.

---

## 6. Flower Festival background (verified facts)

Use these facts in copy and seed data. Do not invent extra statistics. If something is not listed here, mark it as a placeholder or look it up from an official source.

- The festival has been held in Namangan since 1961. The first edition was a flower exhibition in August 1961.
- It is held every year, except 2020 (pandemic).
- Namangan is widely called the "City of Flowers".
- The 2026 edition was the **65th International Flower Festival**, held **May 24 to July 12, 2026** (50 days).
- The main venue is **Babur Park** (Zahiriddin Muhammad Babur Park of Culture and Recreation) and the surrounding area.
- The 2026 program included more than 150 cultural, educational, and sports events, concerts, and Fashion Week 2026. More than 150 million flower seedlings were planted across the city.
- The festival traditionally opens with a decorated car parade through the city streets.
- The 2026 edition set a Guinness World Record for a flower planting composition in and around Babur Park.

### 6.1 Verified landmarks for the map and planner

- **Babur Park** (Zahiriddin Muhammad Babur Park of Culture and Recreation): the main festival venue, named after Babur, who was born in the Fergana Valley.
- **Mullah Kyrgyz Madrasah**: built in 1910 by the local architect Usto Kyrgyz, in the bazaar area.
- **Khodja Amin Kabri Mausoleum**: an 18th-century mausoleum known for its carved terracotta facade, close to the Mullah Kyrgyz Madrasah.
- **Chorsu bazaar**: the central market, around the Mullah Kyrgyz Madrasah.
- **Afsonalar Vodiysi ("Valley of Legends")**: listed by Uzbekistan's official tourism site as one of the city's places to see.

Exact coordinates must come from the map provider or a verified source, never typed from memory.

Sources: Wikipedia (Namangan), Wikivoyage (Namangan), uzbekistan.travel (Namangan, Khoja Amin mausoleum).

**Important:** festival dates change every year (recent editions opened in late May and ran from about one month to 50 days). Never hardcode dates in logic. Store them as event data.

Sources:

- gov.uz, Namangan region: "The 65th International Flower Festival will take place in Namangan" (May 2026)
- gov.uz, Uzbektourism: "Winners of the 65th International Flower Festival honored in Namangan" (July 2026)
- gov.uz, Namangan region: "Namangan included in the Guinness World Records" (2026)
- RFE/RL photo report on the Namangan Flower Festival
- Wikipedia: Flower Festival in Uzbekistan

---

## 7. AI agent design

The planner is an LLM agent with tools. It should never make up places, prices, or availability. It must only use data returned by tools.

### Suggested tools

| Tool                                            | Purpose                                                                         |
| ----------------------------------------------- | ------------------------------------------------------------------------------- |
| `getEvent(eventId)`                             | Event details, dates, venues, daily program                                     |
| `listPlaces({ category, near, budget })`        | Sights, restaurants, cafes                                                      |
| `listHotels({ near, budget, checkIn, nights })` | Accommodation options                                                           |
| `listParking({ near })`                         | Parking spots and availability                                                  |
| `getRoute({ from, to, mode })`                  | Distance, duration, polyline                                                    |
| `getTrending()`                                 | Currently trending dishes and places                                            |
| `listMapPlaces({ categories, bounds })`         | Everything to show on the map inside the visible area, for the given categories |

### Guide assistant tools

The Guide assistant (section 5.10) is a second agent with its own tools. The same rule applies: it never makes up a price, a phone number or an organization. If a tool returns nothing, it says it does not know.

| Tool                                        | Purpose                                                                    |
| ------------------------------------------- | -------------------------------------------------------------------------- |
| `getFareRange({ from, to, mode })`          | Usual low and high fare for a route, with source and last-updated date     |
| `getPriceRange({ item })`                   | Usual local price range for a product or dish at markets and shops         |
| `identifyProduct({ imageUrl })`             | What product a photo shows, so `getPriceRange` can be called (later stage) |
| `getContacts({ topic, severity })`          | The right organizations and how to reach them for a report or emergency    |
| `fileReport({ topic, description, place })` | Save a report, or send it to the organization when they accept it (later)  |

Guide replies are structured too: short text, plus optional cards (price range, contacts) and suggested follow-up questions. The `AssistantReply` type in section 8 is the contract.

### Agent behavior

- Fit festival events into the days the user is in town first, then fill gaps with sights, meals, and rest.
- Respect realistic timing: travel time between stops, meal times, not too many stops per day.
- Keep evenings for festival concerts and shows when the program has them.
- Return **structured JSON** matching the `Itinerary` type below, never free text only. The frontend renders the JSON.
- Include a one-sentence `reason` per item so the user understands the choice.
- When editing an existing plan, return the full updated itinerary.

---

## 8. Data model (TypeScript sketch)

```ts
type EventCategory = "festival" | "concert" | "exhibition" | "sport" | "food" | "other";

interface CityEvent {
  id: string;
  title: string;
  category: EventCategory;
  isFeatured: boolean; // true for the Flower Festival
  startDate: string; // ISO date
  endDate: string;
  venues: Venue[];
  description: string;
  images: string[];
  program?: ProgramItem[];
}

interface ProgramItem {
  date: string;
  startTime: string;
  title: string;
  venueId: string;
}

interface Venue {
  id: string;
  name: string;
  lat: number;
  lng: number;
}

type PlaceType = "sight" | "restaurant" | "cafe" | "hotel" | "parking" | "venue";

// Map filter groups (what the chips on the map screen show)
type MapCategory = "festival" | "landmark" | "food" | "stay" | "parking";

interface MapPin {
  id: string;
  category: MapCategory;
  refId: string; // id of the Place, Venue or ProgramItem it points to
  title: string;
  subtitle?: string; // e.g. "Main festival venue", "On now: evening concert"
  lat: number;
  lng: number;
  isTrending?: boolean;
}

interface Place {
  id: string;
  type: PlaceType;
  name: string;
  lat: number;
  lng: number;
  priceLevel?: 1 | 2 | 3;
  tags: string[];
  isTrending?: boolean;
  trendingNote?: string; // e.g. "Everyone is ordering the somsa here this week"
  parkingAvailable?: boolean;
}

interface TripRequest {
  eventId: string;
  arrivalDate: string;
  days: number;
  origin: { lat: number; lng: number; label: string };
  travelMode: "car" | "bus" | "train" | "taxi";
  budget: "economy" | "mid" | "premium";
  interests: string[];
}

type ItineraryItemType = "transfer" | "event" | "sight" | "meal" | "hotel" | "parking" | "free";

interface ItineraryItem {
  startTime: string;
  endTime: string;
  type: ItineraryItemType;
  placeId?: string;
  programItemId?: string;
  title: string;
  reason: string;
}

interface ItineraryDay {
  date: string;
  items: ItineraryItem[];
}

interface Itinerary {
  id: string;
  request: TripRequest;
  arrivalRoute: { distanceKm: number; durationMin: number; polyline?: string };
  stay?: { placeId: string; nights: number };
  days: ItineraryDay[];
}

// Guide assistant (section 5.10). Lives in packages/shared
type AssistantCard =
  | { kind: "price"; title: string; min: number; max: number; unit: string; source: DataSource }
  | { kind: "contacts"; title: string; contacts: { name: string; phone: string; note?: string }[] };

interface AssistantReply {
  text: string;
  card?: AssistantCard;
  suggestions?: string[]; // follow-up questions shown as chips
}
```

---

## 9. Tech stack (default, change if the team decides otherwise)

The repo is an npm workspaces monorepo on Node 24 and TypeScript. `CLAUDE.md` at the root has the commands and deploy rules.

- **Frontend (`apps/web`):** Next.js App Router, deployed by Vercel. Tailwind CSS v4 with the NamGo design tokens in `app/styles/tokens.css`. Zustand for client state. Mobile-first layout (most users will be on phones).
- **Server data in the frontend:** only server code in `apps/web` calls the API; `API_URL` is never exposed to the browser and there is no CORS. Fetch in server components. When a client component needs async data (React Query), it calls a Next.js route handler or server action, never the API directly.
- **Backend (`apps/api`):** Hono on AWS Lambda, MongoDB with the native driver. Keep API changes backward compatible, because web and API deploy separately.
- **Shared types (`packages/shared`):** the types for the JSON the API returns, used by both apps. The data model in section 8 belongs here as it gets built.
- **AI:** LLM with tool calling for the planner. API keys live only on the backend, never in the frontend.
- **Maps and routing:** a third-party provider, to be decided by the team. Options that work in Uzbekistan include Yandex Maps, 2GIS, and Google Maps. Wrap it behind our own small map layer (a `<CityMap>` component that takes `MapPin[]`, plus a backend `getRoute` service) so the provider can be swapped without touching screens. Style the map tiles in muted tones so our colored pins stand out. Keep the selected category and selected pin in Zustand so the map and the feed share one source of truth.
- **Data for the hackathon:** seed data in MongoDB, added by `npm run seed` (events, places, hotels, parking, trending). Real integrations come later.

---

## 10. Hackathon MVP scope

**Must have for the demo**

1. Home with events list and the Flower Festival as the hero card.
2. Flower Festival detail page.
3. Trip setup form (days, origin, budget, interests).
4. AI-generated day-by-day itinerary rendered as a timeline plus a map.
5. Trending dishes/places carousel.
6. City map with category pins and the feed in a bottom sheet, filtered together.
7. Guide assistant tab: a working chat that answers taxi fare, market price, report and emergency questions (rule-based v1 is enough for the demo).

**Nice to have**

- Itinerary stops drawn as a route on the map.
- Chat to edit the itinerary.
- Parking availability indicator.
- Language switcher.
- Share plan as a link.
- Guide assistant on a real LLM, and photo price checks.

**Out of scope for now**

- Real hotel booking or payments.
- User accounts beyond a simple local save.
- Live parking sensors.

---

## 11. Demo script (target)

1. Open NamGo. The Flower Festival hero card is the first thing on screen.
2. Tap it and show the festival page with program highlights.
3. Tap "Plan my visit": arriving from Tashkent by car, 2 days, mid budget, interests: food and photography.
4. Show the generated plan: route to Namangan, hotel near Babur Park with parking, day 1 and day 2 timelines with festival events, meals, and sights.
5. Show a trending dish card popping up in the plan.
6. Open the Map tab: tap "Festival" to see the venue zone, then "Landmarks", then tap the Mullah Kyrgyz Madrasah card and show its pin and route.
7. (If built) ask the AI "make the second day more relaxed" and show the updated plan.
8. Open the Guide tab: ask "How much is a taxi from Tashkent?" and show the fare range card. Then type "a driver overcharged me" and show the contacts card.

---

## 12. Rules for agents working on this project

- **Do not add tests unless explicitly asked.**
- **No fabricated real-world data.** Seed data may be fictional for the demo, but it must be clearly marked as demo data in the code (for example `source: 'demo'`). Real facts about Namangan and the festival must come from section 6 or an official source.
- Keep the Flower Festival visually dominant on Home. Do not let other events compete with it.
- Mobile-first UI. Test layouts at phone width.
- Keep AI output structured (JSON validated against the types above) so the UI never breaks on free text.
- Keep secrets (LLM keys, map keys) in backend environment variables only.
- Prefer small, working increments over large unfinished features. A working demo beats a half-built feature list.
- When something in this file is unclear or missing, ask the team instead of guessing on product decisions.

---

## 13. Open questions for the team

- Which map/routing provider are we using, and does its free tier cover the demo?
- Which LLM provider and model?
- Which local language ships first, Uzbek or Russian?
- Do we have any real data partners (hotels, restaurants, city tourism office) for the demo, or is it all seed data?
- Is the trending section curated by us or generated from some signal (reviews, social posts)?
- Where do the Guide assistant's prices come from after the demo (market visits, taxi apps, crowd reports), and how often are they refreshed?
- Which organizations handle tourist complaints in Namangan (tourist police, regional tourism department, consumer protection), and what are their verified contacts?
- Can the guide file reports or place calls for the visitor, and does any organization accept reports from us directly?
