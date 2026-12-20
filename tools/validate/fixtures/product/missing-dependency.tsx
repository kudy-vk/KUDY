// Negative probe: an effect without its dependency — react-hooks/exhaustive-deps.
import { useEffect, useState } from 'react';

export function useCounter(start: number) {
  const [count, setCount] = useState(start);
  useEffect(() => {
    setCount(start + 1);
  }, []);
  return count;
}
