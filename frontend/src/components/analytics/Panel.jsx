// Shared card for every analytics section.
// Handles the loading skeleton and the error + retry state so each section
// only has to render its own content.

function Skeleton() {
  return (
    <div className="animate-pulse space-y-3" aria-hidden="true">
      <div className="h-4 w-1/3 rounded-full bg-white/10" />
      <div className="h-32 rounded-2xl bg-white/5" />
      <div className="h-4 w-1/2 rounded-full bg-white/10" />
    </div>
  );
}

function ErrorState({ message, onRetry }) {
  return (
    <div
      role="alert"
      className="flex flex-col items-start gap-3 rounded-2xl bg-ink p-4"
    >
      <p className="text-sm text-white/70">{message}</p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="rounded-full bg-lime px-4 py-1.5 text-sm font-semibold text-ink transition hover:brightness-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime"
        >
          Try again
        </button>
      )}
    </div>
  );
}

export default function Panel({
  title,
  description,
  action,
  loading,
  error,
  onRetry,
  className = "",
  children,
}) {
  return (
    <section className={`rounded-3xl bg-panel p-5 sm:p-6 ${className}`}>
      <header className="mb-5 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-display text-lg font-bold text-white">{title}</h2>
          {description && (
            <p className="mt-1 text-sm text-white/55">{description}</p>
          )}
        </div>
        {action}
      </header>

      {loading ? (
        <Skeleton />
      ) : error ? (
        <ErrorState message={error} onRetry={onRetry} />
      ) : (
        children
      )}
    </section>
  );
}
