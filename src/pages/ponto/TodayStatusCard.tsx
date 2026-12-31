import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { motion } from "framer-motion";
import { useAuth } from "@/hooks/useAuth";
import { useShiftConfig } from "@/hooks/ponto/useShiftConfig";
import { DAILY_TARGET_MIN, fmtHM } from "./constants";

export interface TodayStatusCardProps {
  workedMin: number;
}

export function TodayStatusCard({ workedMin }: TodayStatusCardProps) {
  const { user } = useAuth();
  const { config } = useShiftConfig(user?.id);
  const targetMin = config?.workMinutesPerDay ?? DAILY_TARGET_MIN;
  const remainingMin = Math.max(0, targetMin - workedMin);
  const progressPct = Math.min(100, Math.max(0, Math.round((workedMin / targetMin) * 100)));

  return (
    <Card className="overflow-hidden border-none bg-gradient-to-br from-primary/10 to-transparent">
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-bold uppercase text-primary tracking-wider">
          Status de Hoje
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex justify-between items-end">
          <div>
            <p className="text-3xl font-bold tabular-nums">{fmtHM(workedMin)}</p>
            <p className="text-xs text-muted-foreground">Trabalhado até agora</p>
          </div>
          <div className="text-right">
            <p className="text-xl font-semibold text-muted-foreground tabular-nums">
              {fmtHM(remainingMin)}
            </p>
            <p className="text-xs text-muted-foreground">Restante</p>
          </div>
        </div>
        <div
          className="w-full h-3 bg-background rounded-full overflow-hidden border"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={progressPct}
          aria-label="Progresso da jornada diária"
        >
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${progressPct}%` }}
            transition={{ duration: 1.2, ease: "easeOut" }}
            className="h-full bg-primary"
          />
        </div>
      </CardContent>
    </Card>
  );
}
