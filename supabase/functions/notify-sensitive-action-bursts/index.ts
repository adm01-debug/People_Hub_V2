// Edge Function: notify-sensitive-action-bursts
// Detecta atores com N+ ações sensíveis em <Xmin (configurável via
// public.security_alert_settings) e notifica admins respeitando o cooldown
// configurado. Cron-protegida: x-cron-secret OU Authorization Bearer SERVICE_ROLE_KEY.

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

interface Burst {
  actor_id: string;
  actor_email: string | null;
  actor_name: string | null;
  action_count: number;
  distinct_actions: number;
  first_at: string;
  last_at: string;
}

interface AlertSettings {
  threshold: number;
  window_minutes: number;
  cooldown_minutes: number;
}

const DEFAULT_SETTINGS: AlertSettings = {
  threshold: 5,
  window_minutes: 10,
  cooldown_minutes: 30,
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  const cronSecret = Deno.env.get("CRON_SECRET");
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
  const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
  const headerSecret = req.headers.get("x-cron-secret");
  const authHeader = req.headers.get("Authorization") ?? "";
  const bearer = authHeader.startsWith("Bearer ") ? authHeader.slice(7) : "";

  const okBySecret = !!(cronSecret && headerSecret === cronSecret);
  let okByService = !!(bearer && bearer === serviceRoleKey);

  if (!okBySecret && !okByService && bearer) {
    try {
      const probe = await fetch(
        `${supabaseUrl}/rest/v1/user_roles?select=user_id&limit=1`,
        {
          headers: { apikey: bearer, Authorization: `Bearer ${bearer}` },
        },
      );
      if (probe.status === 200) {
        okByService = true;
      }
      await probe.body?.cancel();
    } catch (e) {
      console.warn("bearer probe failed", (e as Error).message);
    }
  }
  void anonKey;

  if (!okBySecret && !okByService) {
    return jsonResponse({ error: "Unauthorized" }, 401);
  }

  const admin = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false },
  });

  // Load settings (fallback to defaults if anything goes wrong)
  let settings: AlertSettings = { ...DEFAULT_SETTINGS };
  const { data: settingsRow, error: sErr } = await admin
    .from("security_alert_settings")
    .select("threshold, window_minutes, cooldown_minutes")
    .eq("alert_type", "sensitive_action_burst")
    .maybeSingle();

  if (sErr) {
    console.warn("settings load failed, using defaults", sErr.message);
  } else if (settingsRow) {
    settings = {
      threshold: Number(settingsRow.threshold),
      window_minutes: Number(settingsRow.window_minutes),
      cooldown_minutes: Number(settingsRow.cooldown_minutes),
    };
  }

  console.log("burst-detection-config", settings);

  const { data: bursts, error: bErr } = await admin.rpc(
    "get_recent_sensitive_action_bursts",
    {
      _window_minutes: settings.window_minutes,
      _threshold: settings.threshold,
    },
  );

  if (bErr) {
    console.error("get_recent_sensitive_action_bursts error", bErr);
    return jsonResponse({ error: bErr.message }, 500);
  }

  const burstList = (bursts ?? []) as Burst[];

  let adminsNotified = 0;
  let errors = 0;

  for (const b of burstList) {
    const { data: notified, error: nErr } = await admin.rpc(
      "notify_sensitive_action_burst",
      {
        _actor_id: b.actor_id,
        _count: Number(b.action_count),
        _window_minutes: settings.window_minutes,
      },
    );
    if (nErr) {
      console.error("notify_sensitive_action_burst error", {
        actor: b.actor_id,
        err: nErr.message,
      });
      errors++;
    } else {
      adminsNotified += Number(notified ?? 0);
    }
  }

  return jsonResponse({
    bursts_detected: burstList.length,
    admins_notified: adminsNotified,
    errors,
    threshold: settings.threshold,
    window_minutes: settings.window_minutes,
    cooldown_minutes: settings.cooldown_minutes,
  });
});
