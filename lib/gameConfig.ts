export const GRID_SIZE = 100;
export const STORE_URL = 'https://sociabuzz.com';
export const PROMO_CODE = 'N3W';
export const MAX_IMAGE_BYTES = 100 * 1024; // 100KB

// Ukuran sisi blok dan harga koin Kuning (berlipat x2, rasio persegi 1:1)
export const SELECTION_TIERS = [
  { size: 5, price: 25 },
  { size: 10, price: 50 },
  { size: 15, price: 100 },
  { size: 20, price: 200 },
  { size: 25, price: 400 },
  { size: 30, price: 800 },
] as const;

export const REGULAR_OVERRIDE_SECONDS = 3 * 60; // 3 menit
export const PREMIUM_PROTECT_DAYS = 14; // 14 hari

export function priceForSize(size: number): number {
  const tier = SELECTION_TIERS.find((t) => t.size === size);
  return tier ? tier.price : SELECTION_TIERS[SELECTION_TIERS.length - 1].price * 2;
}

export function nearestTierSize(size: number): number {
  let best: number = SELECTION_TIERS[0].size;
  for (const t of SELECTION_TIERS) {
    if (size >= t.size) best = t.size;
  }
  return best;
}

export function formatCountdown(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  const d = Math.floor(s / 86400);
  const h = Math.floor((s % 86400) / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  if (d > 0) return `${d}h ${h}j ${m}m`;
  if (h > 0) return `${h}j ${m}m ${sec}d`;
  return `${m}m ${String(sec).padStart(2, '0')}d`;
}

export function formatMMSS(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}
