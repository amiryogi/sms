/**
 * Number formatting shared by the marks ledger page and its print sheet.
 * Marks may arrive as numbers or as Prisma Decimal strings.
 */

/** A mark without trailing zeros: 45, 45.5, 45.25. */
export const formatMark = (value, fallback = "—") => {
  if (value === null || value === undefined || value === "") return fallback;
  const n = Number(value);
  if (!Number.isFinite(n)) return fallback;
  return String(Number(n.toFixed(2)));
};

/** A figure with a fixed number of decimals (percentage, GPA). */
export const formatFixed = (value, decimals = 2, fallback = "") => {
  if (value === null || value === undefined || value === "") return fallback;
  const n = Number(value);
  return Number.isFinite(n) ? n.toFixed(decimals) : fallback;
};
