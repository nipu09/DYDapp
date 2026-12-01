import { useState } from "react";
import toast from "react-hot-toast";
import { Check, Plus, Flame, RefreshCw } from "lucide-react";

import HabitForm from "./Habitform";
import HabitIcon from "../HabitIcon";
import { setHabitLog } from "../../api/habitLog";

// Today's checklist. Data comes from GET /habit-logs/today (owned by the page).
const HabitChecklist = ({ today, loading, error, onRetry, onChanged }) => {
  const [showHabitForm, setShowHabitForm] = useState(false);
  const [busyId, setBusyId] = useState(null);

  const items = today?.habits ?? [];
  const done = today?.done ?? 0;
  const total = today?.total ?? 0;
  const progress = total ? Math.round((done / total) * 100) : 0;

  // Mark a habit done / not done for today
  const toggleHabit = async ({ habit, done: isDone }) => {
    if (busyId) return;

    try {
      setBusyId(habit._id);

      await setHabitLog(habit._id, today.date, isDone ? "not_done" : "done");

      onChanged?.();
    } catch (err) {
      toast.error(err.response?.data?.message || "Could not update the habit");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <section className="rounded-3xl border border-white/5 bg-panel p-6">
      {/* HEADER */}
      <div className="mb-6 flex items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl font-extrabold text-white">
            Today's habits<span className="text-lime">.</span>
          </h2>

          <p className="mt-1 text-sm text-white/40">Small steps, big changes.</p>
        </div>

        <button
          onClick={() => setShowHabitForm(true)}
          type="button"
          className="flex items-center gap-2 rounded-xl bg-lime px-4 py-2 text-sm font-bold text-ink transition hover:bg-lime/80"
        >
          <Plus size={16} />
          Add habit
        </button>
      </div>

      {showHabitForm && (
        <HabitForm
          onClose={() => setShowHabitForm(false)}
          onHabitAdded={() => {
            toast.success("Habit created");
            onChanged?.();
          }}
        />
      )}

      {/* LOADING STATE */}
      {loading && !today && (
        <div className="space-y-3" aria-hidden="true">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-[74px] animate-pulse rounded-2xl bg-ink" />
          ))}
        </div>
      )}

      {/* ERROR STATE */}
      {error && !today && (
        <div role="alert" className="py-5 text-center text-sm text-white/60">
          {error}{" "}
          <button
            type="button"
            onClick={onRetry}
            className="font-bold text-lime underline underline-offset-2"
          >
            Try again
          </button>
        </div>
      )}

      {/* EMPTY STATE */}
      {today && items.length === 0 && (
        <p className="py-8 text-center text-white/50">
          Nothing is scheduled for today. Add a habit to get started.
        </p>
      )}

      {/* HABIT CONTENT */}
      {today && items.length > 0 && (
        <>
          {/* PROGRESS */}
          <div className="mb-6">
            <div className="mb-2 flex justify-between text-sm">
              <span className="font-semibold text-white/60">Daily progress</span>

              <span className="font-bold text-lime">
                {done}/{total} completed
              </span>
            </div>

            <div className="h-2 overflow-hidden rounded-full bg-white/10">
              <div
                className="h-full rounded-full bg-lime transition-all duration-500"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>

          {/* HABIT LIST */}
          <ul className="space-y-3">
            {items.map((item) => {
              const { habit, done: isDone, streaks } = item;
              const busy = busyId === habit._id;

              return (
                <li key={habit._id}>
                  <button
                    type="button"
                    onClick={() => toggleHabit(item)}
                    disabled={Boolean(busyId)}
                    aria-pressed={isDone}
                    aria-label={`Mark ${habit.title} ${isDone ? "not done" : "done"}`}
                    className={`flex w-full items-center justify-between gap-3 rounded-2xl border p-4 text-left transition-all duration-200 disabled:cursor-wait ${
                      isDone
                        ? "border-lime/20 bg-lime/5"
                        : "border-white/5 bg-ink hover:border-lime/30"
                    }`}
                  >
                    <span className="flex min-w-0 items-center gap-4">
                      {/* CHECKBOX */}
                      <span
                        className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border-2 transition-all ${
                          isDone
                            ? "border-lime bg-lime text-ink"
                            : "border-white/20 text-transparent"
                        }`}
                      >
                        {busy ? (
                          <RefreshCw size={14} className="animate-spin text-white" />
                        ) : (
                          isDone && <Check size={15} strokeWidth={3} />
                        )}
                      </span>

                      {/* HABIT DETAILS */}
                      <span className="min-w-0">
                        <span
                          className={`flex items-center gap-2 font-bold transition ${
                            isDone ? "text-white/40 line-through" : "text-white"
                          }`}
                        >
                          <HabitIcon
                            name={habit.icon}
                            size={16}
                            className="shrink-0"
                          />
                          <span className="truncate">{habit.title}</span>
                        </span>

                        <span className="mt-1 block text-xs text-white/30">
                          {habit.category}
                        </span>
                      </span>
                    </span>

                    {/* STREAK */}
                    <span className="flex shrink-0 items-center gap-1 text-xs font-bold text-grape">
                      <Flame size={14} />
                      {streaks?.current ?? 0}{" "}
                      {(streaks?.current ?? 0) === 1 ? "day" : "days"}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </>
      )}
    </section>
  );
};

export default HabitChecklist;
