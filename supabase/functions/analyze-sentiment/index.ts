// Edge Function: analyze-sentiment
// Classifies climate survey comments as positive | neutral | negative
// using the Lovable AI Gateway with structured tool calling.

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

interface InputComment {
  id: string;
  text: string;
}

interface SentimentResult {
  id: string;
  sentiment: "positive" | "neutral" | "negative";
}

const MAX_BATCH = 50;
const MAX_TEXT_LEN = 1500;

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) {
      return new Response(JSON.stringify({ error: "LOVABLE_API_KEY não configurada" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const body = await req.json().catch(() => null);
    if (!body || !Array.isArray(body.comments)) {
      return new Response(JSON.stringify({ error: "Payload inválido: esperado { comments: [...] }" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const raw = body.comments as unknown[];
    const comments: InputComment[] = raw
      .filter((c): c is { id: unknown; text: unknown } => typeof c === "object" && c !== null)
      .map((c) => ({
        id: String((c as any).id ?? "").slice(0, 200),
        text: String((c as any).text ?? "").slice(0, MAX_TEXT_LEN),
      }))
      .filter((c) => c.id && c.text.trim().length > 0)
      .slice(0, MAX_BATCH);

    if (comments.length === 0) {
      return new Response(JSON.stringify({ results: [] }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const userPayload = comments.map((c) => `[${c.id}] ${c.text}`).join("\n\n");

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
              "Você é um classificador de sentimento. Classifique o sentimento geral de cada comentário de pesquisa de clima organizacional como 'positive', 'neutral' ou 'negative'. Retorne exatamente um item por id recebido, preservando os ids fornecidos entre colchetes.",
          },
          { role: "user", content: userPayload },
        ],
        tools: [
          {
            type: "function",
            function: {
              name: "classify_sentiments",
              description: "Retorna a classificação de sentimento de cada comentário recebido.",
              parameters: {
                type: "object",
                properties: {
                  results: {
                    type: "array",
                    items: {
                      type: "object",
                      properties: {
                        id: { type: "string" },
                        sentiment: {
                          type: "string",
                          enum: ["positive", "neutral", "negative"],
                        },
                      },
                      required: ["id", "sentiment"],
                      additionalProperties: false,
                    },
                  },
                },
                required: ["results"],
                additionalProperties: false,
              },
            },
          },
        ],
        tool_choice: { type: "function", function: { name: "classify_sentiments" } },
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
    const toolCall = aiData?.choices?.[0]?.message?.tool_calls?.[0];
    const argsStr = toolCall?.function?.arguments;
    let parsed: { results?: SentimentResult[] } = {};
    if (typeof argsStr === "string") {
      try {
        parsed = JSON.parse(argsStr);
      } catch (e) {
        console.error("Failed to parse tool arguments", e, argsStr);
      }
    }

    const validIds = new Set(comments.map((c) => c.id));
    const results: SentimentResult[] = (parsed.results ?? [])
      .filter((r) => r && validIds.has(r.id) && ["positive", "neutral", "negative"].includes(r.sentiment))
      .map((r) => ({ id: r.id, sentiment: r.sentiment }));

    return new Response(JSON.stringify({ results }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("analyze-sentiment error:", e);
    return new Response(
      JSON.stringify({ error: e instanceof Error ? e.message : "Erro desconhecido" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  }
});
