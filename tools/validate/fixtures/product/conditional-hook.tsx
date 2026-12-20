// Negative probe: a hook called under a condition — react-hooks/rules-of-hooks.
import { useEffect } from 'react';

export function useTitle(title: string) {
  if (title !== '') {
    useEffect(() => {
      void title;
    }, [title]);
  }
}
