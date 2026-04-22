import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAnnounce } from "@/hooks/useAnnounce";

export interface SecurityAlertSettings {
  alert_type: string;
  threshold: number;
  window_minutes: number;
  cooldown_minutes: number;
  updated_at: string;
  updated_by: string | null;
  updated_by_email?: string | null;
  updated_by_name?: string | null;
}

const ALERT_TYPE = "sensitive_action_burst";

export function useSecurityAlertSettings() {
  const [settings, setSettings] = useState<SecurityAlertSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { announce } = useAnnounce();

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    const { data, error: err } = await supabase
      .from("security_alert_settings")
      .select("*")
      .eq("alert_type", ALERT_TYPE)
      .maybeSingle();

    if (err) {
      setError(err.message);
      setLoading(false);
      return;
    }
    if (!data) {
      setSettings(null);
      setLoading(false);
      return;
    }

    let updated_by_email: string | null = null;
    let updated_by_name: string | null = null;
    if (data.updated_by) {
      const { data: prof } = await supabase
        .from("profiles")
        .select("email, full_name")
        .eq("id", data.updated_by)
        .maybeSingle();
      updated_by_email = prof?.email ?? null;
      updated_by_name = prof?.full_name ?? null;
    }
    setSettings({ ...(data as SecurityAlertSettings), updated_by_email, updated_by_name });
    setLoading(false);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const save = useCallback(
    async (input: { threshold: number; windowMinutes: number; cooldownMinutes: number }) => {
      setSaving(true);
      setError(null);
      const { data, error: err } = await supabase.rpc("update_security_alert_settings", {
        _alert_type: ALERT_TYPE,
        _threshold: input.threshold,
        _window_minutes: input.windowMinutes,
        _cooldown_minutes: input.cooldownMinutes,
      });
      setSaving(false);
      if (err) {
        setError(err.message);
        announce(`Erro ao salvar configurações: ${err.message}`, "assertive");
        return false;
      }
      if (data) {
        const row = data as SecurityAlertSettings;
        setSettings((prev) => ({
          ...row,
          updated_by_email: prev?.updated_by_email ?? null,
          updated_by_name: prev?.updated_by_name ?? null,
        }));
        // refresh email/name of updater
        await load();
      }
      announce("Configurações de alerta salvas.", "polite");
      return true;
    },
    [announce, load],
  );

  return { settings, loading, saving, error, save, reload: load };
}
