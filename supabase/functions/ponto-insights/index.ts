// Edge Function: ponto-insights
// Gera insights personalizados sobre banco de horas usando o Lovable AI Gateway.
// Recebe um resumo pré-computado no cliente (nenhum acesso direto ao DB necessário).

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

interface DaySummary {
  date: string;
  workedMin: number;
  targetMin: number;
  deltaMin: number;
}

interface InsightPayload {
  windowDays: number;
  totalWorkedMin: number;
  totalTargetMin: number;
  balanceMin: number;
  positiveMin: number;
  negativeMin: number;
  daysWorked: number;
  daysExpected: number;
  days: DaySummary[];
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) {
      return new Response(JSON.stringify({ error: "LOVABLE_API_KEY não configurada" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const body = (await req.json().catch(() => null)) as InsightPayload | null;
    if (!body || !Array.isArray(body.days)) {
      return new Response(JSON.stringify({ error: "Payload inválido" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Compacta amostra para no máximo 60 dias
    const days = body.days.slice(-60).map((d) => ({
      date: d.date,
      w: Math.round(d.workedMin),
      t: Math.round(d.targetMin),
      d: Math.round(d.deltaMin),
    }));

    const summary = {
      janela_dias: body.windowDays,
      total_trabalhado_min: Math.round(body.totalWorkedMin),
      total_meta_min: Math.round(body.totalTargetMin),
      saldo_min: Math.round(body.balanceMin),
      extras_min: Math.round(body.positiveMin),
      debito_min: Math.round(body.negativeMin),
      dias_trabalhados: body.daysWorked,
      dias_esperados: body.daysExpected,
      diario: days,
    };

    const aiResp = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-3-flash-preview",
        messages: [
          {
            role: "system",
            content:
              "Você é um analista de RH especialista em gestão de jornada CLT no Brasil. Analise o banco de horas de um colaborador e gere entre 3 e 5 insights curtos, específicos e acionáveis em português. Aponte padrões (dias com mais extra, sequências negativas, subutilização), riscos (débito acumulado, excesso de horas extras acima do limite de 2h/dia) e recomendações concretas de compensação. Nunca invente dados fora do input. Seja direto e humano. Retorne SEMPRE via a tool `report_insights`.",
          },
          {
            role: "user",
            content:
              "Analise este resumo de banco de horas (minutos):\n" + JSON.stringify(summary),
          },
        ],
        tools: [
          {
            type: "function",
            function: {
              name: "report_insights",
              description: "Retorna os insights analisados sobre o banco de horas.",
              parameters: {
                type: "object",
                properties: {
                  overall: {
                    type: "string",
                    enum: ["positivo", "neutro", "atencao", "critico"],
                    description: "Situação geral do banco de horas.",
                  },
                  summary_line: {
                    type: "string",
                    description: "Uma frase curta (até 140 caracteres) resumindo o estado atual.",
                  },
                  insights: {
                    type: "array",
                    minItems: 3,
                    maxItems: 5,
                    items: {
                      type: "object",
                      properties: {
                        title: { type: "string", description: "Título curto (até 60 caracteres)." },
                        detail: {
                          type: "string",
                          description: "Explicação em 1-2 frases (até 240 caracteres).",
                        },
                        severity: {
                          type: "string",
                          enum: ["info", "positivo", "atencao", "critico"],
                        },
                      },
                      required: ["title", "detail", "severity"],
                      additionalProperties: false,
                    },
                  },
                  recommendations: {
                    type: "array",
                    minItems: 1,
                    maxItems: 4,
                    items: { type: "string", description: "Recomendação prática." },
                  },
                },
                required: ["overall", "summary_line", "insights", "recommendations"],
                additionalProperties: false,
              },
            },
          },
        ],
        tool_choice: { type: "function", function: { name: "report_insights" } },
      }),
    });

    if (!aiResp.ok) {
      if (aiResp.status === 429) {
        return new Response(
          JSON.stringify({ error: "Limite de requisições atingido. Tente novamente em instantes." }),
          { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } },
        );
      }
      if (aiResp.status === 402) {
        return new Response(
          JSON.stringify({ error: "Créditos esgotados. Adicione créditos no workspace Lovable." }),
          { status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" } },
        );
      }
      const t = await aiResp.text();
      console.error("AI gateway error", aiResp.status, t);
      return new Response(JSON.stringify({ error: "Erro no gateway de IA" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const aiData = await aiResp.json();
    const args = aiData?.choices?.[0]?.message?.tool_calls?.[0]?.function?.arguments;
    let parsed: unknown = null;
    if (typeof args === "string") {
      try {
        parsed = JSON.parse(args);
      } catch (e) {
        console.error("Failed to parse insights", e);
      }
    }
    if (!parsed) {
      return new Response(JSON.stringify({ error: "Resposta inválida da IA" }), {
        status: 502,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    return new Response(JSON.stringify(parsed), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("ponto-insights error:", e);
    return new Response(
      JSON.stringify({ error: e instanceof Error ? e.message : "Erro desconhecido" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  }
});
