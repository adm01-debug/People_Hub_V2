// Ponto reminders - envia lembretes automáticos de bater ponto
// Executado periodicamente via pg_cron (a cada 5 min)
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const TZ = "America/Sao_Paulo";
const WINDOW_MIN = 10; // tolerância para disparar o lembrete

interface TimeConfig {
  user_id: string;
  start_time: string; // "HH:MM:SS"
  end_time: string;
  break_duration: string; // interval
}

interface TimeEntry {
  user_id: string;
  type: string;
  entry_at: string;
}

function getSaoPauloParts(d: Date) {
  const fmt = new Intl.DateTimeFormat("en-CA", {
    timeZone: TZ,
    year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", weekday: "short", hour12: false,
  });
  const parts = Object.fromEntries(fmt.formatToParts(d).map((p) => [p.type, p.value]));
  const dateISO = `${parts.year}-${parts.month}-${parts.day}`;
  const minutes = parseInt(parts.hour) * 60 + parseInt(parts.minute);
  const weekday = parts.weekday; // Mon, Tue...
  return { dateISO, minutes, weekday };
}

function hhmmToMin(hhmm: string): number {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
}

function withinWindow(nowMin: number, targetMin: number): boolean {
  return Math.abs(nowMin - targetMin) <= WINDOW_MIN;
}

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  // Sem este guard qualquer pessoa chamaria a função e dispararia lembretes de ponto
  // para toda a base, usando a service_role da função.
  const cronSecret = Deno.env.get("CRON_SECRET");
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  const headerSecret = req.headers.get("x-cron-secret");
  const authHeader = req.headers.get("Authorization") ?? "";
  const bearer = authHeader.startsWith("Bearer ") ? authHeader.slice(7) : "";
  const okBySecret = !!cronSecret && headerSecret === cronSecret;
  const okByService = !!bearer && bearer === serviceRoleKey;

  if (!okBySecret && !okByService) {
    return jsonResponse({ error: "Unauthorized" }, 401);
  }

  try {
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    );

    const now = new Date();
    const { dateISO, minutes: nowMin, weekday } = getSaoPauloParts(now);

    // Sábado/Domingo: pular
    if (weekday === "Sat" || weekday === "Sun") {
      return new Response(JSON.stringify({ skipped: "weekend", dateISO }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { data: configs, error: cfgErr } = await supabase
      .from("time_configurations")
      .select("user_id, start_time, end_time, break_duration");
    if (cfgErr) throw cfgErr;
    if (!configs || configs.length === 0) {
      return new Response(JSON.stringify({ processed: 0 }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Janela do dia em UTC para consultar entradas
    const dayStart = new Date(`${dateISO}T00:00:00-03:00`);
    const dayEnd = new Date(`${dateISO}T23:59:59-03:00`);

    const userIds = configs.map((c: TimeConfig) => c.user_id);
    const { data: entries } = await supabase
      .from("time_entries")
      .select("user_id, type, entry_at")
      .in("user_id", userIds)
      .gte("entry_at", dayStart.toISOString())
      .lte("entry_at", dayEnd.toISOString());

    // Ausências aprovadas hoje
    const { data: absences } = await supabase
      .from("absences")
      .select("user_id")
      .in("user_id", userIds)
      .eq("status", "approved")
      .lte("start_date", dateISO)
      .gte("end_date", dateISO);
    const absentUsers = new Set((absences ?? []).map((a) => a.user_id));

    // Feriados nacionais/pessoais hoje
    const { data: holidays } = await supabase
      .from("holidays")
      .select("user_id, date")
      .eq("date", dateISO);
    const holidayUserSet = new Set<string>();
    let nationalHoliday = false;
    for (const h of holidays ?? []) {
      if (h.user_id === null) nationalHoliday = true;
      else holidayUserSet.add(h.user_id);
    }
    if (nationalHoliday) {
      return new Response(JSON.stringify({ skipped: "national_holiday", dateISO }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Notificações já enviadas hoje (evita duplicidade além do dedup de 60s do notify_user)
    const { data: sentToday } = await supabase
      .from("notifications")
      .select("user_id, title")
      .in("user_id", userIds)
      .eq("type", "system")
      .gte("created_at", dayStart.toISOString());
    const sentSet = new Set((sentToday ?? []).map((n) => `${n.user_id}|${n.title}`));

    // Agrupar entradas por usuário
    const entriesByUser = new Map<string, TimeEntry[]>();
    for (const e of (entries ?? []) as TimeEntry[]) {
      const arr = entriesByUser.get(e.user_id) ?? [];
      arr.push(e);
      entriesByUser.set(e.user_id, arr);
    }

    let sent = 0;
    const results: Array<{ user_id: string; kind: string; ok: boolean }> = [];

    for (const cfg of configs as TimeConfig[]) {
      if (absentUsers.has(cfg.user_id) || holidayUserSet.has(cfg.user_id)) continue;

      const userEntries = entriesByUser.get(cfg.user_id) ?? [];
      const types = new Set(userEntries.map((e) => e.type));

      const startMin = hhmmToMin(cfg.start_time);
      const endMin = hhmmToMin(cfg.end_time);

      const reminders: Array<{ key: string; title: string; message: string; when: boolean }> = [
        {
          key: "check_in",
          title: "⏰ Hora de bater o ponto de entrada",
          message: `Sua jornada começa às ${cfg.start_time.slice(0, 5)}. Registre sua entrada.`,
          when: withinWindow(nowMin, startMin) && !types.has("check_in"),
        },
        {
          key: "check_out",
          title: "🏁 Hora de bater o ponto de saída",
          message: `Sua jornada termina às ${cfg.end_time.slice(0, 5)}. Registre sua saída.`,
          when: withinWindow(nowMin, endMin) && types.has("check_in") && !types.has("check_out"),
        },
      ];

      for (const r of reminders) {
        if (!r.when) continue;
        if (sentSet.has(`${cfg.user_id}|${r.title}`)) continue;
        const { error } = await supabase.rpc("notify_user", {
          _user_id: cfg.user_id,
          _type: "system",
          _title: r.title,
          _message: r.message,
          _link: "/ponto",
        });
        results.push({ user_id: cfg.user_id, kind: r.key, ok: !error });
        if (!error) sent++;
      }
    }

    return new Response(
      JSON.stringify({ processed: configs.length, sent, dateISO, nowMin, results }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  } catch (err) {
    console.error("ponto-reminders error", err);
    return new Response(JSON.stringify({ error: String(err) }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
