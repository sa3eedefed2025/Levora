import { useState, useEffect } from 'react';

/**
 * A simple hook to get live duration in seconds from a start time
 */
export function useLiveDuration(startTime: any, isRunning: boolean) {
  const [duration, setDuration] = useState(0);

  useEffect(() => {
    if (!isRunning || !startTime) return;

    const calculate = () => {
      const start = new Date(startTime?.toDate?.() || startTime).getTime();
      const now = new Date().getTime();
      const diffMs = now - start;
      setDuration(Math.floor(diffMs / 1000)); // in seconds
    };

    calculate();
    const interval = setInterval(calculate, 1000); // Update every 1s
    return () => clearInterval(interval);
  }, [startTime, isRunning]);

  return duration;
}

export function formatDuration(totalSeconds: number): string {
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  
  const hDisplay = hours > 0 ? `${hours}س ` : "";
  const mDisplay = minutes > 0 || hours > 0 ? `${minutes}د ` : "";
  const sDisplay = `${seconds}ث`;
  
  return `${hDisplay}${mDisplay}${sDisplay}`.trim();
}
