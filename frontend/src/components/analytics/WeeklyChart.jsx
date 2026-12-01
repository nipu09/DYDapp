import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import Panel from "./Panel";

const BAR_COLOR = "#d8ff54"; // lime

function summarize(weekly) {
  if (weekly.change === 0) {
    return `You averaged ${weekly.average}% over the last 7 days, the same as the week before.`;
  }

  const direction = weekly.change > 0 ? "up" : "down";

  return `You averaged ${weekly.average}% over the last 7 days, ${direction} ${Math.abs(weekly.change)} points from the week before.`;
}

function ChartTooltip({ active, payload }) {
  if (!active || !payload?.length) return null;

  const row = payload[0].payload;

  return (
    <div className="rounded-xl border border-white/10 bg-ink px-3 py-2 text-sm shadow-lg">
      <p className="mb-1 font-medium text-white">{row.date}</p>
      <p className="text-white/70">
        <span className="font-semibold text-white">{row.rate}%</span> ({row.completed} of{" "}
        {row.total} habits)
      </p>
    </div>
  );
}

export default function WeeklyChart({
  weekly,
  loading,
  error,
  onRetry,
  className = "",
}) {
  const hasData = Boolean(weekly?.hasData);

  return (
    <Panel
      title="Your last 7 days"
      description={
        loading || error || !hasData
          ? "Daily completion rate across all your habits."
          : summarize(weekly)
      }
      loading={loading}
      error={error}
      onRetry={onRetry}
      className={className}
    >
      {!hasData ? (
        <p className="rounded-2xl bg-ink p-4 text-sm text-white/60">
          Complete a few habits and your weekly trend will appear here.
        </p>
      ) : (
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={weekly.rows}
              margin={{ top: 4, right: 4, left: -20, bottom: 0 }}
            >
              <CartesianGrid vertical={false} stroke="rgba(255,255,255,0.07)" />
              <XAxis
                dataKey="label"
                tickLine={false}
                axisLine={false}
                tick={{ fill: "rgba(255,255,255,0.55)", fontSize: 12 }}
              />
              <YAxis
                domain={[0, 100]}
                ticks={[0, 50, 100]}
                tickFormatter={(v) => `${v}%`}
                tickLine={false}
                axisLine={false}
                tick={{ fill: "rgba(255,255,255,0.45)", fontSize: 12 }}
              />
              <Tooltip
                content={<ChartTooltip />}
                cursor={{ fill: "rgba(255,255,255,0.05)" }}
              />
              <Bar
                dataKey="rate"
                fill={BAR_COLOR}
                radius={[6, 6, 0, 0]}
                maxBarSize={28}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </Panel>
  );
}
