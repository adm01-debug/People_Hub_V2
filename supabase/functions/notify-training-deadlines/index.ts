// Edge Function: notify-training-deadlines
// Sends training deadline notifications at D-7, D-3, D-1, D+0, D+7.
// Recipients:
//   - student (always)
//   - direct manager (D-1, D+0, D+7)
//   - all admins (D+0, D+7)
// Auth: x-cron-secret OR Authorization Bearer with SERVICE_ROLE_KEY,
// OR a user session whose user holds the admin role in user_roles
// (401 invalid session, 403 not admin) for the manual resend button.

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

type Marker = "D-7" | "D-3" | "D-1" | "D+0" | "D+7" | string;

const MARKER_BY_OFFSET: Record<number, Marker> = {
  7: "D-7",
  3: "D-3",
  1: "D-1",
  0: "D+0",
  [-7]: "D+7",
};

function titleFor(marker: Marker): string {
  switch (marker) {
    case "D-7":
      return "Seu treinamento vence em 7 dias";
    case "D-3":
      return "Seu treinamento vence em 3 dias";
    case "D-1":
      return "⚠ Seu treinamento vence amanhã";
    case "D+0":
      return "🚨 Seu treinamento vence hoje";
    case "D+7":
      return "Treinamento vencido há 7 dias";
    default:
      if (marker.startsWith("D-")) {
        const days = marker.slice(2);
        return `Seu treinamento vence em ${days} dias`;
      }
      return "Lembrete de treinamento";
  }
}

function studentMessage(marker: Marker, title: string, dueIso: string): string {
  const due = formatDateBR(dueIso);
  switch (marker) {
    case "D-7":
      return `O curso "${title}" tem prazo em ${due} (em 7 dias).`;
    case "D-3":
      return `O curso "${title}" tem prazo em ${due} (em 3 dias).`;
    case "D-1":
      return `O curso "${title}" tem prazo amanhã (${due}).`;
    case "D+0":
      return `O curso "${title}" vence hoje (${due}). Conclua antes do fim do dia.`;
    case "D+7":
      return `O curso "${title}" venceu há 7 dias (${due}) e ainda não foi concluído.`;
    default:
      if (marker.startsWith("D-")) {
        const days = marker.slice(2);
        return `O curso "${title}" tem prazo em ${due} (em ${days} dias).`;
      }
      return `Lembrete: O curso "${title}" tem prazo em ${due}.`;
  }
}

function managerMessage(
  marker: Marker,
  studentName: string,
  trainingTitle: string,
  dueIso: string,
): string {
  const due = formatDateBR(dueIso);
  switch (marker) {
    case "D-3":
      return `${studentName} tem o treinamento "${trainingTitle}" vencendo em 3 dias (${due}).`;
    case "D-1":
      return `${studentName} tem o treinamento "${trainingTitle}" vencendo amanhã (${due}).`;
    case "D+0":
      return `${studentName} tem o treinamento "${trainingTitle}" vencendo hoje (${due}).`;
    case "D+7":
      return `${studentName} está com o treinamento "${trainingTitle}" vencido há 7 dias (${due}).`;
    default:
      return `${studentName} — ${trainingTitle} (${due}).`;
  }
}

