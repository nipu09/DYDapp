import { Habit } from "../models/habit.model.js";
import { HabitLog } from "../models/habitLog.model.js";
import { AIInsight } from "../models/aiInsight.model.js";

import { isScheduled } from "../utils/habitSchedule.js";

import {
  previousDate,
} from "../utils/dateUtils.js";

import {
  calculateCurrentStreak,
} from "../utils/streakUtils.js";

import {
  generateHabitReport,
} from "./ai.service.js";


// GENERATE LAST 7 DATES
const getLastSevenDates = (today) => {
  const dates = [];

  let date = today;

  for (let i = 0; i < 7; i++) {
    dates.unshift(date);
    date = previousDate(date);
  }

  return dates;
};


// GENERATE WEEKLY HABIT STATISTICS
const calculateWeeklyHabitStats = ({
  habits,
  logs,
  dates,
  today,
}) => {
  const logsMap = new Map();

  for (const log of logs) {
    const habitId = log.habitId.toString();

    if (!logsMap.has(habitId)) {
      logsMap.set(habitId, []);
    }

    logsMap.get(habitId).push(log);
  }

  return habits.map((habit) => {
    const habitLogs =
      logsMap.get(habit._id.toString()) || [];

    const logMap = new Map();

    for (const log of habitLogs) {
      logMap.set(log.date, log.status);
    }

    let totalScheduled = 0;
    let totalCompleted = 0;

    for (const date of dates) {
      if (!isScheduled(habit, date)) {
        continue;
      }

      totalScheduled++;

      if (logMap.get(date) === "done") {
        totalCompleted++;
      }
    }

    const completionRate = totalScheduled
      ? Math.round(
          (totalCompleted / totalScheduled) * 100,
        )
      : 0;

    const currentStreak = calculateCurrentStreak(
      habitLogs,
      habit,
      today,
    );

    return {
      habitName: habit.title,
      frequency: habit.frequency,

      completedLast7Days: totalCompleted,
      scheduledLast7Days: totalScheduled,

      completionRate,
      currentStreak,
    };
  });
};


// A refresh inside this window returns the saved report instead of calling the AI again
const REFRESH_COOLDOWN_MS = 10 * 60 * 1000;

// Convert a saved AIInsight document into the API response shape
const formatInsight = (insight, cached) => ({
  report: insight.insights.summary,
  strengths: insight.insights.strengths,
  improvements: insight.insights.weaknesses,
  suggestions: insight.insights.suggestions,
  generatedAt: insight.generatedAt,
  cached,
});

// GENERATE WEEKLY AI COACH REPORT
// One report is saved per user per day. Pass refresh = true to regenerate it.
export const generateWeeklyCoachReport = async ({
  userId,
  today,
  refresh = false,
}) => {
  // 1. Get active habits
  const habits = await Habit.find({
    userId,
    isActive: true,
    isArchived: false,
  });

  // 2. Handle users without active habits
  if (!habits.length) {
    return {
      report:
        "You haven't created any active habits yet. Start with one small habit this week!",

      strengths: [],

      improvements: [],

      suggestions: ["Choose one simple habit to get started."],

      generatedAt: new Date(),
      cached: false,
    };
  }

  // 3. Return today's saved report when possible
  const saved = await AIInsight.findOne({
    userId,
    type: "weekly",
    "period.endDate": today,
  });

  if (saved) {
    const age = Date.now() - new Date(saved.generatedAt).getTime();

    if (!refresh || age < REFRESH_COOLDOWN_MS) {
      return formatInsight(saved, true);
    }
  }

  // 4. Generate last 7 dates
  const dates = getLastSevenDates(today);

  // 5. Fetch all historical logs needed for streak calculation
  const logs = await HabitLog.find({
    userId,
    habitId: {
      $in: habits.map((habit) => habit._id),
    },
    date: {
      $lte: today,
    },
  }).sort({ date: 1 });

  // 6. Calculate weekly statistics
  const habitStats = calculateWeeklyHabitStats({
    habits,
    logs,
    dates,
    today,
  });

  // 7. Generate AI report
  const report = await generateHabitReport({
    period: {
      startDate: dates[0],
      endDate: today,
    },

    habits: habitStats,
  });

  // 8. Save the report for the rest of the day
  const scheduledTotal = habitStats.reduce(
    (sum, habit) => sum + habit.scheduledLast7Days,
    0,
  );

  const completedTotal = habitStats.reduce(
    (sum, habit) => sum + habit.completedLast7Days,
    0,
  );

  const bestHabit = [...habitStats].sort(
    (a, b) => b.completionRate - a.completionRate,
  )[0];

  const insight = await AIInsight.findOneAndUpdate(
    {
      userId,
      type: "weekly",
      "period.endDate": today,
    },
    {
      $set: {
        userId,
        type: "weekly",
        period: { startDate: dates[0], endDate: today },
        insights: {
          summary: report.report,
          strengths: report.strengths,
          weaknesses: report.improvements,
          suggestions: report.suggestions,
        },
        statistics: {
          completionRate: scheduledTotal
            ? Math.round((completedTotal / scheduledTotal) * 100)
            : 0,
          totalCompletions: completedTotal,
          bestHabit: bestHabit?.habitName ?? "",
        },
        generatedAt: new Date(),
      },
    },
    { new: true, upsert: true, setDefaultsOnInsert: true },
  );

  return formatInsight(insight, false);
};
