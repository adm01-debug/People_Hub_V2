

## Card de resumo no topo da aba Rate Limit Hits

Card destacado acima da tabela com duas visões: top destinatário (último 24h) e gráfico de volume por hora.

### Arquitetura

```text
RateLimitHitsTab
   ├─ RateLimitHitsSummaryCard (novo, admin-only)
   │     ├─ Coluna esquerda: "Top destinatário (24h)"
   │     │     ├─ Avatar/Nome/Email do destinatário
   │     │     ├─ Total de hits + nº de tipos distintos
   │     │     └─ Botão "Filtrar por este destinatário" → aplica search
   │     └─ Coluna direita: BarChart "Hits por hora (últimas 24h)"
   │           └─ Recharts BarChart, 24 barras (uma por hora)
   ├─ Toolbar de filtros (existente)
   └─ Tabela + paginação (existente)

useRateLimitHitsSummary() (novo hook, admin-only)
   └─ supabase.rpc('get_rate_limit_hits_summary')
         └─ retorna { top_recipient: {...}, hourly_buckets: [{hour, count}, ...] }

DB
   └─ RPC nova: get_rate_limit_hits_summary()
         ├─ SECURITY DEFINER, has_role admin guard
         ├─ Top destinatário: GROUP BY user_id na janela de 24h
         │   ORDER BY SUM(hit_count) DESC LIMIT 1
         │   JOIN profiles para nome/email
         └─ Buckets: generate_series(now()-24h, now(), 1h) LEFT JOIN
             COUNT por date_trunc('hour', created_at)
```

### Mudanças

**1. Migração — nova RPC `get_rate_limit_hits_summary`**

```sql
CREATE OR REPLACE FUNCTION public.get_rate_limit_hits_summary()
RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER
SET search_path = public, pg_catalog
AS $$
DECLARE
  result jsonb;
  top_row jsonb;
  buckets jsonb;
BEGIN
  IF NOT has_role(auth.uid(), 'admin') THEN
    RAISE EXCEPTION 'Forbidden: admin role required';
  END IF;

  -- Top destinatário (24h) por soma de hit_count
  SELECT to_jsonb(t) INTO top_row
  FROM (
    SELECT
      h.user_id AS recipient_id,
      p.full_name AS recipient_name,
      p.email AS recipient_email,
      SUM(h.hit_count)::bigint AS total_hits,
      COUNT(DISTINCT h.type)::int AS distinct_types,
      COUNT(*)::int AS hit_rows
    FROM public.notification_rate_limit_hits h
    LEFT JOIN public.profiles p ON p.id = h.user_id
    WHERE h.created_at >= now() - interval '24 hours'
    GROUP BY h.user_id, p.full_name, p.email
    ORDER BY SUM(h.hit_count) DESC NULLS LAST
    LIMIT 1
  ) t;

  -- Buckets por hora (24 pontos)
  SELECT jsonb_agg(jsonb_build_object('hour', hour_ts, 'count', cnt) ORDER BY hour_ts)
  INTO buckets
  FROM (
    SELECT
      gs AS hour_ts,
      COALESCE(SUM(h.hit_count), 0)::bigint AS cnt
    FROM generate_series(
      date_trunc('hour', now() - interval '23 hours'),
      date_trunc('hour', now()),
      interval '1 hour'
    ) gs
    LEFT JOIN public.notification_rate_limit_hits h
      ON date_trunc('hour', h.created_at) = gs
     AND h.created_at >= now() - interval '24 hours'
    GROUP BY gs
  ) b;

  result := jsonb_build_object(
    'top_recipient', top_row,
    'hourly_buckets', COALESCE(buckets, '[]'::jsonb),
    'window_hours', 24
  );
  RETURN result;
END;
$$;

REVOKE ALL ON FUNCTION public.get_rate_limit_hits_summary() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_rate_limit_hits_summary() TO authenticated;
```

**2. Novo hook `src/hooks/useRateLimitHitsSummary.ts`**

