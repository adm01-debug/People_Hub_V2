// Edge function: public-api
// API pública autenticada por Bearer token (tabela api_tokens).
// Endpoints iniciais:
//   GET /public-api/employees    -> lista de colaboradores ativos
//   GET /public-api/vacancies    -> vagas publicadas
//   GET /public-api/departments  -> departamentos
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
};

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  const started = Date.now();
  const url = new URL(req.url);
  const path = url.pathname.replace(/^\/public-api\/?/, "").replace(/^\/functions\/v1\/public-api\/?/, "");
  const auth = req.headers.get("authorization") ?? "";
  const token = auth.startsWith("Bearer ") ? auth.slice(7) : "";

  if (!token) {
    return json({ error: "Bearer token required" }, 401);
  }

  const supabase = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);

  const { data: verify, error: verifyErr } = await supabase.rpc("verify_api_token", { _token: token });
  if (verifyErr || !verify || verify.length === 0) {
    return json({ error: "Invalid or expired token" }, 401);
  }
  const tokenInfo = verify[0] as { token_id: string; owner_id: string; scopes: string[] };

  let status = 200;
  let body: unknown;
  try {
    if (path === "employees" || path === "") {
      requireScope(tokenInfo.scopes, "read:employees");
      const { data, error } = await supabase
        .from("profiles")
        .select("id,full_name,email,department_id,job_title_id")
        .limit(1000);
      if (error) {
        status = 500;
        body = { error: "Internal server error" };
      } else {
        body = { data };
      }
    } else if (path === "vacancies") {
      requireScope(tokenInfo.scopes, "read:vacancies");
      const { data, error } = await supabase.from("vacancies").select("*").eq("status", "published");
      if (error) {
        status = 500;
        body = { error: "Internal server error" };
      } else {
        body = { data };
      }
    } else if (path === "departments") {
      requireScope(tokenInfo.scopes, "read:organization");
      const { data, error } = await supabase.from("departments").select("*").eq("is_active", true);
      if (error) {
        status = 500;
        body = { error: "Internal server error" };
      } else {
        body = { data };
      }
    } else {
      status = 404;
      body = { error: `Endpoint not found: ${path}` };
    }
  } catch (e) {
    status = 403;
    body = { error: String(e) };
  }

  await supabase.from("api_audit_log").insert({
    token_id: tokenInfo.token_id,
    method: req.method,
    endpoint: path,
    status_code: status,
    ip_address: req.headers.get("x-forwarded-for"),
    user_agent: req.headers.get("user-agent"),
    duration_ms: Date.now() - started,
  });

  return json(body, status);
});

function requireScope(scopes: string[], required: string) {
  if (!scopes.includes(required) && !scopes.includes("*")) {
    throw new Error(`Missing scope: ${required}`);
  }
}
function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}
