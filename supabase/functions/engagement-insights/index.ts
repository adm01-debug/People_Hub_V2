// Edge Function: engagement-insights
// Camada de IA da Etapa G ("estilo Axel AI").
// Os números NUNCA são inventados aqui: chegam já calculados pelas RPCs
// determinísticas get_engagement_risk_scores / get_leadership_scores.
// A IA apenas redige a explicação e prioriza as recomendações.
//
// Modos:
//   { kind: "risk_alert",        period_start?, period_end?, min_n? } -> risco por time
//   { kind: "leadership_score",  period_start?, period_end? }          -> score por gestor
//   { kind: "monthly_summary",   period_start?, period_end?, min_n? }  -> resumo mensal
//   { persist: true } persiste o resultado em ai_insights (service_role).

import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

// Mesmo algoritmo de toLocalDateString (@/lib/dates): edge function não pode importar alias "@/".
function toLocalDateString(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

const GATEWAY_URL = "https://ai.gateway.lovable.dev/v1/chat/completions";
const MODEL_SUMMARY = "google/gemini-3.5-flash";
const MODEL_RECOMMENDATION = "openai/gpt-5.4-mini";

const KINDS = ["monthly_summary", "risk_alert", "leadership_score"] as const;
type InsightKind = (typeof KINDS)[number];

interface RiskRow {
  department_id: string;
  department_name: string;
  respondentes: number | null;
  enps_atual: number | null;
  enps_anterior: number | null;
  delta_enps: number | null;
  dias_ausencia: number | null;
  one_on_ones: number | null;
  score_risco: number | null;
  risco: string;
}

interface LeadershipRow {
  manager_id: string;
  manager_name: string;
  department: string | null;
  liderados: number | null;
  media_clima: number | null;
  one_on_ones_realizados: number | null;
  feedbacks_enviados: number | null;
  score_lideranca: number | null;
}

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

const isDate = (v: unknown): v is string =>
  typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v));

/** Chamada ao gateway com repasse fiel de erro, no padrão de ponto-insights. */
async function callGateway(apiKey: string, model: string, payload: Record<string, unknown>) {
  const resp = await fetch(GATEWAY_URL, {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({ model, ...payload }),
  });

  if (!resp.ok) {
    if (resp.status === 429) {
      return { error: json({ error: "Limite de requisições atingido. Tente novamente em instantes." }, 429) };
    }
    if (resp.status === 402) {
      return { error: json({ error: "Créditos esgotados. Adicione créditos no workspace Lovable." }, 402) };
    }
    const detail = await resp.text();
    console.error("AI gateway error", resp.status, detail);
    return { error: json({ error: "Erro no gateway de IA" }, 500) };
  }

  const data = await resp.json();
  const args = data?.choices?.[0]?.message?.tool_calls?.[0]?.function?.arguments;
  if (typeof args !== "string") return { error: json({ error: "Resposta inválida da IA" }, 502) };

  try {
    return { data: JSON.parse(args) as Record<string, unknown> };
  } catch (e) {
    console.error("Falha ao interpretar tool arguments", e, args);
    return { error: json({ error: "Resposta inválida da IA" }, 502) };
  }
}

function summaryToolSchema() {
  return {
    name: "report_engagement_summary",
    description: "Resumo mensal por time e recomendações priorizadas.",
    parameters: {
      type: "object",
      properties: {
        headline: { type: "string", description: "Diagnóstico geral em uma frase, até 200 caracteres." },
        teams: {
          type: "array",
          items: {
            type: "object",
            properties: {
              department_name: { type: "string" },
              diagnosis: { type: "string", description: "Leitura do cenário do time, até 400 caracteres." },
            },
            required: ["department_name", "diagnosis"],
            additionalProperties: false,
          },
        },
        recommendations: {
          type: "array",
          items: {
            type: "object",
            properties: {
              priority: { type: "integer", description: "1 = mais urgente." },
              action: { type: "string", description: "Ação concreta, até 300 caracteres." },
              rationale: { type: "string", description: "Por que, citando os números recebidos." },
            },
            required: ["priority", "action", "rationale"],
            additionalProperties: false,
          },
        },
      },
      required: ["headline", "teams", "recommendations"],
      additionalProperties: false,
    },
  };
}

