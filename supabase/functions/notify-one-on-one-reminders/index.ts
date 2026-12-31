// Edge Function: notify-one-on-one-reminders
// Sends 1:1 reminders to manager and report:
//   - D-1: scheduled_at within ~24h (window: now+23h .. now+25h)
//   - D+0: scheduled_at within ~next 2h (window: now-1h .. now+2h)
// Auth: x-cron-secret OR Authorization Bearer with SERVICE_ROLE_KEY.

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

function formatTimeBR(d: Date): string {
  return d.toLocaleTimeString("pt-BR", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "America/Sao_Paulo",
  });
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  const cronSecret = Deno.env.get("CRON_SECRET");
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  const headerSecret = req.headers.get("x-cron-secret");
  const authHeader = req.headers.get("Authorization") ?? "";
  const bearer = authHeader.startsWith("Bearer ") ? authHeader.slice(7) : "";

  const okBySecret = cronSecret && headerSecret === cronSecret;
  const okByService = bearer && bearer === serviceRoleKey;
  if (!okBySecret && !okByService) {
    return jsonResponse({ error: "Unauthorized" }, 401);
  }

  try {
  const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
  const admin = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false },
  });

  const now = Date.now();
  const dMinus1Start = new Date(now + 23 * 3600 * 1000).toISOString();
  const dMinus1End = new Date(now + 25 * 3600 * 1000).toISOString();
  const dZeroStart = new Date(now - 1 * 3600 * 1000).toISOString();
  const dZeroEnd = new Date(now + 2 * 3600 * 1000).toISOString();

  // Fetch both windows in parallel
  const [d1Res, d0Res] = await Promise.all([
    admin
      .from("one_on_ones")
      .select("id, manager_id, report_id, scheduled_at, status")
      .eq("status", "scheduled")
      .gte("scheduled_at", dMinus1Start)
      .lte("scheduled_at", dMinus1End),
    admin
      .from("one_on_ones")
      .select("id, manager_id, report_id, scheduled_at, status")
      .eq("status", "scheduled")
      .gte("scheduled_at", dZeroStart)
      .lte("scheduled_at", dZeroEnd),
  ]);

  if (d1Res.error) {
    console.error("d-1 query error", d1Res.error);
    return jsonResponse({ error: d1Res.error.message }, 500);
  }
  if (d0Res.error) {
    console.error("d+0 query error", d0Res.error);
    return jsonResponse({ error: d0Res.error.message }, 500);
  }

  type Meeting = {
    id: string;
    manager_id: string;
    report_id: string;
    scheduled_at: string;
    status: string;
  };

  const meetings: Array<{ marker: "D-1" | "D+0"; m: Meeting }> = [
    ...(d1Res.data ?? []).map((m) => ({ marker: "D-1" as const, m })),
    ...(d0Res.data ?? []).map((m) => ({ marker: "D+0" as const, m })),
  ];

  if (meetings.length === 0) {
    return jsonResponse({ processed: 0, notified: 0 });
  }

  // Preload participant profiles
  const userIds = Array.from(
    new Set(meetings.flatMap(({ m }) => [m.manager_id, m.report_id])),
  );
  const profilesById = new Map<string, { id: string; full_name: string }>();
  if (userIds.length > 0) {
    const { data: profs } = await admin
      .from("profiles")
      .select("id, full_name")
      .in("id", userIds);
    (profs ?? []).forEach((p) => profilesById.set(p.id, p));
  }

  let notified = 0;
  let errors = 0;

  const sendNotification = async (
    userId: string,
    title: string,
    message: string,
    link: string,
  ) => {
    const { error } = await admin.rpc("notify_user", {
      _user_id: userId,
      _type: "one_on_one",
      _title: title,
      _message: message,
      _link: link,
    });
    if (error) {
      console.error("notify_user error", { userId, err: error.message });
      errors++;
    } else {
      notified++;
    }
  };

  for (const { marker, m } of meetings) {
    const when = new Date(m.scheduled_at);
    const hhmm = formatTimeBR(when);
    const managerName = profilesById.get(m.manager_id)?.full_name ?? "gestor";
    const reportName = profilesById.get(m.report_id)?.full_name ?? "colaborador";
    const link = `/one-on-one?id=${m.id}`;

    const titleManager =
      marker === "D-1"
        ? `Lembrete: 1:1 com ${reportName} amanhã`
        : `Hoje: 1:1 com ${reportName} às ${hhmm}`;
    const titleReport =
      marker === "D-1"
        ? `Lembrete: 1:1 com ${managerName} amanhã`
        : `Hoje: 1:1 com ${managerName} às ${hhmm}`;

    const msgManager =
      marker === "D-1"
        ? `Você tem uma 1:1 com ${reportName} amanhã às ${hhmm}.`
        : `Sua 1:1 com ${reportName} é hoje às ${hhmm}.`;
    const msgReport =
      marker === "D-1"
        ? `Você tem uma 1:1 com ${managerName} amanhã às ${hhmm}.`
        : `Sua 1:1 com ${managerName} é hoje às ${hhmm}.`;

    await sendNotification(m.manager_id, titleManager, msgManager, link);
    if (m.report_id !== m.manager_id) {
      await sendNotification(m.report_id, titleReport, msgReport, link);
    }
  }

  return jsonResponse({
    processed: meetings.length,
    notified,
    errors,
  });
  } catch (err) {
    console.error("notify-one-on-one-reminders error", err);
    return jsonResponse({ error: err instanceof Error ? err.message : String(err) }, 500);
  }
});
