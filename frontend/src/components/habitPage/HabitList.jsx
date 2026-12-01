import { useState } from "react";
import toast from "react-hot-toast";
import {
  Plus,
  ChevronDown,
  Pencil,
  Trash2,
  Flame,
  Pause,
  Play,
} from "lucide-react";

import Heatmap, { HeatmapLegend } from "../dashboard/Heamap";
import HabitForm from "../dashboard/Habitform";
import EditHabit from "./EditHabit";
import HabitIcon from "../HabitIcon";

import useAsync from "../../hooks/useAsync";
import {
  getAllHabits,
  deleteHabit,
  toggleHabitStatus,
} from "../../api/habit";
import { getHabitHistory } from "../../api/habitLog";

const DAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

const describeSchedule = (habit) => {
  if (habit.frequency === "weekly" && habit.daysOfWeek?.length) {
    return [...habit.daysOfWeek]
      .sort((a, b) => ((a + 6) % 7) - ((b + 6) % 7)) // Monday first
      .map((day) => DAY_NAMES[day])
      .join(", ");
  }

  return "Every day";
};

// ---------------------------------------------------------------------------
// One habit: summary row + collapsible yearly history
// ---------------------------------------------------------------------------
function HabitCard({ habit, onEdit, onChanged }) {
  const currentYear = new Date().getFullYear();

  const [open, setOpen] = useState(false);
  const [year, setYear] = useState(currentYear);
  const [busy, setBusy] = useState(false);

  // History is only requested once the card is opened
  const history = useAsync(
    async () => {
      if (!open) return null;

      const response = await getHabitHistory(habit._id, year);
      return response.data;
    },
    [open, year, habit._id],
  );

  const levels = {};
  const labels = {};

  for (const log of history.data?.logs ?? []) {
    levels[log.date] = log.status === "done" ? 4 : 0;
    labels[log.date] = log.status === "done" ? "Done" : "Missed";
  }

  const color = habit.color || "#D8FF54";

  const handlePause = async () => {
    try {
      setBusy(true);

      await toggleHabitStatus(habit._id, !habit.isActive);

      toast.success(habit.isActive ? "Habit paused" : "Habit resumed");
      onChanged();
    } catch (err) {
      toast.error(err.response?.data?.message || "Could not update the habit");
    } finally {
      setBusy(false);
    }
  };

  const handleArchive = async () => {
    const confirmed = window.confirm(
      `Archive "${habit.title}"? It will be hidden from your habits, and your history is kept.`,
    );

    if (!confirmed) return;

    try {
      setBusy(true);

      await deleteHabit(habit._id);

      toast.success("Habit archived");
      onChanged();
    } catch (err) {
      toast.error(err.response?.data?.message || "Could not archive the habit");
      setBusy(false);
    }
  };

  const iconButton =
    "rounded-xl border border-white/5 bg-white/5 p-2.5 text-white/50 transition disabled:cursor-not-allowed disabled:opacity-40";

  return (
    <li
      className={`overflow-hidden rounded-2xl border border-white/5 bg-ink transition-all duration-300 hover:border-lime/20 ${
        habit.isActive ? "" : "opacity-70"
      }`}
    >
      {/* HABIT ROW */}
      <div className="flex items-center justify-between gap-3 p-4">
        {/* HABIT INFO */}
        <div className="flex min-w-0 items-center gap-3">
          <div
            className="flex size-12 shrink-0 items-center justify-center rounded-xl text-2xl"
            style={{ background: `${color}26`, color }}
          >
            <HabitIcon name={habit.icon} size={22} />
          </div>

          <div className="min-w-0">
            <h3 className="truncate font-bold text-white">{habit.title}</h3>

            <p className="mt-1 text-xs text-white/40">
              {habit.category} · {describeSchedule(habit)}
              {!habit.isActive && (
                <span className="ml-2 rounded-md bg-white/10 px-1.5 py-0.5 text-[10px] font-bold text-white/60">
                  Paused
                </span>
              )}
            </p>
          </div>
        </div>

        {/* ACTION BUTTONS */}
        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={handlePause}
            disabled={busy}
            title={habit.isActive ? "Pause habit" : "Resume habit"}
            aria-label={habit.isActive ? "Pause habit" : "Resume habit"}
            className={`${iconButton} hover:border-grape/30 hover:bg-grape/10 hover:text-grape`}
          >
            {habit.isActive ? <Pause size={16} /> : <Play size={16} />}
          </button>

          <button
            type="button"
            onClick={() => onEdit(habit)}
            disabled={busy}
            title="Edit habit"
            aria-label="Edit habit"
            className={`${iconButton} hover:border-lime/30 hover:bg-lime/10 hover:text-lime`}
          >
            <Pencil size={16} />
          </button>

          <button
            type="button"
            onClick={handleArchive}
            disabled={busy}
            title="Archive habit"
            aria-label="Archive habit"
            className={`${iconButton} hover:border-red-500/30 hover:bg-red-500/10 hover:text-red-400`}
          >
            <Trash2 size={16} />
          </button>

          <button
            type="button"
            onClick={() => setOpen((value) => !value)}
            aria-expanded={open}
            title="View history"
            aria-label="View history"
            className="rounded-xl bg-white/5 p-2.5 text-white/50 transition hover:bg-lime hover:text-ink"
          >
            <ChevronDown
              size={18}
              className={`transition-transform ${open ? "rotate-180" : ""}`}
            />
          </button>
        </div>
      </div>

      {/* ACTIVITY HISTORY */}
      {open && (
        <div className="border-t border-white/5 px-4 pb-5 pt-4">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h4 className="text-sm font-bold text-white">Activity History</h4>

              <p className="mt-1 text-xs text-white/40">
                {history.data
                  ? `${history.data.stats.totalCompleted} completed, ${history.data.stats.completionRate}% of logged days`
                  : "Track your consistency throughout the year."}
              </p>
            </div>

            <div className="flex items-center gap-3 rounded-lg border border-white/5 bg-white/5 px-3 py-1.5 text-xs font-semibold text-lime">
              <button
                type="button"
                aria-label="Previous year"
                onClick={() => setYear((y) => y - 1)}
                disabled={year <= 2024}
                className="text-white/50 hover:text-lime disabled:opacity-20"
              >
                ←
              </button>
              {year}
              <button
                type="button"
                aria-label="Next year"
                onClick={() => setYear((y) => y + 1)}
                disabled={year >= currentYear}
                className="text-white/50 hover:text-lime disabled:opacity-20"
              >
                →
              </button>
            </div>
          </div>

          {history.error ? (
            <p role="alert" className="text-sm text-white/60">
              {history.error}{" "}
              <button
                type="button"
                onClick={history.retry}
                className="font-bold text-lime underline underline-offset-2"
              >
                Try again
              </button>
            </p>
          ) : history.loading ? (
            <div className="h-[140px] animate-pulse rounded-2xl bg-white/5" />
          ) : (
            <Heatmap year={year} view="year" levels={levels} labels={labels} />
          )}

          <div className="mt-4 flex justify-end">
            <HeatmapLegend />
          </div>
        </div>
      )}
    </li>
  );
}

