import { Target, TrendingUp, Flame, CheckCircle2 } from "lucide-react";

import StatsCard from "./StatCard";

const StatsSection = ({ stats, loading, error, onRetry }) => {
  if (loading && !stats) {
    return (
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="h-36 animate-pulse rounded-3xl bg-panel" />
        ))}
      </div>
    );
  }

  if (error || !stats?.todayStats) {
    return (
      <div role="alert" className="rounded-3xl bg-panel p-5 text-sm text-white/60">
        {error || "Unable to load statistics."}{" "}
        {onRetry && (
          <button
            type="button"
            onClick={onRetry}
            className="font-bold text-lime underline underline-offset-2"
          >
            Try again
          </button>
        )}
      </div>
    );
  }

  const { totalHabits, completedToday, pendingToday } = stats.todayStats;
  const monthly = stats.monthlyStats;

  const cards = [
    {
      title: "Scheduled today",
      value: totalHabits,
      subtitle: "Habits on today's list",
      icon: Target,
      color: "lime",
    },
    {
      title: "This month",
      value: `${Math.round(monthly?.completionRate ?? 0)}%`,
      subtitle: `${monthly?.completed ?? 0} of ${monthly?.total ?? 0} check-ins done`,
      icon: TrendingUp,
      color: "grape",
    },
    {
      title: "Still to do",
      value: pendingToday,
      subtitle: pendingToday === 0 ? "All done for today" : "Keep the chain alive",
      icon: Flame,
      color: "dark",
    },
    {
      title: "Done today",
      value: `${completedToday}/${totalHabits}`,
      subtitle: `Best streak: ${stats.streakStats?.bestStreak ?? 0} days`,
      icon: CheckCircle2,
      color: "lime",
    },
  ];

  return (
    <section className="w-full">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((item) => (
          <StatsCard key={item.title} {...item} />
        ))}
      </div>
    </section>
  );
};

export default StatsSection;
