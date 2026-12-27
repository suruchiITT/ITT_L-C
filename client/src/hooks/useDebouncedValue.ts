import { useEffect, useState } from 'react';

/** Waits until typing pauses, so a search box does not send a request for every letter. */
export const useDebouncedValue = <TValue>(value: TValue, delay = 300): TValue => {
  const [debouncedValue, setDebouncedValue] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedValue(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);
  return debouncedValue;
};