function riskToolSchema() {
  return {
    name: "report_risk_alerts",
    description: "Explicação dos alertas preditivos já calculados em SQL.",
    parameters: {
      type: "object",
      properties: {
        alerts: {
          type: "array",
          items: {
            type: "object",
            properties: {
              department_name: { type: "string" },
              explanation: { type: "string", description: "Até 400 caracteres, citando os fatores." },
              suggested_action: { type: "string", description: "Até 300 caracteres." },
            },
            required: ["department_name", "explanation", "suggested_action"],
            additionalProperties: false,
          },
        },
      },
      required: ["alerts"],
      additionalProperties: false,
    },
  };
}

function leadershipToolSchema() {
  return {
    name: "report_leadership_feedback",
    description: "Leitura qualitativa do score de liderança já calculado em SQL.",
    parameters: {
      type: "object",
      properties: {
        managers: {
          type: "array",
          items: {
            type: "object",
            properties: {
              manager_name: { type: "string" },
              reading: { type: "string", description: "Até 400 caracteres." },
              next_step: { type: "string", description: "Até 300 caracteres." },
            },
            required: ["manager_name", "reading", "next_step"],
            additionalProperties: false,
          },
        },
      },
      required: ["managers"],
      additionalProperties: false,
    },
  };
}

const SYSTEM_PROMPT =
  "Você é Axel, analista de clima organizacional. Você recebe métricas JÁ CALCULADAS por SQL. " +
  "Regra absoluta: nunca invente, arredonde ou recalcule números — cite apenas os que vieram no payload. " +
  "Times com risco 'sem_amostra' não têm dados suficientes: não os analise, apenas ignore. " +
  "Você nunca recebe dado individual identificável; não peça nomes nem respostas isoladas. " +
  "Escreva em português do Brasil, tom direto e sem jargão. " +
  "Retorne SEMPRE via a tool indicada, sem texto fora dela.";

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) return json({ error: "LOVABLE_API_KEY não configurada" }, 500);

    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!supabaseUrl || !serviceKey) return json({ error: "Supabase não configurado na function" }, 500);

    const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
    if (!body || typeof body !== "object") return json({ error: "Payload inválido" }, 400);

    const kind = body.kind as InsightKind;
    if (!KINDS.includes(kind)) {
      return json({ error: `kind inválido: use ${KINDS.join(", ")}` }, 400);
    }

    const periodStart = body.period_start;
    const periodEnd = body.period_end;
    if (periodStart !== undefined && !isDate(periodStart)) return json({ error: "period_start inválido (YYYY-MM-DD)" }, 400);
    if (periodEnd !== undefined && !isDate(periodEnd)) return json({ error: "period_end inválido (YYYY-MM-DD)" }, 400);
    if (periodStart && periodEnd && String(periodEnd) < String(periodStart)) {
      return json({ error: "periodo invalido" }, 400);
    }
    const minN = body.min_n === undefined ? undefined : Number(body.min_n);
    if (minN !== undefined && (!Number.isInteger(minN) || minN < 1 || minN > 100)) {
      return json({ error: "min_n inválido" }, 400);
    }

    // Client com o JWT do chamador: as RPCs aplicam autorização e k-anonimato.
    const authHeader = req.headers.get("Authorization") ?? "";
    const caller = createClient(supabaseUrl, Deno.env.get("SUPABASE_ANON_KEY") ?? serviceKey, {
      global: { headers: { Authorization: authHeader } },
      auth: { persistSession: false },
    });
    const admin = createClient(supabaseUrl, serviceKey, { auth: { persistSession: false } });

    const rpcArgs: Record<string, unknown> = {};
    if (periodStart) rpcArgs._period_start = periodStart;
    if (periodEnd) rpcArgs._period_end = periodEnd;

    let risk: RiskRow[] = [];
    let leadership: LeadershipRow[] = [];

    if (kind === "risk_alert") {
      const { data, error } = await caller.rpc("get_engagement_risk_scores", {
        ...rpcArgs,
        ...(minN === undefined ? {} : { _min_n: minN }),
      });
      if (error) return json({ error: error.message }, error.code === "42501" ? 403 : 400);
      risk = (data ?? []) as RiskRow[];
    } else if (kind === "leadership_score") {
      const { data, error } = await caller.rpc("get_leadership_scores", rpcArgs);
      if (error) return json({ error: error.message }, error.code === "42501" ? 403 : 400);
      leadership = (data ?? []) as LeadershipRow[];
    } else {
      const [riskRes, leadRes] = await Promise.all([
        caller.rpc("get_engagement_risk_scores", {
          ...rpcArgs,
          ...(minN === undefined ? {} : { _min_n: minN }),
        }),
        caller.rpc("get_leadership_scores", rpcArgs),
      ]);
      if (riskRes.error) return json({ error: riskRes.error.message }, riskRes.error.code === "42501" ? 403 : 400);
      if (leadRes.error) return json({ error: leadRes.error.message }, leadRes.error.code === "42501" ? 403 : 400);
      risk = (riskRes.data ?? []) as RiskRow[];
      leadership = (leadRes.data ?? []) as LeadershipRow[];
    }

    // Sem amostra suficiente em nada → não gasta crédito de IA.
    const analisavel = risk.filter((r) => r.risco !== "sem_amostra");
    if (kind !== "leadership_score" && analisavel.length === 0) {
      return json({ kind, payload: { nota: "sem_amostra", alertas: [] }, model: null, persisted: false });
    }
    if (kind === "leadership_score" && leadership.length === 0) {
      return json({ kind, payload: { nota: "sem_amostra", gestores: [] }, model: null, persisted: false });
    }

    const input = {
      period_start: periodStart ?? null,
      period_end: periodEnd ?? null,
      times: analisavel,
      gestores: kind === "leadership_score" ? leadership : undefined,
    };

    const tool =
      kind === "risk_alert" ? riskToolSchema() : kind === "leadership_score" ? leadershipToolSchema() : summaryToolSchema();
    const model = kind === "monthly_summary" ? MODEL_SUMMARY : MODEL_RECOMMENDATION;

    const { data, error } = await callGateway(LOVABLE_API_KEY, model, {
      messages: [
        { role: "system", content: SYSTEM_PROMPT },
        { role: "user", content: `Métricas agregadas (k-anonimato aplicado):\n${JSON.stringify(input)}` },
      ],
      tools: [{ type: "function", function: tool }],
      tool_choice: { type: "function", function: { name: tool.name } },
    });
    if (error) return error;

    let persisted = false;
    if (body.persist === true) {
      const { data: userData } = await caller.auth.getUser();
      const periodForRow = {
        period_start: periodStart ?? toLocalDateString(new Date(Date.now() - 180 * 86400000)),
        period_end: periodEnd ?? toLocalDateString(new Date()),
      };
      const rows: Record<string, unknown>[] = [];

      if (kind === "monthly_summary") {
        rows.push({ ...periodForRow, department_id: null, manager_id: null });
      } else if (kind === "risk_alert") {
        for (const r of analisavel) rows.push({ ...periodForRow, department_id: r.department_id, manager_id: null });
      } else {
        for (const m of leadership) rows.push({ ...periodForRow, department_id: null, manager_id: m.manager_id });
      }

      if (rows.length > 0) {
        const { error: upsertError } = await admin.from("ai_insights").upsert(
          rows.map((r) => ({ ...r, kind, payload: data, model, created_by: userData?.user?.id ?? null })),
          { onConflict: "kind,department_id,manager_id,period_start,period_end" },
        );
        if (upsertError) {
          console.error("Falha ao persistir ai_insights", upsertError);
        } else {
          persisted = true;
        }
      }
    }

    return json({ kind, payload: data, model, persisted });
  } catch (e) {
    console.error("engagement-insights error:", e);
    return json({ error: e instanceof Error ? e.message : "Erro desconhecido" }, 500);
  }
});