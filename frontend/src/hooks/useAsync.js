import { useCallback, useEffect, useState } from "react";

// Runs an async function whenever `deps` change and tracks loading / error / data.
//
//  - retry()   runs it again
//  - options.keepPrevious: keep showing the old data while reloading
//    (use it for refreshes so the screen doesn't flash a skeleton)
export default function useAsync(fn, deps = [], options = {}) {
  const { keepPrevious = false } = options;

  const [state, setState] = useState({ loading: true, error: null, data: null });
  const [tick, setTick] = useState(0);

  useEffect(() => {
    let cancelled = false;

    setState((prev) => ({
      loading: true,
      error: null,
      data: keepPrevious ? prev.data : null,
    }));

    fn()
      .then((data) => {
        if (!cancelled) setState({ loading: false, error: null, data });
      })
      .catch((err) => {
        if (cancelled) return;

        setState((prev) => ({
          loading: false,
          error:
            err?.response?.data?.message ||
            err?.message ||
            "Something went wrong",
          data: keepPrevious ? prev.data : null,
        }));
      });

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, tick]);

  const retry = useCallback(() => setTick((t) => t + 1), []);

  return { ...state, retry };
}
