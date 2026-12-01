import Panel from "./Panel";

// Five levels: 0 = nothing done, 4 = everything done
const LEVEL_STYLES = [
  "bg-white/5 text-white/40",
  "bg-lime/25 text-white/80",
  "bg-lime/45 text-white",
  "bg-lime/70 text-ink",
  "bg-lime text-ink",
];

const WEEKDAYS = ["S", "M", "T", "W", "T", "F", "S"];

const shiftMonth = (month, delta) => {
  const [year, monthNumber] = month.split("-").map(Number);
  const date = new Date(Date.UTC(year, monthNumber - 1 + delta, 1));
  return date.toISOString().slice(0, 7);
};

const formatMonth = (month) => {
  const [year, monthNumber] = month.split("-").map(Number);
  return new Date(Date.UTC(year, monthNumber - 1, 1)).toLocaleDateString(
    "en-US",
    { month: "long", year: "numeric", timeZone: "UTC" },
  );
};

const navButton =
  "grid h-9 w-9 place-items-center rounded-full bg-ink text-lg text-white transition hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-30 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime";

export default function MonthHeatmap({
  month,
  currentMonth,
  today,
  onMonthChange,
  cells,
  loading,
  error,
  onRetry,
  className = "",
}) {
  const byDate = cells ?? {};

  const [year, monthNumber] = month.split("-").map(Number);
  const daysInMonth = new Date(Date.UTC(year, monthNumber, 0)).getUTCDate();
  const startOffset = new Date(Date.UTC(year, monthNumber - 1, 1)).getUTCDay();

  const days = Array.from(
    { length: daysInMonth },
    (_, i) => `${month}-${String(i + 1).padStart(2, "0")}`,
  );

  const activeDays = days.filter((date) => (byDate[date]?.done ?? 0) > 0).length;

  const monthControls = (
    <div className="flex items-center gap-2">
      <button
        type="button"
        className={navButton}
        aria-label="Previous month"
        onClick={() => onMonthChange(shiftMonth(month, -1))}
      >
        ‹
      </button>
      <span className="min-w-36 text-center text-sm font-medium text-white">
        {formatMonth(month)}
      </span>
      <button
        type="button"
        className={navButton}
        aria-label="Next month"
        disabled={month >= currentMonth}
        onClick={() => onMonthChange(shiftMonth(month, 1))}
      >
        ›
      </button>
    </div>
  );

  return (
    <Panel
      title="Your month at a glance"
      description={
        loading || error
          ? "Every habit combined, one square per day."
          : activeDays === 0
            ? "No habits completed this month yet."
            : `You completed habits on ${activeDays} of ${daysInMonth} days.`
      }
      action={monthControls}
      loading={loading}
      error={error}
      onRetry={onRetry}
      className={className}
    >
      <div className="mx-auto max-w-md">
        <div className="mb-2 grid grid-cols-7 gap-1.5 text-center text-xs text-white/40">
          {WEEKDAYS.map((day, i) => (
            <span key={i}>{day}</span>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-1.5">
          {Array.from({ length: startOffset }, (_, i) => (
            <span key={`blank-${i}`} aria-hidden="true" />
          ))}

          {days.map((date) => {
            const dayNumber = Number(date.slice(8));
            const isFuture = date > today;
            const cell = byDate[date];
            const level = cell?.level ?? 0;
            const isToday = date === today;

            const label = isFuture
              ? `${date}: upcoming`
              : cell && cell.total > 0
                ? `${date}: ${cell.done} of ${cell.total} habits done`
                : `${date}: no habits logged`;

            return (
              <div
                key={date}
                title={label}
                aria-label={label}
                className={`grid aspect-square place-items-center rounded-lg text-xs font-medium ${
                  isFuture
                    ? "border border-white/5 text-white/20"
                    : LEVEL_STYLES[level]
                } ${isToday ? "ring-2 ring-grape" : ""}`}
              >
                {dayNumber}
              </div>
            );
          })}
        </div>

        <div className="mt-5 flex items-center justify-end gap-2 text-xs text-white/50">
          <span>Less</span>
          {LEVEL_STYLES.map((style, i) => (
            <span
              key={i}
              className={`h-3.5 w-3.5 rounded-[4px] ${style.split(" ")[0]}`}
            />
          ))}
          <span>More</span>
        </div>
      </div>
    </Panel>
  );
}
