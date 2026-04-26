import { useEffect, useState } from "react";

/** Re-runs the selector whenever any tracker repo writes. */
export function useTrackerStore<T>(selector: () => T): T {
  const [value, setValue] = useState<T>(selector);

  useEffect(() => {
    const refresh = () => setValue(() => selector());
    window.addEventListener("tracker:change", refresh);
    window.addEventListener("storage", refresh);
    // also refresh once after mount in case data changed before subscription
    refresh();
    return () => {
      window.removeEventListener("tracker:change", refresh);
      window.removeEventListener("storage", refresh);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return value;
}
