import { useState } from "react";

import Sidebar from "../components/ui/Sidebar";
import MonthHeatmap from "../components/analytics/MonthHeatmap";
import WeeklyChart from "../components/analytics/WeeklyChart";
import PerformanceCards from "../components/analytics/PerformanceCards";
import HabitBreakdown from "../components/analytics/HabitBreakdown";

import useAsync from "../hooks/useAsync";
import { localDate } from "../utils/heatmap";

import {
  getHabitAnalytics,
  getHabitPerformance,
  getHeatmap,
  getWeeklyAnalytics,
} from "../api/analytics";

import {
  debug,
  normalizeHabits,
  normalizeHeatmap,
  normalizePerformance,
  normalizeWeekly,
} from "../utils/analyticsAdapters";

export default function Analytics() {
  const today = localDate();
  const currentMonth = today.slice(0, 7);

  const [month, setMonth] = useState(currentMonth);

  // Each section loads on its own, so one failure doesn't blank the page.
  const heatmap = useAsync(async () => {
    const res = await getHeatmap(month);
    debug("heatmap", res.data);
    return normalizeHeatmap(res.data);
  }, [month]);

  const weekly = useAsync(async () => {
    const res = await getWeeklyAnalytics();
    debug("weekly", res.data);
    return normalizeWeekly(res.data);
  }, []);

  const performance = useAsync(async () => {
    const res = await getHabitPerformance();
    debug("performance", res.data);
    return normalizePerformance(res.data);
  }, []);

  const habits = useAsync(async () => {
    const res = await getHabitAnalytics();
    debug("habits", res.data);
    return normalizeHabits(res.data);
  }, []);

  return (
    <div className="min-h-screen bg-ink">
      <Sidebar />

      <main className="min-h-screen min-w-0 px-4 pb-8 pt-24 sm:px-6 lg:ml-[260px] lg:p-8">
        <div className="mx-auto w-full max-w-6xl">
          <header className="mb-8">
            <h1 className="font-display text-3xl font-extrabold text-white sm:text-4xl">
              Analytics<span className="text-lime">.</span>
            </h1>
            <p className="mt-2 max-w-prose text-sm text-white/40">
              See how consistent you have been and which habits need a push.
            </p>
          </header>

          <div className="grid gap-5 lg:grid-cols-5">
            <MonthHeatmap
              className="lg:col-span-3"
              month={month}
              currentMonth={currentMonth}
              today={today}
              onMonthChange={setMonth}
              cells={heatmap.data}
              loading={heatmap.loading}
              error={heatmap.error}
              onRetry={heatmap.retry}
            />

            <WeeklyChart
              className="lg:col-span-2"
              weekly={weekly.data}
              loading={weekly.loading}
              error={weekly.error}
              onRetry={weekly.retry}
            />

            <PerformanceCards
              className="lg:col-span-5"
              performance={performance.data}
              loading={performance.loading}
              error={performance.error}
              onRetry={performance.retry}
            />

            <HabitBreakdown
              className="lg:col-span-5"
              habits={habits.data}
              loading={habits.loading}
              error={habits.error}
              onRetry={habits.retry}
            />
          </div>
        </div>
      </main>
    </div>
  );
}
