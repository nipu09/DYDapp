import Panel from "./Panel";

function Highlight({ title, hint, habit, value, accent, emptyText }) {
  return (
    <div className="rounded-2xl bg-ink p-4">
      <div className="mb-3 flex items-center gap-2">
        <span
          className="h-2.5 w-2.5 rounded-full"
          style={{ background: accent }}
          aria-hidden="true"
        />
        <div>
          <h3 className="font-display font-bold text-white">{title}</h3>
          <p className="text-xs text-white/50">{hint}</p>
        </div>
      </div>

      {habit ? (
        <div className="flex items-center justify-between gap-3">
          <span className="min-w-0 truncate text-sm text-white">{habit.title}</span>
          <span
            className="shrink-0 font-display text-lg font-bold"
            style={{ color: accent }}
          >
            {value}
          </span>
        </div>
      ) : (
        <p className="text-sm text-white/55">{emptyText}</p>
      )}
    </div>
  );
}

export default function PerformanceCards({
  performance,
  loading,
  error,
  onRetry,
  className = "",
}) {
  const best = performance?.best ?? null;
  const worst = performance?.worst ?? null;
  const streak = performance?.longestStreak ?? null;

  // With a single habit, "best" and "needs attention" are the same habit
  const showWorst = worst && worst.id !== best?.id;

  return (
    <Panel
      title="What's working and what isn't"
      description="Your strongest habit, the one to focus on, and your longest streak."
      loading={loading}
      error={error}
      onRetry={onRetry}
      className={className}
    >
      <div className="grid gap-3 md:grid-cols-3">
        <Highlight
          title="Strongest habit"
          hint="Highest completion rate"
          habit={best}
          value={best ? `${best.rate}%` : ""}
          accent="#d8ff54"
          emptyText="Log a few days and your strongest habit will show up here."
        />

        <Highlight
          title="Needs attention"
          hint="Lowest completion rate"
          habit={showWorst ? worst : null}
          value={worst ? `${worst.rate}%` : ""}
          accent="#c575f8"
          emptyText={
            best ? "Nothing is slipping behind right now." : "Nothing to show yet."
          }
        />

        <Highlight
          title="Longest streak"
          hint="Most days in a row"
          habit={streak && streak.longestStreak > 0 ? streak : null}
          value={
            streak
              ? `${streak.longestStreak} ${streak.longestStreak === 1 ? "day" : "days"}`
              : ""
          }
          accent="#d8ff54"
          emptyText="Complete a habit on consecutive days to build a streak."
        />
      </div>
    </Panel>
  );
}
