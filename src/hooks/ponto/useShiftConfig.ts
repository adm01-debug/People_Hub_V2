import { useCallback, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useTimeConfiguration } from "./useTimeConfiguration";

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

export const DEFAULT_SHIFT_CONFIG: ShiftConfig = {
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
};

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
 * Persiste alterações com upsert idempotente e invalida o cache compartilhado.
 */
/**
 * Regra mais restritiva aplicada quando a configuração existe mas não pôde ser
 * lida (HK-024): nunca presumir permissões. Espelha `DEFAULT_SHIFT_CONFIG`
 * apenas em duração/intervalo, que não concedem nada.
 */
export const RESTRICTIVE_SHIFT_CONFIG: ShiftConfig = {
  ...DEFAULT_SHIFT_CONFIG,
  allowOvertime: false,
  requirePhoto: true,
  maxPositiveHours: 0,
  maxNegativeHours: 0,
};

export function useShiftConfig(userId: string | null | undefined) {
  const { row, loading, error, refetch, invalidate } = useTimeConfiguration(userId);
  const [saving, setSaving] = useState(false);

  const config = useMemo<ShiftConfig | null>(() => {
    if (loading) return null;
    // Erro de leitura não é ausência de configuração: aplica a regra mais
    // restritiva para não liberar benefício que não se sabe se existe.
    if (error) return RESTRICTIVE_SHIFT_CONFIG;
    if (!row) return DEFAULT_SHIFT_CONFIG;
    return {
      id: row.id,
      userId: row.user_id,
      startTime: formatTime(row.start_time),
      endTime: formatTime(row.end_time),
      workMinutesPerDay: parseInterval(row.work_hours_per_day) || 480,
      breakMinutes: parseInterval(row.break_duration) || 60,
      allowOvertime: row.allow_overtime ?? true,
      requirePhoto: row.require_photo ?? false,
      compensationWindowDays: row.compensation_window_days ?? 180,
      maxPositiveHours: row.max_positive_balance_hours ?? 40,
      maxNegativeHours: row.max_negative_balance_hours ?? 20,
    };
  }, [row, loading, error]);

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
      await invalidate();
      return { ok: true };
    },
    [config, invalidate],
  );

  return { config, loading, error, saving, save, reload: invalidate, refetch };
}
