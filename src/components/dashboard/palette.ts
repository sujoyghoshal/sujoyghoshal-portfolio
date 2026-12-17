/**
 * Fixed categorical order for dashboard charts — colour follows the entity, never its rank.
 * Values come from the `.viz` CSS variables in globals.css (separate light/dark steps).
 * Kept outside the "use client" chart module so server components can import it too.
 */
export const SERIES = ["var(--series-1)", "var(--series-2)", "var(--series-3)", "var(--series-4)", "var(--series-5)", "var(--series-6)", "var(--series-7)", "var(--series-8)"];
