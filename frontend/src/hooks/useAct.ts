import { useState } from "react";

export function useAct(): [
  <T>(fn: () => Promise<T>) => Promise<T | undefined>,
  string,
] {
  const [error, setError] = useState("");
  const run = async <T>(fn: () => Promise<T>) => {
    setError("");
    try {
      return await fn();
    } catch (e) {
      setError((e as Error).message);
      return undefined;
    }
  };
  return [run, error];
}
