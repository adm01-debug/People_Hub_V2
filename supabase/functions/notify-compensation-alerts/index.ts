// Edge Function: notify-compensation-alerts
// Avalia banco de horas de cada usuário contra as regras de compensação
// configuradas e envia notificação quando severity = critical.
// Auth: x-cron-secret OU Authorization Bearer com SERVICE_ROLE_KEY.

import { createClient } from "https://esm.sh/@supabase/supabase-js@2.57.4";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-cron-secret",
};

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

function toDayKey(d: Date): string {
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, "0");
  const day = String(d.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function isWeekendUTC(d: Date): boolean {
  const dow = d.getUTCDay();
  return dow === 0 || dow === 6;
}

interface Entry {
  user_id: string;
  entry_type: string;
  recorded_at: string;
}

interface Config {
  user_id: string | null;
  daily_work_hours: number | null;
  compensation_window_days: number | null;
  max_positive_balance_hours: number | null;
  max_negative_balance_hours: number | null;
}

interface CompEval {
  balanceMin: number;
  overCapMin: number;
  underCapMin: number;
  severity: "ok" | "warning" | "critical";
}

/** Pareia entradas do dia e soma minutos trabalhados. */
function dayWorkedMinutes(entriesOfDay: Entry[], eodRef: Date): number {
  const sorted = [...entriesOfDay].sort(
    (a, b) => new Date(a.recorded_at).getTime() - new Date(b.recorded_at).getTime(),
  );
  let total = 0;
  let openIn: Date | null = null;
  let onBreak = false;
  let breakStart: Date | null = null;
  for (const e of sorted) {
    const t = new Date(e.recorded_at);
    switch (e.entry_type) {
      case "entrada":
      case "clock_in":
        if (!openIn) openIn = t;
        break;
      case "saida":
      case "clock_out":
        if (openIn) {
          total += Math.max(0, (t.getTime() - openIn.getTime()) / 60000);
          openIn = null;
        }
        break;
      case "inicio_intervalo":
      case "break_start":
        if (openIn && !onBreak) {
          onBreak = true;
          breakStart = t;
        }
        break;
      case "fim_intervalo":
      case "break_end":
        if (onBreak && breakStart) {
          total -= Math.max(0, (t.getTime() - breakStart.getTime()) / 60000);
          onBreak = false;
          breakStart = null;
        }
        break;
    }
  }
  if (openIn) {
    total += Math.max(0, (eodRef.getTime() - openIn.getTime()) / 60000);
  }
  return Math.max(0, Math.round(total));
}

function evaluate(
  balanceMin: number,
  maxPosH: number,
  maxNegH: number,
): CompEval {
  const maxPos = maxPosH * 60;
  const maxNeg = maxNegH * 60;
  const overCap = balanceMin > maxPos ? balanceMin - maxPos : 0;
  const underCap = -balanceMin > maxNeg ? -balanceMin - maxNeg : 0;
  let util = 0;
  if (balanceMin > 0 && maxPos > 0) util = (balanceMin / maxPos) * 100;
  else if (balanceMin < 0 && maxNeg > 0) util = (balanceMin / maxNeg) * 100;
  const abs = Math.abs(util);
  let severity: "ok" | "warning" | "critical" = "ok";
  if (overCap > 0 || underCap > 0 || abs >= 100) severity = "critical";
  else if (abs >= 80) severity = "warning";
  return { balanceMin, overCapMin: overCap, underCapMin: underCap, severity };
}

function formatHours(min: number): string {
  const sign = min < 0 ? "-" : "";
  const abs = Math.abs(min);
  const h = Math.floor(abs / 60);
  const m = abs % 60;
  return `${sign}${h}h${String(m).padStart(2, "0")}`;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  const cronSecret = Deno.env.get("CRON_SECRET");
  const providedSecret = req.headers.get("x-cron-secret");
  const authHeader = req.headers.get("authorization") ?? "";
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
  const authorized =
    (cronSecret && providedSecret === cronSecret) ||
    (serviceRoleKey && authHeader === `Bearer ${serviceRoleKey}`);
  if (!authorized) return jsonResponse({ error: "unauthorized" }, 401);

  const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? "";
  const supabase = createClient(supabaseUrl, serviceRoleKey);

  try {
    // 1. Configurações: por usuário + global (user_id IS NULL)
    const { data: configs, error: cErr } = await supabase
      .from("time_configurations")
      .select(
        "user_id, daily_work_hours, compensation_window_days, max_positive_balance_hours, max_negative_balance_hours",
      );
    if (cErr) throw cErr;

    const globalCfg = (configs as Config[] | null)?.find((c) => c.user_id === null);
    const userCfg = new Map<string, Config>();
    for (const c of (configs as Config[] | null) ?? []) {
      if (c.user_id) userCfg.set(c.user_id, c);
    }

    // 2. Usuários alvo: quem possui config OU registros recentes
    const { data: profiles, error: pErr } = await supabase
      .from("profiles")
      .select("id");
    if (pErr) throw pErr;

    let notified = 0;
    let skipped = 0;
    const results: Array<{ user_id: string; severity: string; balance: string }> = [];

    for (const p of profiles ?? []) {
      const cfg = userCfg.get(p.id) ?? globalCfg;
      if (!cfg) {
        skipped++;
        continue;
      }
      const targetMinPerDay = (cfg.daily_work_hours ?? 8) * 60;
      const windowDays = cfg.compensation_window_days ?? 180;
      const maxPos = cfg.max_positive_balance_hours ?? 40;
      const maxNeg = cfg.max_negative_balance_hours ?? 20;

      const since = new Date();
      since.setUTCDate(since.getUTCDate() - Math.min(windowDays, 90));
      since.setUTCHours(0, 0, 0, 0);

      const { data: entries, error: eErr } = await supabase
        .from("time_entries")
        .select("user_id, entry_type, recorded_at")
        .eq("user_id", p.id)
        .gte("recorded_at", since.toISOString())
        .order("recorded_at", { ascending: true });
      if (eErr) throw eErr;

      const byDay = new Map<string, Entry[]>();
      for (const e of (entries as Entry[] | null) ?? []) {
        const key = toDayKey(new Date(e.recorded_at));
        const arr = byDay.get(key) ?? [];
        arr.push(e);
        byDay.set(key, arr);
      }

      const today = new Date();
      today.setUTCHours(0, 0, 0, 0);
      let balance = 0;
      const effectiveWindow = Math.min(windowDays, 90);
      for (let i = effectiveWindow - 1; i >= 0; i--) {
        const d = new Date(today);
        d.setUTCDate(d.getUTCDate() - i);
        const key = toDayKey(d);
        const dayEntries = byDay.get(key) ?? [];
        const eod = new Date(d);
        eod.setUTCHours(23, 59, 59, 999);
        const ref = d.getTime() === today.getTime() ? new Date() : eod;
        const worked = dayWorkedMinutes(dayEntries, ref);
        const target = isWeekendUTC(d) ? 0 : targetMinPerDay;
        balance += worked - target;
      }

      const evalRes = evaluate(balance, maxPos, maxNeg);
      results.push({
        user_id: p.id,
        severity: evalRes.severity,
        balance: formatHours(evalRes.balanceMin),
      });

      if (evalRes.severity !== "critical") continue;

      const msgParts: string[] = [
        `Seu saldo atual é de ${formatHours(evalRes.balanceMin)}.`,
      ];
      if (evalRes.overCapMin > 0) {
        msgParts.push(
          `Excede o teto positivo em ${formatHours(evalRes.overCapMin)} — planeje folga compensatória.`,
        );
      }
      if (evalRes.underCapMin > 0) {
        msgParts.push(
          `Débito excede o teto em ${formatHours(evalRes.underCapMin)} — reponha o quanto antes.`,
        );
      }

      const { error: nErr } = await supabase.rpc("notify_user", {
        _user_id: p.id,
        _type: "system",
        _title: "⚠ Banco de horas em nível crítico",
        _message: msgParts.join(" "),
        _link: "/ponto?tab=historico",
      });
      const notifiedOk = !nErr;
      if (notifiedOk) notified++;

      await supabase.from("compensation_alert_log").insert({
        user_id: p.id,
        balance_min: evalRes.balanceMin,
        over_cap_min: evalRes.overCapMin,
        under_cap_min: evalRes.underCapMin,
        severity: evalRes.severity,
        notified: notifiedOk,
        notes: nErr ? String(nErr.message ?? nErr) : null,
      });
    }

    return jsonResponse({
      ok: true,
      notified,
      skipped,
      evaluated: results.length,
      results,
    });
  } catch (err) {
    console.error("notify-compensation-alerts error", err);
    return jsonResponse({ error: String(err) }, 500);
  }
});
