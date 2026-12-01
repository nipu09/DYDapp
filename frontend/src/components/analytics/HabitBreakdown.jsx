import Panel from "./Panel";

function HabitRow({ habit }) {
  return (
    <li className="rounded-2xl bg-ink p-4">
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate font-medium text-white">{habit.title}</p>
          <p className="text-xs text-white/50">
            {habit.totalCompleted} of {habit.totalScheduled} scheduled days
          </p>
        </div>

        <p className="font-display text-xl font-bold text-white">{habit.rate}%</p>
      </div>

      <div
        className="mt-3 h-2 overflow-hidden rounded-full bg-white/10"
        role="progressbar"
        aria-valuenow={habit.rate}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={`${habit.title} completion rate`}
      >
        <div
          className="h-full rounded-full bg-lime"
          style={{ width: `${Math.min(100, Math.max(0, habit.rate))}%` }}
        />
      </div>

      <div className="mt-3 flex gap-4 text-xs text-white/60">
        <span>
          Current streak{" "}
          <span className="font-semibold text-white">
            {habit.currentStreak} {habit.currentStreak === 1 ? "day" : "days"}
          </span>
        </span>
        <span>
          Longest{" "}
          <span className="font-semibold text-white">
            {habit.longestStreak} {habit.longestStreak === 1 ? "day" : "days"}
          </span>
        </span>
      </div>
    </li>
  );
}

export default function HabitBreakdown({
  habits,
  loading,
  error,
  onRetry,
  className = "",
}) {
  const list = habits ?? [];

  return (
    <Panel
      title="Habit by habit"
      description="Completion rate and streaks since each habit started."
      loading={loading}
      error={error}
      onRetry={onRetry}
      className={className}
    >
      {list.length === 0 ? (
        <p className="rounded-2xl bg-ink p-4 text-sm text-white/60">
          No active habits yet. Create one in My Habits to start tracking.
        </p>
      ) : (
        <ul className="grid gap-3 md:grid-cols-2">
          {list.map((habit, index) => (
            <HabitRow key={habit.id || index} habit={habit} />
          ))}
        </ul>
      )}
    </Panel>
  );
}
