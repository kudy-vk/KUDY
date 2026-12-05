// Positive probe: the same rules, satisfied.
import { useCallback, useEffect, useState } from 'react';

async function refresh(load: () => Promise<number>): Promise<number> {
  try {
    return await load();
  } catch {
    return 0;
  }
}

export function usePoints(load: () => Promise<number>, initial: number) {
  const [points, setPoints] = useState(initial);
  useEffect(() => {
    let active = true;
    void refresh(load).then((value) => {
      if (active) setPoints(value);
    });
    return () => {
      active = false;
    };
  }, [load]);
  return useCallback(() => points, [points]);
}
