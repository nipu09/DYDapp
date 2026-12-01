// Adapters: turn the backend's analytics responses into the simple shapes the
// analytics components use. If the backend changes a field name, this is the
// only file to update.

import { percentToLevel } from "./heatmap";

export const debug = (label, data) => {
  if (import.meta.env.DEV) console.log(`[analytics] ${label}`, data);
};

const num = (value, fallback = 0) => {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
};

const weekdayLabel = (date) =>
  new Date(`${date}T00:00:00Z`).toLocaleDateString("en-US", {
    weekday: "short",
    timeZone: "UTC",
  });

// GET /analytics/heatmap?month=YYYY-MM
// -> { month, days: [{ date, completed, total, percentage }] }
// Returns { "YYYY-MM-DD": { date, done, total, level } }
export const normalizeHeatmap = (data) => {
  const byDate = {};

  for (const day of data?.days ?? []) {
    byDate[day.date] = {
      date: day.date,
      done: num(day.completed),
      total: num(day.total),
      level: percentToLevel(day.percentage),
    };
  }

  return byDate;
};

// GET /analytics/weekly
// -> { weeklyStats: [{ date, completed, missed, total, completionRate }],
//      weeklyAverage, previousWeekAverage, trend, change }
export const normalizeWeekly = (data) => {
  const rows = (data?.weeklyStats ?? []).map((day) => ({
    label: weekdayLabel(day.date),
    date: day.date,
    rate: num(day.completionRate),
    completed: num(day.completed),
    total: num(day.total),
  }));

  return {
    rows,
    average: num(data?.weeklyAverage),
    previousAverage: num(data?.previousWeekAverage),
    change: num(data?.change),
    trend: data?.trend ?? "same",
    hasData: rows.some((row) => row.total > 0),
  };
};

// One habit from /analytics/habits or /analytics/performance
export const normalizeHabit = (item) => {
  if (!item) return null;

  return {
    id: String(item.habitId ?? ""),
    title: item.name ?? "Untitled habit",
    rate: Math.round(num(item.completionRate)),
    totalCompleted: num(item.totalCompleted),
    totalScheduled: num(item.totalScheduled),
    currentStreak: num(item.currentStreak),
    longestStreak: num(item.longestStreak),
    frequency: item.frequency ?? "daily",
  };
};

// GET /analytics/habits -> { habits: [...] }
export const normalizeHabits = (data) =>
  (data?.habits ?? []).map(normalizeHabit);

// GET /analytics/performance
// -> { bestPerforming, worstPerforming, mostConsistent, leastConsistent }
//    (each one a habit or null)
export const normalizePerformance = (data) => ({
  best: normalizeHabit(data?.bestPerforming),
  worst: normalizeHabit(data?.worstPerforming),
  longestStreak: normalizeHabit(data?.mostConsistent),
});
