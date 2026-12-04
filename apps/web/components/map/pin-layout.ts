/** What a pin shows next to its icon */
export type PinDetail = "icon" | "label" | "card";

type Point = { x: number; y: number };

// Pixels a pin needs to itself, and the zoom it starts at. Sizes follow HotelPin
const LABEL = { width: 104, height: 40, minZoom: 14 };
const CARD = { width: 184, height: 196, minZoom: 15 };

/**
 * Gives each pin as much detail as fits. Pins only move apart when zooming in, so they only ever gain detail
 * on the way in and lose it on the way out.
 */
export function layoutPins(points: Point[], zoom: number): PinDetail[] {
  const fits = (point: Point, { width, height, minZoom }: typeof LABEL) =>
    zoom >= minZoom &&
    points.every(
      (other) =>
        other === point ||
        Math.abs(other.x - point.x) >= width ||
        Math.abs(other.y - point.y) >= height,
    );

  return points.map((point) => {
    if (fits(point, CARD)) return "card";
    return fits(point, LABEL) ? "label" : "icon";
  });
}
