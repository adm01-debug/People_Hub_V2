import { useEffect, useState } from "react";

/**
 * Retorna um `Date` que atualiza a cada `intervalMs` (default 1s).
 * O interval é limpo no unmount para evitar leak.
 */
export function useCurrentTime(intervalMs = 1000): Date {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), intervalMs);
    return () => clearInterval(timer);
  }, [intervalMs]);
  return now;
}
