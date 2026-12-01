import { useCallback, useState } from "react";

import Sidebar from "../components/ui/Sidebar";
import StatsSection from "../components/dashboard/StatsSection";
import HabitChecklist from "../components/dashboard/HabitChecklist";
import HeatmapSection from "../components/dashboard/HeatmapSection";
import WelcomeCard from "../components/dashboard/WelcomeCard";
import ProgressCircle from "../components/dashboard/ProgressCircle";
import TopStreaks from "../components/dashboard/TopStreak";

import useAsync from "../hooks/useAsync";
import { getDashboard } from "../api/dashboard";
import { getTodayHabits } from "../api/habitLog";

const Dashboard = () => {
  // Bumped whenever the user logs or creates a habit so everything refreshes
  const [version, setVersion] = useState(0);
  const refresh = useCallback(() => setVersion((v) => v + 1), []);

  const dashboard = useAsync(
    async () => (await getDashboard()).data,
    [version],
    { keepPrevious: true },
  );

  const today = useAsync(
    async () => (await getTodayHabits()).data,
    [version],
    { keepPrevious: true },
  );

  // Completion rate over the last 7 days, for the progress circle
  const week = dashboard.data?.weeklyStats ?? [];
  const weekCompleted = week.reduce((sum, day) => sum + day.completed, 0);
  const weekTotal = week.reduce((sum, day) => sum + day.total, 0);
  const weeklyRate = weekTotal ? (weekCompleted / weekTotal) * 100 : 0;

  return (
    <div className="min-h-screen bg-ink">
      {/* SIDEBAR */}
      <Sidebar />

      {/* MAIN CONTENT */}
      <main className="min-h-screen min-w-0 px-4 pb-8 pt-24 sm:px-6 lg:ml-[260px] lg:p-8">
        <div className="space-y-6 sm:space-y-8">
          {/* TOP SECTION */}
          <section className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            <div className="min-w-0 lg:col-span-4">
              <WelcomeCard />
            </div>

            <div className="min-w-0 lg:col-span-8">
              <HeatmapSection refreshKey={version} />
            </div>
          </section>

          {/* STATS SECTION */}
          <section className="min-w-0">
            <StatsSection
              stats={dashboard.data}
              loading={dashboard.loading}
              error={dashboard.error}
              onRetry={dashboard.retry}
            />
          </section>

          {/* BOTTOM SECTION */}
          <section className="grid grid-cols-1 items-start gap-5 xl:grid-cols-12">
            {/* HABIT CHECKLIST */}
            <div className="min-w-0 xl:col-span-8">
              <HabitChecklist
                today={today.data}
                loading={today.loading}
                error={today.error}
                onRetry={today.retry}
                onChanged={refresh}
              />
            </div>

            {/* RIGHT SIDE CARDS */}
            <div className="flex min-w-0 flex-col gap-5 sm:grid sm:grid-cols-2 xl:col-span-4 xl:flex xl:flex-col">
              <div className="min-w-0">
                <ProgressCircle
                  size={190}
                  strokeWidth={14}
                  progress={weeklyRate}
                  loading={dashboard.loading && !dashboard.data}
                />
              </div>

              <div className="min-w-0">
                <TopStreaks
                  habits={dashboard.data?.streakStats?.habits}
                  loading={dashboard.loading}
                />
              </div>
            </div>
          </section>
        </div>
      </main>
    </div>
  );
};

export default Dashboard;
