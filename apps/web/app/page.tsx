import type { Place } from "@namgo/shared";

const API_URL = process.env.API_URL ?? "http://localhost:4000";

export default async function Home() {
  const res = await fetch(`${API_URL}/places`, { cache: "no-store" });
  if (!res.ok) throw new Error(`GET /places failed: ${res.status}`);
  const places: Place[] = await res.json();

  return (
    <main>
      <h1>NamGo</h1>
      <ul>
        {places.map((place) => (
          <li key={place.slug}>
            <strong>{place.name}</strong>: {place.description}
          </li>
        ))}
      </ul>
    </main>
  );
}
