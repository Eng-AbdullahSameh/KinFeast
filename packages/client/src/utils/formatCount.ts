/**
 * Every count on the site goes through here, so a page never overflows as the
 * numbers grow: 2785 reads 2.79K, 1250000 reads 1.25M, 3200000000 reads 3.20B.
 *
 * The rule (Dec 31, 2026):
 * - 1000 and above is divided by a thousand, shown with two decimals and K.
 * - Millions use M, billions B, and trillions T for headroom.
 * - The rollover never prints 1000.00K: 999,999 reads 1.00M, and the same at
 *   every boundary.
 * - Below a thousand the number is left exactly as it is.
 *
 * Not for years or dates, the footer phone number, values typed into form
 * fields, time durations (25 min, 150 min) or money. Those keep their own
 * formatting.
 */

const SUFFIXES = ["K", "M", "B", "T"] as const;

export function formatCount(value: number | null | undefined): string {
  if (value == null || !Number.isFinite(value)) return "0";

  const sign = value < 0 ? "-" : "";
  const abs = Math.abs(value);

  if (abs < 1000) return `${sign}${abs}`;

  let tier = Math.floor(Math.log10(abs) / 3);

  if (tier > SUFFIXES.length) tier = SUFFIXES.length;

  let scaled = Number((abs / 1000 ** tier).toFixed(2));

  // 999,999 rounds to 1000.00K; step up a tier instead of printing that.
  if (scaled >= 1000 && tier < SUFFIXES.length) {
    tier += 1;
    scaled = Number((abs / 1000 ** tier).toFixed(2));
  }

  return `${sign}${scaled.toFixed(2)}${SUFFIXES[tier - 1]}`;
}