- Admin-only (checa `useAuth().hasRole('admin')`).
- Tipos:
  - `TopRecipient { recipient_id, recipient_name, recipient_email, total_hits, distinct_types, hit_rows } | null`
  - `HourlyBucket { hour: string, count: number }`
  - Retorno: `{ topRecipient, hourlyBuckets, loading, error, reload }`
- `useEffect` carrega no mount; `reload()` exposto para o botão "Atualizar" da aba.

**3. Novo componente `src/components/audit/RateLimitHitsSummaryCard.tsx`**

- Props: `onFilterRecipient: (term: string) => void` (reusa `selectPerson`/handler de busca).
- Render:
  - `Card` com `CardHeader` ("Resumo (últimas 24h)") + `CardContent` em `grid lg:grid-cols-2 gap-4`.
  - **Esquerda — Top destinatário**: ícone `Crown`/`AlertOctagon`, nome (ou "—" + uuid abreviado se ausente), email, badges com `total_hits` e `distinct_types`. Botão `variant="outline" size="sm"` "Filtrar por este destinatário" chama `onFilterRecipient(email ?? name ?? recipient_id)`. Se `topRecipient` null → empty inline ("Sem hits nas últimas 24h").
  - **Direita — Gráfico**: `ResponsiveContainer h-[160px]` + Recharts `BarChart` com `XAxis` (hora formatada `HH:00` em pt-BR), `YAxis` allowDecimals=false, `Tooltip` (label = hora cheia formatada, value = "X hits"), `Bar dataKey="count" fill="hsl(var(--primary))" radius={[4,4,0,0]}`.
- Loading: 2 `Skeleton` lado a lado (h-32).
- Erro: msg discreta `text-destructive` no card; não quebra a tabela.
- A11y: `aria-label` no card ("Resumo de hits das últimas 24 horas"), gráfico com `role="img"` + `aria-label` descritivo do total.

**4. `src/components/audit/RateLimitHitsTab.tsx`**

- Importar `RateLimitHitsSummaryCard` e `useRateLimitHitsSummary`.
- No corpo (admin only), antes do `Card` principal, renderizar o summary card.
- Handler `selectPerson` já implementado é reusado: passar como `onFilterRecipient`.
- Botão "Atualizar" existente também chama `summary.reload()` (em paralelo a `reload()` da lista).

### Critérios de sucesso

- Card aparece no topo (acima dos filtros), só para admins.
- Top destinatário mostra nome/email + total de hits + tipos distintos nas últimas 24h.
- Botão "Filtrar por este destinatário" pré-aplica a busca da tabela (reuso do handler existente).
- Gráfico mostra 24 barras (uma por hora), inclusive horas com 0 hits.
- Tooltip do gráfico exibe hora cheia em pt-BR e contagem com sufixo "hit(s)".
- Loading/erro tratados sem quebrar a tabela.
- Não-admin: card não renderiza (mantém o card de "acesso negado" atual).

### Detalhes técnicos

- RPC retorna `jsonb` único para reduzir round-trips e simplificar o hook.
- `generate_series` garante 24 buckets fixos — UI nunca precisa preencher gaps.
- `date_trunc('hour', now())` alinha o último bucket à hora atual (não inclui parcial futuro).
- Recharts já é a lib padrão do projeto (regra de memória); reuso de `BarChart` (mesma stack do `EngagementPieChart`).
- Tooltip e XAxis usam helpers `safeFormatDistanceToNow`/`format` já no codebase via `date-fns` + `ptBR`.
- Sem persistência/cache local — recarrega sob demanda via `reload()` do botão da aba.
- `top_recipient` usa `SUM(hit_count)` (não `COUNT(*)`) porque cada linha em `notification_rate_limit_hits` já agrega via `hit_count` da janela em que estourou.

### Fora de escopo

- Top N destinatários (mais de 1) — escopo é "o destinatário com mais hits"; lista completa exigiria UI maior e está coberta pelos filtros.
- Janela configurável (1h/24h/7d) — escopo fixou 24h; pode virar próxima iteração.
- Gráfico de série temporal por tipo — explosão visual desnecessária para o card de resumo.
- Comparação semana-a-semana — fora do escopo deste card.

