import { useState } from "react";

import Heatmap, { HeatmapLegend } from "./Heamap";
import useAsync from "../../hooks/useAsync";
import { getYearHeatmap } from "../../api/analytics";
import { percentToLevel } from "../../utils/heatmap";

const FIRST_YEAR = 2024;

// refreshKey changes whenever the user logs a habit, so the map stays current
const HeatmapSection = ({ refreshKey = 0 }) => {
  const currentYear = new Date().getFullYear();

  const [year, setYear] = useState(currentYear);
  const [view, setView] = useState("year");

  const { data, loading, error, retry } = useAsync(
    async () => {
      const response = await getYearHeatmap(year);
      return response.data?.days ?? [];
    },
    [year, refreshKey],
    { keepPrevious: true },
  );

  // Turn the API's days into { date: level } and { date: tooltip text }
  const levels = {};
  const labels = {};
  let perfectDays = 0;

  for (const day of data ?? []) {
    levels[day.date] = percentToLevel(day.percentage);
    labels[day.date] = `${day.completed} of ${day.total} habits done`;

    if (day.total > 0 && day.completed === day.total) perfectDays++;
  }

  return (
    <section className="rounded-3xl border border-white/5 bg-panel p-6">
      {/* HEADER */}
      <div className="mb-7 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-extrabold text-white">
            Your year in habits<span className="text-lime">.</span>
          </h2>
          <p className="mt-1 text-sm text-white/40">
            Every habit combined, one square per day.
          </p>
        </div>

        {/* VIEW TOGGLE */}
        <div className="flex rounded-xl bg-ink p-1">
          {["year", "months"].map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => setView(item)}
              className={`rounded-lg px-4 py-2 text-xs font-bold capitalize transition ${
                view === item
                  ? "bg-lime text-ink"
                  : "text-white/40 hover:text-white"
              }`}
            >
              {item}
            </button>
          ))}
        </div>
      </div>

      {/* YEAR AND COUNT */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            aria-label="Previous year"
            disabled={year <= FIRST_YEAR}
            onClick={() => setYear((y) => y - 1)}
            className="text-white/40 hover:text-lime disabled:opacity-20"
          >
            ←
          </button>

          <span className="font-display text-lg font-bold text-white">
            {year}
          </span>

          <button
            type="button"
            aria-label="Next year"
            disabled={year >= currentYear}
            onClick={() => setYear((y) => y + 1)}
            className="text-white/40 hover:text-lime disabled:opacity-20"
          >
            →
          </button>
        </div>

        <p className="text-xs font-semibold text-white/40">
          <span className="text-lime">{perfectDays}</span> perfect{" "}
          {perfectDays === 1 ? "day" : "days"}
        </p>

        <HeatmapLegend />
      </div>

      {/* HEATMAP */}
      {error ? (
        <div role="alert" className="rounded-2xl bg-ink p-4 text-sm text-white/60">
          {error}{" "}
          <button
            type="button"
            onClick={retry}
            className="font-bold text-lime underline underline-offset-2"
          >
            Try again
          </button>
        </div>
      ) : loading && !data ? (
        <div className="h-[140px] animate-pulse rounded-2xl bg-white/5" />
      ) : (
        <Heatmap year={year} view={view} levels={levels} labels={labels} />
      )}
    </section>
  );
};

export default HeatmapSection;