// ---------------------------------------------------------------------------
// The My Habits list
// ---------------------------------------------------------------------------
const HabitList = () => {
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState(null);

  const habits = useAsync(
    async () => (await getAllHabits()).data,
    [],
    { keepPrevious: true },
  );

  const list = habits.data ?? [];

  return (
    <section className="relative overflow-hidden rounded-3xl border border-white/10 bg-panel p-5 shadow-xl sm:p-6">
      {/* HEADER */}
      <div className="mb-7 flex items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <div className="rounded-xl bg-lime/10 p-2 text-lime">
              <Flame size={20} />
            </div>

            <h2 className="text-xl font-bold text-white">My Habits</h2>
          </div>

          <p className="mt-2 text-sm text-white/40">
            Build consistency, one day at a time.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowForm(true)}
          className="flex items-center gap-2 rounded-xl bg-lime px-4 py-2.5 text-sm font-bold text-ink transition hover:bg-lime/80"
        >
          <Plus size={17} />
          <span className="hidden sm:inline">Add Habit</span>
        </button>
      </div>

      {showForm && (
        <HabitForm
          onClose={() => setShowForm(false)}
          onHabitAdded={() => {
            toast.success("Habit created");
            habits.retry();
          }}
        />
      )}

      {editing && (
        <EditHabit
          habit={editing}
          onClose={() => setEditing(null)}
          onHabitUpdated={() => {
            toast.success("Habit updated");
            habits.retry();
          }}
        />
      )}

      {/* STATES */}
      {habits.loading && !habits.data && (
        <div className="space-y-3" aria-hidden="true">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-[82px] animate-pulse rounded-2xl bg-ink" />
          ))}
        </div>
      )}

      {habits.error && !habits.data && (
        <div role="alert" className="py-6 text-center text-sm text-white/60">
          {habits.error}{" "}
          <button
            type="button"
            onClick={habits.retry}
            className="font-bold text-lime underline underline-offset-2"
          >
            Try again
          </button>
        </div>
      )}

      {habits.data && list.length === 0 && (
        <p className="py-10 text-center text-white/50">
          You have no habits yet. Add your first one to get started.
        </p>
      )}

      {/* HABIT LIST */}
      {list.length > 0 && (
        <ul className="space-y-3">
          {list.map((habit) => (
            <HabitCard
              key={habit._id}
              habit={habit}
              onEdit={setEditing}
              onChanged={habits.retry}
            />
          ))}
        </ul>
      )}
    </section>
  );
};

export default HabitList;
