import { useState, useEffect, useCallback } from "react";

export function useLoad<T>(
  fn: () => Promise<T>,
  deps: unknown[] = [],
): [T | null, () => Promise<void>, string] {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState("");
  const load = useCallback(
    () =>
      fn()
        .then((d) => {
          setData(d);
          setError("");
        })
        .catch((e: Error) => setError(e.message)),
    deps,
  );
  useEffect(() => {
    void load();
  }, [load]);
  return [data, load, error];
}
