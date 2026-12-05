/** Where Arrow, Home and End move the selection in a row of tabs; null for any other key */
export function tabKeyTarget(key: string, selected: number, last: number): number | null {
  if (key === "ArrowRight") return Math.min(selected + 1, last);
  if (key === "ArrowLeft") return Math.max(selected - 1, 0);
  if (key === "Home") return 0;
  if (key === "End") return last;
  return null;
}
