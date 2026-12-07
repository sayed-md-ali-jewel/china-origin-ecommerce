export function formatBDT(amount: number | undefined | null): string {
  const safe = typeof amount === "number" && !Number.isNaN(amount) ? amount : 0;
  return `৳${new Intl.NumberFormat("en-BD", {
    maximumFractionDigits: 0,
  }).format(Math.round(safe))}`;
}
