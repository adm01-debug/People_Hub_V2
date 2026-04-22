// Edge Function: notify-sensitive-action-bursts
// Detecta atores com 5+ ações sensíveis em <10min e notifica admins.
// Cron-protegida: x-cron-secret OU Authorization Bearer SERVICE_ROLE_KEY.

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

const WINDOW_MINUTES = 10;
const THRESHOLD = 5;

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

  let okBySecret = !!(cronSecret && headerSecret === cronSecret);
  let okByService = !!(bearer && bearer === serviceRoleKey);

  // Fallback: validate JWT bearer via Supabase claims and require service_role.
  // Necessary because the edge runtime SERVICE_ROLE_KEY may differ from the
  // string the caller has (e.g. rotated keys, multiple project credentials).
  if (!okBySecret && !okByService && bearer) {
    try {
      const verifier = createClient(supabaseUrl, anonKey, {
        auth: { persistSession: false },
      });
      const { data, error } = await verifier.auth.getClaims(bearer);
      if (!error && data?.claims?.role === "service_role") {
        okByService = true;
      }
    } catch (e) {
      console.warn("getClaims failed", (e as Error).message);
    }
  }

  console.log("auth-check", {
    has_cron_secret_env: !!cronSecret,
    has_service_role_env: !!serviceRoleKey,
    has_header_secret: !!headerSecret,
    has_bearer: !!bearer,
    ok_by_secret: okBySecret,
    ok_by_service: okByService,
  });

  if (!okBySecret && !okByService) {
    return jsonResponse({ error: "Unauthorized" }, 401);
  }

  const admin = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false },
  });

  const { data: bursts, error: bErr } = await admin.rpc(
    "get_recent_sensitive_action_bursts",
    { _window_minutes: WINDOW_MINUTES, _threshold: THRESHOLD },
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
        _window_minutes: WINDOW_MINUTES,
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
    window_minutes: WINDOW_MINUTES,
    threshold: THRESHOLD,
  });
});
