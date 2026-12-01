import { Flame, Trophy } from "lucide-react";

const MEDALS = ["🥇", "🥈", "🥉"];

// habits comes from the dashboard: streakStats.habits
const TopStreaks = ({ habits = [], loading = false }) => {
  const top = [...habits]
    .filter((habit) => habit.currentStreak > 0)
    .sort(
      (a, b) =>
        b.currentStreak - a.currentStreak || b.longestStreak - a.longestStreak,
    )
    .slice(0, 3);

  return (
    <section className="w-full rounded-4xl border border-white/10 bg-panel p-6">
      {/* HEADER */}
      <div className="mb-6 flex items-center justify-between">
        <div>
          <div className="flex items-center gap-2">
            <Trophy size={20} className="text-lime" />
            <h2 className="font-display text-xl font-extrabold text-white">
              Top 3 Streaks
            </h2>
          </div>
          <p className="mt-1 text-sm text-white/40">
            Your habits with the longest current streak.
          </p>
        </div>

        <span className="rounded-full bg-lime/10 px-3 py-1 text-xs font-bold text-lime">
          Current
        </span>
      </div>

      {/* STREAK LIST */}
      {loading && habits.length === 0 ? (
        <div className="space-y-4" aria-hidden="true">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-[74px] animate-pulse rounded-2xl bg-ink" />
          ))}
        </div>
      ) : top.length === 0 ? (
        <p className="rounded-2xl bg-ink p-4 text-sm text-white/50">
          No active streaks yet. Complete a habit today to start one.
        </p>
      ) : (
        <ul className="space-y-4">
          {top.map((habit, index) => (
            <li
              key={habit.habitId}
              className="flex items-center justify-between gap-3 rounded-2xl border border-white/5 bg-ink p-4 transition hover:border-grape/40"
            >
              <div className="flex min-w-0 items-center gap-4">
                <span className="text-2xl">{MEDALS[index]}</span>

                <div className="min-w-0">
                  <h3 className="truncate font-bold text-white">
                    {habit.habitName}
                  </h3>
                  <p className="text-xs text-white/40">
                    Longest: {habit.longestStreak}{" "}
                    {habit.longestStreak === 1 ? "day" : "days"}
                  </p>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-2">
                <Flame size={20} className="text-grape" />
                <span className="font-display text-lg font-extrabold text-lime">
                  {habit.currentStreak}
                </span>
                <span className="text-xs text-white/40">
                  {habit.currentStreak === 1 ? "day" : "days"}
                </span>
              </div>
            </li>
          ))}
        </ul>
      )}

      {/* FOOTER */}
      <p className="mt-5 text-center text-xs text-white/30">
        Consistency is the key to building great habits.
      </p>
    </section>
  );
};

export default TopStreaks;
