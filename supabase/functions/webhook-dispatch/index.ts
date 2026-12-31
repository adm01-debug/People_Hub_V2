// Worker de entrega de webhooks.
//
// Drena a fila public.webhook_deliveries: pega os registros devidos
// (status pending/failed com next_retry_at vencido), assina o corpo com
// HMAC-SHA256 usando o secret da assinatura e faz POST no target_url.
//
// Protegida por x-cron-secret (CRON_SECRET) ou Authorization Bearer com a
// SERVICE_ROLE_KEY, no mesmo padrao de notify-cron-failures.

import { createClient } from "https://esm.sh/@supabase/supabase-js@2.121.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-cron-secret",
};

// Quantos deliveries processar por execucao.
const BATCH_SIZE = 25;
// Timeout por tentativa de POST.
const DELIVERY_TIMEOUT_MS = 10_000;
// Backoff exponencial em segundos: 1min, 5min, 15min.
const BACKOFF_SECONDS = [60, 300, 900];

interface DeliveryRow {
  id: string;
  subscription_id: string;
  event_type: string;
  payload: unknown;
  attempt_count: number;
}

interface SubscriptionRow {
  id: string;
  target_url: string;
  secret: string;
  headers: Record<string, string> | null;
  max_retries: number;
  is_active: boolean;
}

async function hmacSha256Hex(secret: string, body: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const signature = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(body));
  return Array.from(new Uint8Array(signature))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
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
  const okBySecret = !!cronSecret && headerSecret === cronSecret;
  const okByService = !!bearer && bearer === serviceRoleKey;

  if (!okBySecret && !okByService) {
    return jsonResponse({ ok: false, error: "Unauthorized" }, 401);
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
  const supabase = createClient(supabaseUrl, serviceRoleKey);

  try {
    const nowIso = new Date().toISOString();

    const { data: due, error: dueError } = await supabase
      .from("webhook_deliveries")
      .select("id,subscription_id,event_type,payload,attempt_count")
      .in("status", ["pending", "failed"])
      .lte("next_retry_at", nowIso)
      .order("next_retry_at", { ascending: true })
      .limit(BATCH_SIZE);

    if (dueError) throw dueError;

    const rows = (due ?? []) as DeliveryRow[];
    if (rows.length === 0) {
      return jsonResponse({ ok: true, processed: 0, delivered: 0, failed: 0, abandoned: 0 });
    }

    const subIds = [...new Set(rows.map((r) => r.subscription_id))];
    const { data: subs, error: subsError } = await supabase
      .from("webhook_subscriptions")
      .select("id,target_url,secret,headers,max_retries,is_active")
      .in("id", subIds);

    if (subsError) throw subsError;

    const subMap = new Map<string, SubscriptionRow>(
      ((subs ?? []) as SubscriptionRow[]).map((s) => [s.id, s]),
    );

    let delivered = 0;
    let failed = 0;
    let abandoned = 0;

    for (const row of rows) {
      const sub = subMap.get(row.subscription_id);
      const attempt = row.attempt_count + 1;

      // Assinatura removida ou desligada: nada a entregar, mas o registro
      // nao pode ficar preso em pending para sempre.
      if (!sub || !sub.is_active) {
        await supabase
          .from("webhook_deliveries")
          .update({
            status: "abandoned",
            attempt_count: attempt,
            last_response_body: !sub ? "subscription not found" : "subscription inactive",
            next_retry_at: null,
          })
          .eq("id", row.id);
        abandoned += 1;
        continue;
      }

      const body = JSON.stringify({
        event: row.event_type,
        payload: row.payload,
        delivery_id: row.id,
        attempt,
        timestamp: nowIso,
      });
      const signature = await hmacSha256Hex(sub.secret, body);

      let responseCode: number | null = null;
      let responseBody = "";
      let ok = false;

      try {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), DELIVERY_TIMEOUT_MS);
        const res = await fetch(sub.target_url, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "X-Webhook-Event": row.event_type,
            "X-Webhook-Delivery": row.id,
            "X-Webhook-Attempt": String(attempt),
            "X-Webhook-Signature": `sha256=${signature}`,
            ...(sub.headers ?? {}),
          },
          body,
          signal: controller.signal,
        });
        clearTimeout(timer);
        responseCode = res.status;
        // Limita o corpo guardado para nao estourar a coluna.
        responseBody = (await res.text()).slice(0, 2000);
        ok = res.ok;
      } catch (err) {
        responseBody = err instanceof Error ? err.message : String(err);
      }

      if (ok) {
        await supabase
          .from("webhook_deliveries")
          .update({
            status: "delivered",
            attempt_count: attempt,
            last_response_code: responseCode,
            last_response_body: responseBody,
            delivered_at: new Date().toISOString(),
            next_retry_at: null,
          })
          .eq("id", row.id);
        delivered += 1;
        continue;
      }

      const exhausted = attempt >= Math.max(1, sub.max_retries);
      const backoff = BACKOFF_SECONDS[Math.min(attempt - 1, BACKOFF_SECONDS.length - 1)];
      await supabase
        .from("webhook_deliveries")
        .update({
          status: exhausted ? "abandoned" : "failed",
          attempt_count: attempt,
          last_response_code: responseCode,
          last_response_body: responseBody,
          next_retry_at: exhausted
            ? null
            : new Date(Date.now() + backoff * 1000).toISOString(),
        })
        .eq("id", row.id);

      if (exhausted) abandoned += 1;
      else failed += 1;
    }

    return jsonResponse({
      ok: true,
      processed: rows.length,
      delivered,
      failed,
      abandoned,
    });
  } catch (err) {
    console.error("[webhook-dispatch] fatal", err);
    return jsonResponse(
      { ok: false, error: err instanceof Error ? err.message : String(err) },
      500,
    );
  }
});
