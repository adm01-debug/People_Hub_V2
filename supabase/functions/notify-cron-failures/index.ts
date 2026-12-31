// Edge Function: notify-cron-failures
// Notifica todos os admins quando jobs agendados falham (status != succeeded/running/starting)
// nos últimos 10 minutos. Dedupe via notifications.link = "cron-failure://{runid}".
// Protegida por header x-cron-secret (opcional) OU Authorization Bearer com SERVICE_ROLE_KEY.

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

interface CronFailure {
  runid: number;
  jobid: number;
  jobname: string | null;
  status: string;
  start_time: string;
  end_time: string | null;
  return_message: string | null;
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

  // 1. Buscar falhas recentes (janela de 10 min)
  const { data: failures, error: fErr } = await admin.rpc("get_cron_failures_recent", {
    _minutes: 10,
  });

  if (fErr) {
    console.error("get_cron_failures_recent error", fErr);
    return jsonResponse({ error: fErr.message }, 500);
  }

  const failureList = (failures ?? []) as CronFailure[];

  if (failureList.length === 0) {
    return jsonResponse({
      failures_found: 0,
      notifications_sent: 0,
      skipped_dupes: 0,
      errors: 0,
    });
  }

  // 2. Buscar admins
  const { data: adminRows, error: aErr } = await admin
    .from("user_roles")
    .select("user_id")
    .eq("role", "admin");

  if (aErr) {
    console.error("admins query error", aErr);
    return jsonResponse({ error: aErr.message }, 500);
  }

  const adminIds = Array.from(new Set((adminRows ?? []).map((r) => r.user_id as string)));

  if (adminIds.length === 0) {
    return jsonResponse({
      failures_found: failureList.length,
      notifications_sent: 0,
      skipped_dupes: 0,
      errors: 0,
      note: "no admins to notify",
    });
  }

  let notificationsSent = 0;
  let skippedDupes = 0;
  let errors = 0;

  // 3. Para cada falha: dedupe + notificar admins
  for (const f of failureList) {
    const jobSlug = encodeURIComponent(f.jobname ?? `job-${f.jobid}`);
    const link = `/configuracoes?tab=audit&runid=${f.runid}&job=${jobSlug}`;

    const { data: existing, error: dErr } = await admin
      .from("notifications")
      .select("id")
      .like("link", `/configuracoes?tab=audit&runid=${f.runid}%`)
      .limit(1)
      .maybeSingle();

    if (dErr) {
      console.error("dedupe check error", { runid: f.runid, err: dErr.message });
      errors++;
      continue;
    }

    if (existing) {
      skippedDupes++;
      continue;
    }

    const jobName = f.jobname ?? `job#${f.jobid}`;
    const title = `⚠️ Job agendado falhou: ${jobName}`;
    const msgBase = f.return_message?.trim() || "(sem mensagem de retorno)";
    const message = `${f.status} — ${msgBase}`.slice(0, 1900);

    for (const userId of adminIds) {
      const { error: nErr } = await admin.rpc("notify_user", {
        _user_id: userId,
        _type: "system",
        _title: title.slice(0, 200),
        _message: message,
        _link: link,
      });
      if (nErr) {
        console.error("notify_user error", {
          user: userId,
          runid: f.runid,
          err: nErr.message,
        });
        errors++;
      } else {
        notificationsSent++;
      }
    }
  }

  return jsonResponse({
    failures_found: failureList.length,
    notifications_sent: notificationsSent,
    skipped_dupes: skippedDupes,
    errors,
    admins_count: adminIds.length,
  });
  } catch (err) {
    console.error("notify-cron-failures error", err);
    return jsonResponse({ error: err instanceof Error ? err.message : String(err) }, 500);
  }
});
