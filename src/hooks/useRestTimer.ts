import { useEffect, useState } from "react";

export function useRestTimer() {
  const [endTime, setEndTime] = useState<number | null>(null);
  const [totalSeconds, setTotalSeconds] = useState(45);
  const [remainingSeconds, setRemainingSeconds] = useState(0);

  useEffect(() => {
    if (!endTime) return;
    const tick = () => {
      const left = Math.max(0, Math.ceil((endTime - Date.now()) / 1000));
      setRemainingSeconds(left);
      if (left <= 0) {
        setEndTime(null);
        if (navigator.vibrate) navigator.vibrate([120, 60, 120]);
      }
    };
    tick();
    const id = window.setInterval(tick, 250);
    return () => window.clearInterval(id);
  }, [endTime]);

  return {
    isRunning: endTime !== null,
    remainingSeconds,
    totalSeconds,
    start: (seconds: number) => {
      setTotalSeconds(seconds);
      setRemainingSeconds(seconds);
      setEndTime(Date.now() + seconds * 1000);
    },
    addSeconds: (delta: number) => setEndTime((prev) => (prev ? prev + delta * 1000 : null)),
    skip: () => setEndTime(null),
  };
}