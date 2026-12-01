import { useMemo } from "react";

import { localDate } from "../../utils/heatmap";

const MONTHS = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];

// Five levels: 0 = nothing, 4 = everything done
export const LEVEL_FILL = [
  "bg-white/5 border-white/10",
  "bg-grape/40 border-grape/40",
  "bg-grape border-grape",
  "bg-lime/60 border-lime/60",
  "bg-lime border-lime",
];

/**
 * GitHub-style yearly heatmap.
 *
 *  - year:   the calendar year to draw
 *  - view:   "year" (continuous) or "months" (a gap between months)
 *  - levels: { "YYYY-MM-DD": 0-4 }
 *  - labels: { "YYYY-MM-DD": "text for the tooltip" } (optional)
 */
export default function Heatmap({
  year,
  view = "year",
  levels = {},
  labels = {},
}) {
  const todayKey = localDate();

  const { cells, monthCols } = useMemo(() => {
    const first = new Date(year, 0, 1);
    const cells = Array(first.getDay()).fill(null);
    const monthCols = [];

    for (
      let d = new Date(first);
      d.getFullYear() === year;
      d.setDate(d.getDate() + 1)
    ) {
      if (d.getDate() === 1) {
        monthCols.push({
          m: d.getMonth(),
          col: Math.floor(cells.length / 7),
        });

        // Add a small visual gap between months
        if (view === "months" && d.getMonth() !== 0) {
          cells.push(...Array(7).fill(null));
        }
      }

      cells.push(localDate(d));
    }

    return { cells, monthCols };
  }, [year, view]);

  const renderCell = (key, i) => {
    if (!key) {
      return <i key={i} className="size-[15px]" />;
    }

    const future = key > todayKey;
    const level = levels[key] || 0;
    const text = future
      ? "Upcoming"
      : labels[key] || (level === 0 ? "No activity" : "Some activity");

    return (
      <div
        key={i}
        title={`${key}: ${text}`}
        aria-label={`${key}: ${text}`}
        className={`
          inline-block size-[15px] rounded-[4px] border
          ${LEVEL_FILL[level]}
          ${future ? "opacity-20" : ""}
          ${key === todayKey ? "outline-2 outline-offset-2 outline-lime" : ""}
        `}
      />
    );
  };

  // Calculate columns based on the final cell layout
  const cols = Math.ceil(cells.length / 7);

  const colStyle = {
    gridTemplateColumns: `repeat(${cols}, 15px)`,
  };

  return (
    <div className="overflow-x-auto px-1 pb-3 pt-1">
      {/* MONTH LABELS */}
      <div
        className="mb-2 grid h-4 w-max gap-x-1 text-xs text-white/40"
        style={colStyle}
      >
        {monthCols.map(({ m, col }) => (
          <span
            key={m}
            className="whitespace-nowrap"
            style={{ gridColumn: col + 1 }}
          >
            {MONTHS[m]}
          </span>
        ))}
      </div>

      {/* HEATMAP */}
      <div
        className="grid w-max grid-flow-col gap-1"
        style={{
          ...colStyle,
          gridTemplateRows: "repeat(7, 15px)",
        }}
      >
        {cells.map(renderCell)}
      </div>
    </div>
  );
}

// Small "Less ... More" legend used under the heatmaps
export function HeatmapLegend() {
  return (
    <div className="flex items-center gap-2">
      <span className="text-[10px] font-semibold text-white/40">Less</span>

      {LEVEL_FILL.map((fill, i) => (
        <div key={i} className={`size-3 rounded-[3px] border ${fill}`} />
      ))}

      <span className="text-[10px] font-semibold text-white/40">More</span>
    </div>
  );
}
