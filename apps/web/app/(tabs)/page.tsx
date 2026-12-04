import { getPlaces } from "@/lib/api";

// Temporary: proves the web → API wiring until the events feed replaces it
export default async function HomePage() {
  const places = await getPlaces();

  return (
    <section className="px-5 pt-5">
      <p className="text-eyebrow uppercase text-ink-muted">The City of Flowers</p>
      <h1 className="mt-1.5 font-display text-heading-1">What’s on in Namangan</h1>
      <ul className="mt-6 flex flex-col gap-2.5">
        {places.map((place) => (
          <li key={place.slug} className="rounded-22 bg-card p-4">
            <p className="text-card-title">{place.name}</p>
            <p className="mt-0.5 text-meta text-ink-muted">{place.description}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
