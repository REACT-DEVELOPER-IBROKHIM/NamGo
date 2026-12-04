// The source of truth: other languages must match this shape, or typecheck fails
export const en = {
  meta: { description: "Plan your tour of Namangan" },
  nav: {
    main: "Main",
    explore: "Explore",
    map: "Map",
    trip: "My trip",
    guide: "Guide",
    back: "Back",
  },
  menu: {
    language: "Language",
    current: (menu: string, value: string) => `${menu}: ${value}`,
  },
  currency: {
    open: "Currency converter",
    title: "Currency",
    close: "Close",
    yourCurrency: "Your currency",
    swap: "Swap direction",
    today: (change: string) => `${change} today`,
    banknotes: (code: string) => `Uzbek banknotes in ${code}`,
    source: (date: string) =>
      `Official Central Bank rate for ${date}. Exchange booths and banks may differ slightly.`,
  },
  home: {
    title: "What’s on in Namangan",
    trending: "Trending now",
    alsoInCity: "Also in the city",
    refreshing: "Refreshing…",
    guideTitle: "Not sure about a price?",
    guideBody: "Ask your guide for fair taxi fares, market prices, or help.",
  },
  status: {
    live: "Live now",
    dayOf: (day: number, total: number) => `Day ${day} of ${total}`,
    ended: "Ended",
    opensIn: (days: number) => (days === 1 ? "Opens tomorrow" : `Opens in ${days} days`),
  },
  event: {
    title: "Event details",
    body: (id: string) => `Dates, venues and program highlights for “${id}”.`,
    planVisit: "Plan my visit",
  },
  plan: { body: "Arrival date, days, starting point, travel mode, budget and interests." },
  itinerary: {
    title: "Your itinerary",
    body: "Day-by-day plan with events, meals, sights and parking.",
  },
  map: {
    title: "City map",
    hotels: "Hotels",
    restaurants: "Restaurants",
    restaurantsSoon: "Restaurants coming soon",
    satellite: "Satellite",
    locate: "Show my location",
    youAreHere: "You are here",
    locationErrors: {
      blocked: "Allow location access in your settings",
      notFound: "Couldn’t find your location",
    },
  },
  hotel: {
    types: {
      hotel: "Hotel",
      hostel: "Hostel",
      resort: "Resort",
      bed_and_breakfast: "Bed and breakfast",
      serviced_accommodation: "Serviced accommodation",
      apartment_hotel: "Apartment hotel",
    },
    reviews: (n: number) => (n === 1 ? "1 review" : `${n} reviews`),
    stars: (n: number) => `${n} stars`,
    priceFrom: (price: string) => `From ${price}`,
    perNight: "/ night",
    directions: "Directions",
    call: "Call",
    close: "Close",
  },
  trip: { body: "Your saved plan will show up here." },
  guide: {
    eyebrow: "Your guide in Namangan",
    title: "Ask before you pay",
    intro:
      "I know the usual local prices for taxis and the bazaar, and who to call when something goes wrong.",
    starters: {
      taxi: "Taxi fares",
      prices: "Market prices",
      report: "Report a problem",
      emergency: "Emergency numbers",
    },
    placeholder: "Ask about a price or a problem…",
    send: "Send",
    attach: "Add a photo",
    removePhoto: "Remove photo",
    photo: "Photo",
    thinking: "Guide is typing",
    you: "You",
    som: "so’m",
    demo: "Demo estimate",
    call: (phone: string) => `Call ${phone}`,
    photoSoon:
      "Photo price checks are coming soon. For now, tell me what the item is and I’ll show the usual price.",
    unavailable:
      "I can’t answer right now. Please try again in a moment. In an emergency, call 112.",
    offline: "I couldn’t reach the server. Check your connection and try again.",
  },
  common: { comingSoon: "Coming soon", loading: "Loading" },
  error: {
    title: "Something went wrong",
    body: "We couldn’t load this page. Check your connection and try again.",
    retry: "Try again",
    home: "Go home",
  },
  notFound: {
    title: "This page doesn’t exist",
    body: "The link may be old, or the event has ended.",
    back: "Back to Explore",
  },
};

export type Dictionary = typeof en;
