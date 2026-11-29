export const euro = (n: number) =>
  n.toLocaleString("fr-FR", { style: "currency", currency: "EUR", maximumFractionDigits: 2 });

export const int = (n: number) => Math.round(n).toLocaleString("fr-FR");

export const num1 = (n: number) => (Math.round(n * 10) / 10).toLocaleString("fr-FR");

export function clamp(n: number, min: number, max: number) {
  return Math.min(max, Math.max(min, n));
}
