// Edge function: send-email
// Envia e-mail baseado em template (email_templates) com interpolação {{var}}.
// Requer secret RESEND_API_KEY. Se ausente, salva no log e retorna aviso.
// Protegida por header x-cron-secret (CRON_SECRET) OU Authorization Bearer com SERVICE_ROLE_KEY.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-cron-secret",
};

const DEFAULT_FROM = "RH360 <no-reply@rh360.app>";

interface SendEmailPayload {
  template_code: string;
  locale?: string;
  to: string | string[];
  variables?: Record<string, string | number>;
}

function interpolate(tpl: string, vars: Record<string, string | number> = {}): string {
  return tpl.replace(/\{\{\s*(\w+)\s*\}\}/g, (_, k) => (vars[k] !== undefined ? String(vars[k]) : ""));
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  const cronSecret = Deno.env.get("CRON_SECRET");
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  const headerSecret = req.headers.get("x-cron-secret");
  const authHeader = req.headers.get("Authorization") ?? "";
  const bearer = authHeader.startsWith("Bearer ") ? authHeader.slice(7) : "";

  const okBySecret = !!cronSecret && headerSecret === cronSecret;
  const okByService = !!bearer && bearer === serviceRoleKey;

  if (!okBySecret && !okByService) {
    return new Response(JSON.stringify({ ok: false, error: "Unauthorized" }), {
      status: 401,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const resendKey = Deno.env.get("RESEND_API_KEY");
    const supabase = createClient(supabaseUrl, serviceRoleKey);

    const payload: SendEmailPayload = await req.json();
    const locale = payload.locale ?? "pt-BR";

    const { data: tpl, error: tplErr } = await supabase
      .from("email_templates")
      .select("subject,body_html,body_text")
      .eq("code", payload.template_code)
      .eq("locale", locale)
      .eq("is_active", true)
      .maybeSingle();
    if (tplErr) throw tplErr;
    if (!tpl) {
      return new Response(
        JSON.stringify({ ok: false, error: `Template ${payload.template_code}/${locale} não encontrado` }),
        { status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    const subject = interpolate(tpl.subject, payload.variables);
    const html = interpolate(tpl.body_html, payload.variables);
    const text = tpl.body_text ? interpolate(tpl.body_text, payload.variables) : undefined;
    const to = Array.isArray(payload.to) ? payload.to : [payload.to];
    // Remetente não é controlado pelo chamador: evita enviar em nome de domínio alheio.
    const from = DEFAULT_FROM;

    if (!resendKey) {
      console.warn("[send-email] RESEND_API_KEY ausente — email não enviado", { template_code: payload.template_code, to });
      return new Response(
        JSON.stringify({ ok: false, warning: "RESEND_API_KEY não configurado; envio simulado", subject }),
        { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    const resp = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${resendKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from, to, subject, html, text }),
    });
    const body = await resp.json();
    if (!resp.ok) {
      console.error("[send-email] Resend error", body);
      return new Response(JSON.stringify({ ok: false, error: body }), {
        status: 502, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    return new Response(JSON.stringify({ ok: true, id: body.id }), {
      status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("[send-email] fatal", e);
    return new Response(JSON.stringify({ ok: false, error: String(e) }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
