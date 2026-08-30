const ARS = new Intl.NumberFormat("es-AR", {
  style: "currency",
  currency: "ARS",
  maximumFractionDigits: 0,
});

export function formatArs(value: number): string {
  return ARS.format(value);
}

export function pct(value: number, total: number): number {
  return total === 0 ? 0 : Math.round((value / total) * 100);
}
