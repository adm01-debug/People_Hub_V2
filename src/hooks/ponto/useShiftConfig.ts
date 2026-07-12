import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

export interface ShiftConfig {
  id: string | null;
  userId: string | null;
  /** Horário de início da jornada padrão, formato HH:MM (24h). */
  startTime: string | null;
  /** Horário de fim previsto, formato HH:MM. */
  endTime: string | null;
  /** Meta diária em minutos (derivada de work_hours_per_day). */
  workMinutesPerDay: number;
  /** Duração planejada do intervalo em minutos. */
  breakMinutes: number;
  allowOvertime: boolean;
  requirePhoto: boolean;
  /** Janela (dias) para compensar o banco de horas. */
  compensationWindowDays: number;
  /** Teto de horas positivas acumuláveis. */
  maxPositiveHours: number;
  /** Teto de horas negativas (débito) permitidas. */
  maxNegativeHours: number;
}

function parseInterval(raw: string | null | undefined): number {
  if (!raw) return 0;
  const parts = String(raw).split(":");
  if (parts.length < 2) return 0;
  const h = Number(parts[0]) || 0;
  const m = Number(parts[1]) || 0;
  const s = parts.length >= 3 ? Number(parts[2]) || 0 : 0;
  return h * 60 + m + Math.floor(s / 60);
}

function minutesToInterval(min: number): string {
  const clamped = Math.max(0, Math.floor(min));
  const h = Math.floor(clamped / 60);
  const m = clamped % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:00`;
}

function formatTime(t: string | null): string | null {
  if (!t) return null;
  const [h = "00", m = "00"] = t.split(":");
  return `${h.padStart(2, "0")}:${m.padStart(2, "0")}`;
}

/**
 * Configuração de turno efetiva para o usuário: prioriza a linha específica
 * (user_id = uid) e, na ausência, cai para a configuração global (user_id NULL).
 * Persiste alterações com upsert idempotente.
 */
export function useShiftConfig(userId: string | null | undefined) {
  const [config, setConfig] = useState<ShiftConfig | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    const { data } = await supabase
      .from("time_configurations")
      .select(
        "id, user_id, start_time, end_time, work_hours_per_day, break_duration, allow_overtime, require_photo, compensation_window_days, max_positive_balance_hours, max_negative_balance_hours",
      )
      .or(userId ? `user_id.eq.${userId},user_id.is.null` : "user_id.is.null")
      .limit(2);

    const rows = data ?? [];
    const chosen =
      rows.find((r) => r.user_id === userId) ??
      rows.find((r) => r.user_id === null) ??
      null;

    setConfig(
      chosen
        ? {
            id: chosen.id,
            userId: chosen.user_id,
            startTime: formatTime(chosen.start_time as string | null),
            endTime: formatTime(chosen.end_time as string | null),
            workMinutesPerDay: parseInterval(chosen.work_hours_per_day as string) || 480,
            breakMinutes: parseInterval(chosen.break_duration as string) || 60,
            allowOvertime: chosen.allow_overtime ?? true,
            requirePhoto: chosen.require_photo ?? false,
            compensationWindowDays: chosen.compensation_window_days ?? 180,
            maxPositiveHours: chosen.max_positive_balance_hours ?? 40,
            maxNegativeHours: chosen.max_negative_balance_hours ?? 20,
          }
        : {
            id: null,
            userId: null,
            startTime: null,
            endTime: null,
            workMinutesPerDay: 480,
            breakMinutes: 60,
            allowOvertime: true,
            requirePhoto: false,
            compensationWindowDays: 180,
            maxPositiveHours: 40,
            maxNegativeHours: 20,
          },
    );
    setLoading(false);
  }, [userId]);

  useEffect(() => {
    load();
  }, [load]);

  const save = useCallback(
    async (patch: Partial<ShiftConfig>): Promise<{ ok: boolean; error?: string }> => {
      if (!config) return { ok: false, error: "Configuração não carregada" };
      setSaving(true);
      const merged: ShiftConfig = { ...config, ...patch };
      const payload = {
        id: merged.id ?? undefined,
        user_id: merged.userId,
        start_time: merged.startTime ? `${merged.startTime}:00` : null,
        end_time: merged.endTime ? `${merged.endTime}:00` : null,
        work_hours_per_day: minutesToInterval(merged.workMinutesPerDay),
        break_duration: minutesToInterval(merged.breakMinutes),
        allow_overtime: merged.allowOvertime,
        require_photo: merged.requirePhoto,
        compensation_window_days: Math.max(1, Math.round(merged.compensationWindowDays)),
        max_positive_balance_hours: Math.max(0, Math.round(merged.maxPositiveHours)),
        max_negative_balance_hours: Math.max(0, Math.round(merged.maxNegativeHours)),
      };
      const { error } = await supabase
        .from("time_configurations")
        .upsert(payload, { onConflict: "id" });
      setSaving(false);
      if (error) return { ok: false, error: error.message };
      await load();
      return { ok: true };
    },
    [config, load],
  );

  return { config, loading, saving, save, reload: load };
}