function adminMessage(
  marker: Marker,
  studentName: string,
  trainingTitle: string,
  dueIso: string,
): string {
  const due = formatDateBR(dueIso);
  if (marker === "D+0") {
    return `Treinamento "${trainingTitle}" de ${studentName} vence hoje (${due}).`;
  }
  return `Treinamento "${trainingTitle}" de ${studentName} venceu há 7 dias (${due}) sem conclusão.`;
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
  const supabaseUrl = Deno.env.get("SUPABASE_URL")!;

  if (!okBySecret && !okByService) {
    const authClient = createClient(
      supabaseUrl,
      Deno.env.get("SUPABASE_ANON_KEY") ?? serviceRoleKey,
      {
        global: { headers: { Authorization: authHeader } },
        auth: { persistSession: false },
      },
    );
    const {
      data: { user },
      error: authError,
    } = await authClient.auth.getUser();
    if (authError || !user) {
      return jsonResponse({ error: "Unauthorized" }, 401);
    }

    const roleClient = createClient(supabaseUrl, serviceRoleKey, {
      auth: { persistSession: false },
    });
    const { data: roleRow, error: roleError } = await roleClient
      .from("user_roles")
      .select("user_id")
      .eq("user_id", user.id)
      .eq("role", "admin")
      .limit(1);
    if (roleError || !roleRow || roleRow.length === 0) {
      return jsonResponse({ error: "Forbidden" }, 403);
    }
  }

  try {
  const admin = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false },
  });

  // targetDates is no longer the only filter, we filter manually per enrollment
  const getOffset = (dueIso: string): number => {
    const today = new Date();
    const todayUTC = Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate());
    const [y, m, d] = dueIso.split("-").map(Number);
    const dueUTC = Date.UTC(y, m - 1, d);
    return Math.round((dueUTC - todayUTC) / (24 * 60 * 60 * 1000));
  };

  const { data: trainings, error: tErr } = await admin
    .from("trainings")
    .select("id, title, due_date, notify_before_days, created_by")
    .not("due_date", "is", null);

  if (tErr) {
    console.error("trainings query error", tErr);
    return jsonResponse({ error: tErr.message }, 500);
  }

  if (!trainings || trainings.length === 0) {
    return jsonResponse({
      processed: 0,
      notified: 0,
    });
  }

  const trainingIds = trainings.map((t) => t.id);

  const { data: enrollments, error: eErr } = await admin
    .from("training_enrollments")
    .select("user_id, training_id, status, notify_before_days")
    .in("training_id", trainingIds)
    .in("status", ["not_started", "in_progress"]);

  if (eErr) {
    console.error("enrollments query error", eErr);
    return jsonResponse({ error: eErr.message }, 500);
  }

  // Preload student profiles (for manager_id + name)
  const studentIds = Array.from(
    new Set((enrollments ?? []).map((e) => e.user_id)),
  );
  const profilesById = new Map<
    string,
    { id: string; full_name: string; manager_id: string | null }
  >();
  if (studentIds.length > 0) {
    const { data: profs } = await admin
      .from("profiles")
      .select("id, full_name, manager_id")
      .in("id", studentIds);
    (profs ?? []).forEach((p) => profilesById.set(p.id, p));
  }

  // Preload admin user_ids
  const { data: adminRows } = await admin
    .from("user_roles")
    .select("user_id")
    .eq("role", "admin");
  const adminIds = Array.from(
    new Set((adminRows ?? []).map((r) => r.user_id)),
  );

  const trainingsById = new Map(trainings.map((t) => [t.id, t]));
  let notified = 0;
  let errors = 0;

  // Dedupe por dia: hoje 00:00 UTC.
  const startOfTodayIso = (() => {
    const d = new Date();
    return new Date(
      Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()),
    ).toISOString();
  })();
  let skippedDuplicates = 0;

  const sendNotification = async (
    userId: string,
    title: string,
    message: string,
  ) => {
    // Evita duplicatas no mesmo dia (mesmo destinatário + mesmo título de treinamento).
    const { data: existing, error: dupErr } = await admin
      .from("notifications")
      .select("id")
      .eq("user_id", userId)
      .eq("type", "training")
      .eq("title", title)
      .gte("created_at", startOfTodayIso)
      .limit(1);
    if (dupErr) {
      console.error("dedupe query error", { userId, err: dupErr.message });
    } else if (existing && existing.length > 0) {
      skippedDuplicates++;
      return;
    }

    const { error } = await admin.rpc("notify_user", {
      _user_id: userId,
      _type: "training",
      _title: title,
      _message: message,
      _link: "/treinamentos",
    });
    if (error) {
      console.error("notify_user error", { userId, err: error.message });
      errors++;
    } else {
      notified++;
    }
  };

  // Offsets secundários configuráveis via TRAINING_SECONDARY_OFFSETS
  // (CSV de inteiros, ex.: "3,1,0,-7"). Fallback preserva o comportamento
  // legado ("3,1,0,-7").
  const secondaryRaw = Deno.env.get("TRAINING_SECONDARY_OFFSETS") ?? "3,1,0,-7";
  const secondaryOffsets = secondaryRaw
    .split(",")
    .map((s) => Number.parseInt(s.trim(), 10))
    .filter((n) => Number.isFinite(n));

  for (const enr of enrollments ?? []) {
    const t = trainingsById.get(enr.training_id);
    if (!t) continue;
    const offset = getOffset(t.due_date as string);

    // Determine the user's specific notify window
    const userNotifyDays = enr.notify_before_days ?? t.notify_before_days ?? 7;

    // Notifica no D-user, nos offsets secundários configuráveis, e em D+7 (vencido).
    const activeOffsets = new Set<number>([userNotifyDays, ...secondaryOffsets]);

    if (!activeOffsets.has(offset)) continue;
    
    const marker = MARKER_BY_OFFSET[offset] || (offset === userNotifyDays ? `D-${offset}` : null);
    if (!marker) continue;
    
    const title = titleFor(marker as Marker);
    const profile = profilesById.get(enr.user_id);
    const studentName = profile?.full_name ?? "Colaborador";

    // 1) student — always
    await sendNotification(
      enr.user_id,
      title,
      studentMessage(marker, t.title as string, t.due_date as string),
    );

    // 2) direct manager — D-3, D-1, D+0, D+7
    // 3) instructor (created_by) — D-3 only
    if (marker === "D-3" || marker === "D-1" || marker === "D+0" || marker === "D+7") {
      const mgrTitle =
        marker === "D+7"
          ? `Treinamento vencido: ${studentName}`
          : marker === "D+0"
          ? `Treinamento vence hoje: ${studentName}`
          : marker === "D-1"
          ? `Treinamento de ${studentName} vence amanhã`
          : `Treinamento de ${studentName} vence em 3 dias`;

      const msg = managerMessage(
        marker as Marker,
        studentName,
        t.title as string,
        t.due_date as string,
      );

      // Notify direct manager
      if (profile?.manager_id) {
        await sendNotification(profile.manager_id, mgrTitle, msg);
      }

      // Notify instructor (D-3 only, as requested)
      if (marker === "D-3" && t.created_by && t.created_by !== profile?.manager_id) {
        await sendNotification(t.created_by as string, mgrTitle, msg);
      }
    }

    // 3) admins — D+0 and D+7 only
    if (marker === "D+0" || marker === "D+7") {
      const admTitle =
        marker === "D+0"
          ? `Treinamento vence hoje: ${studentName}`
          : `Treinamento vencido há 7d: ${studentName}`;
      const admMsg = adminMessage(
        marker,
        studentName,
        t.title as string,
        t.due_date as string,
      );
      for (const adminId of adminIds) {
        if (adminId === enr.user_id) continue; // student is also admin → skip dup
        await sendNotification(adminId, admTitle, admMsg);
      }
    }
  }

  return jsonResponse({
    processed: enrollments?.length ?? 0,
    notified,
    skipped_duplicates: skippedDuplicates,
    errors,
  });
  } catch (err) {
    console.error("notify-training-deadlines error", err);
    return jsonResponse({ error: err instanceof Error ? err.message : String(err) }, 500);
  }
});
