import { useEffect, useState } from 'react';

/**
 * Battery-efficient live clock hook for cruise devices:
 * - Pauses completely when the tab/phone screen is hidden (0 background wakeups).
 * - Aligns ticks to exact minute boundaries (60s cadence instead of 30s).
 * - Immediately refreshes when the user returns to the app.
 */
export function useLiveClock(): Date {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    let timeoutId: number | undefined;
    let intervalId: number | undefined;

    const clearTimers = () => {
      if (timeoutId !== undefined) {
        window.clearTimeout(timeoutId);
        timeoutId = undefined;
      }
      if (intervalId !== undefined) {
        window.clearInterval(intervalId);
        intervalId = undefined;
      }
    };

    const startAlignedClock = () => {
      clearTimers();
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') {
        return;
      }
      const msUntilNextMinute = 60_000 - (Date.now() % 60_000) + 50;
      timeoutId = window.setTimeout(() => {
        setNow(new Date());
        intervalId = window.setInterval(() => {
          setNow(new Date());
        }, 60_000);
      }, msUntilNextMinute);
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        clearTimers();
      } else {
        setNow(new Date());
        startAlignedClock();
      }
    };

    startAlignedClock();
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      clearTimers();
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, []);

  return now;
}
