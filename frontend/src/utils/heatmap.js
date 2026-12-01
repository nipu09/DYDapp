// Shared helpers for every heatmap in the app.

// Completion percentage (0-100) to one of five levels (0-4)
export const percentToLevel = (percentage) => {
  const p = Number(percentage) || 0;

  if (p <= 0) return 0;
  if (p < 34) return 1;
  if (p < 67) return 2;
  if (p < 100) return 3;
  return 4;
};

// Local calendar date as YYYY-MM-DD (not UTC, so it doesn't flip near midnight)
export const localDate = (date = new Date()) => date.toLocaleDateString("en-CA");
