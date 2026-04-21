// Edge Function: notify-training-due-soon
// Envia notificação para alunos com matrícula ativa cujo treinamento vence em exatamente 3 dias.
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

function formatDateBR(yyyyMmDd: string): string {
  const [y, m, d] = yyyyMmDd.split("-");
  return `${d}/${m}/${y}`;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  // Auth: aceita x-cron-secret (se configurado) OU Authorization com service role key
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

  const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
  const admin = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false },
  });

  // due_date = today + 3 (UTC) — coluna `date` é pura, sem shift
  const today = new Date();
  const target = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate() + 3));
  const targetIso = target.toISOString().slice(0, 10); // YYYY-MM-DD

  // Busca treinamentos com due_date alvo
  const { data: trainings, error: tErr } = await admin
    .from("trainings")
    .select("id, title, due_date")
    .eq("due_date", targetIso);

  if (tErr) {
    console.error("trainings query error", tErr);
    return jsonResponse({ error: tErr.message }, 500);
  }

  if (!trainings || trainings.length === 0) {
    return jsonResponse({ processed: 0, notified: 0, skipped: 0, errors: 0, target_date: targetIso });
  }

  const trainingIds = trainings.map((t) => t.id);

  const { data: enrollments, error: eErr } = await admin
    .from("training_enrollments")
    .select("user_id, training_id, status")
    .in("training_id", trainingIds)
    .in("status", ["not_started", "in_progress"]);

  if (eErr) {
    console.error("enrollments query error", eErr);
    return jsonResponse({ error: eErr.message }, 500);
  }

  const trainingsById = new Map(trainings.map((t) => [t.id, t]));
  let notified = 0;
  let skipped = 0;
  let errors = 0;

  for (const enr of enrollments ?? []) {
    const t = trainingsById.get(enr.training_id);
    if (!t) {
      skipped++;
      continue;
    }
    const title = "Seu treinamento vence em 3 dias";
    const message = `O curso "${t.title}" tem prazo em ${formatDateBR(t.due_date as string)}. Continue de onde parou.`;
    const { error: nErr } = await admin.rpc("notify_user", {
      _user_id: enr.user_id,
      _type: "training",
      _title: title,
      _message: message,
      _link: "/treinamentos",
    });
    if (nErr) {
      console.error("notify_user error", { user: enr.user_id, training: t.id, err: nErr.message });
      errors++;
    } else {
      notified++;
    }
  }

  return jsonResponse({
    processed: enrollments?.length ?? 0,
    notified,
    skipped,
    errors,
    target_date: targetIso,
  });
});
