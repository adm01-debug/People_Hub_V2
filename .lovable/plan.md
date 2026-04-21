

## Filtros na aba "Rate Limit Hits"

Adicionar filtros de período, tipo de notificação e busca por nome/email no card `RateLimitHitsTab`, com filtragem feita no servidor para preservar paginação correta.

### Arquitetura

```text
RateLimitHitsTab
   ├─ Toolbar (nova)
   │     ├─ Input busca (nome/email — ator OU destinatário)
   │     ├─ NativeSelect "Período" (todos | hoje | 7d | 30d)
   │     ├─ NativeSelect "Tipo" (todos | tipos distintos)
   │     └─ Botão "Limpar filtros" (visível quando algum filtro ativo)
   ├─ Indicador "{filtrados} de {total}"
   └─ Tabela + paginação (existente)

useRateLimitHits({ pageSize, search, period, type })
   └─ supabase.rpc('get_rate_limit_hits', { _limit, _offset, _search, _since, _type })

DB
   └─ RPC atualizada: get_rate_limit_hits(_limit, _offset, _search, _since, _type)
         ├─ Mantém colunas existentes + total_count
         ├─ WHERE opcional: created_at >= _since
         ├─ WHERE opcional: type = _type
         └─ WHERE opcional ILIKE em actor_name/email/recipient_name/email
```

### Mudanças

**1. Migração — atualizar `get_rate_limit_hits`**

Adicionar 3 parâmetros opcionais à RPC existente, mantendo assinatura compatível via defaults `NULL`:

- `_search text DEFAULT NULL` → aplica `ILIKE '%' || _search || '%'` em `actor_profile.full_name`, `actor_profile.email`, `recipient_profile.full_name`, `recipient_profile.email` (OR).
- `_since timestamptz DEFAULT NULL` → `created_at >= _since` quando não nulo.
- `_type text DEFAULT NULL` → `type = _type` quando não nulo e diferente de `'all'`.

`total_count` é recalculado com os mesmos filtros via `COUNT(*) OVER ()` no SELECT principal — paginação permanece correta.

**2. Nova RPC auxiliar `get_rate_limit_hit_types()`**

Retorna `text[]` com tipos distintos presentes em `notification_rate_limit_hits` (cacheável). Usado para popular o `NativeSelect` "Tipo" sem hardcoded.

```sql
CREATE OR REPLACE FUNCTION public.get_rate_limit_hit_types()
RETURNS text[] LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = public, pg_catalog AS $$
  SELECT COALESCE(array_agg(DISTINCT type ORDER BY type), '{}')
  FROM public.notification_rate_limit_hits
  WHERE has_role(auth.uid(), 'admin');
$$;
REVOKE ALL ON FUNCTION public.get_rate_limit_hit_types() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_rate_limit_hit_types() TO authenticated;
```

**3. `src/hooks/useRateLimitHits.ts`**

- Aceitar `options.search`, `options.period`, `options.type`.
- Converter `period` em `_since`:
  - `today` → início do dia local (`new Date(); setHours(0,0,0,0)`)
  - `7d` → `Date.now() - 7*86400_000`
  - `30d` → `Date.now() - 30*86400_000`
  - `all` → `null`
- Resetar `page` para 1 quando qualquer filtro muda (`useEffect` com deps em search/period/type).
- Debounce no `search` (300ms) via `useEffect` + timeout, para não disparar RPC a cada tecla.
- Passar `_search`, `_since`, `_type` ao `supabase.rpc('get_rate_limit_hits', ...)`.

**4. Novo hook `src/hooks/useRateLimitHitTypes.ts`**

Hook simples que chama `get_rate_limit_hit_types` uma vez ao montar (admin only). Retorna `{ types: string[], loading: boolean }`. Usado para popular o select de tipos.

**5. `src/components/audit/RateLimitHitsTab.tsx`**

- Estado local: `searchInput`, `period: 'all'|'today'|'7d'|'30d'`, `type: string` (default `'all'`).
- Toolbar nova entre `CardHeader` e `CardContent` (ou no topo do `CardContent`):
  - `Input` com ícone `Search`, `aria-label="Buscar por nome ou email"`.
  - `NativeSelect` período (4 opções fixas).
  - `NativeSelect` tipo (alimentado por `useRateLimitHitTypes`).
  - Botão "Limpar filtros" (`variant="ghost" size="sm"`) visível quando `searchInput || period !== 'all' || type !== 'all'`.
- Indicador discreto: `Mostrando X resultado(s)` (já existe parcialmente — adaptar para refletir filtros).
- Empty state diferenciado: se `totalCount === 0` mas há filtros ativos, exibir "Nenhum hit corresponde aos filtros" + botão "Limpar filtros" embutido (em vez do empty atual "Nenhum limite atingido").
- Passar `search` (debounced), `period`, `type` para `useRateLimitHits`.

A11y:
- `aria-label` em todos os controles de filtro.
- `role="search"` no wrapper da toolbar.
- Anúncio via `useAnnounce` quando filtros mudam o resultado: `"X resultados encontrados"`.

### Critérios de sucesso

- Digitar parte de nome ou email filtra (debounce 300ms), atinge ator OU destinatário.
- Selecionar "Hoje/7 dias/30 dias" restringe via `created_at` no servidor; paginação reflete o total filtrado.
- Selecionar tipo específico filtra exatamente por aquele tipo.
- Mudar qualquer filtro reseta a página para 1.
- "Limpar filtros" volta ao estado inicial em um clique.
- Empty state distingue "sem dados" de "sem resultados para os filtros".
- Não-admin continua vendo o card de acesso negado (sem mudanças).

### Detalhes técnicos

- Filtragem no **servidor** (não client-side) — essencial porque o hook já usa paginação por `_limit/_offset` e `total_count`. Filtrar só na página atual quebraria a paginação.
- RPC mantém compatibilidade: parâmetros novos têm `DEFAULT NULL`, callers existentes (se houver) continuam funcionando.
- Período usa `created_at >= _since` (limite inferior aberto-no-futuro) — alinhado com semântica "últimos X dias" / "hoje em diante do início do dia".
- `NativeSelect` (regra de projeto, Radix Select banido).
- Debounce simples via `useEffect` + `setTimeout`/`clearTimeout`, sem dependência externa.
- `useRateLimitHitTypes` usa cache via estado local do componente — recarrega só ao remount.
- Sem persistência de filtros em URL/localStorage — exploratório, consistente com `CronJobsTab`.

### Fora de escopo

- Range de datas custom (date picker) — período fixo cobre os casos de auditoria comuns.
- Filtro por contagem mínima de hits (ex.: "≥10 hits") — sem demanda atual.
- Export CSV dos resultados filtrados — próxima iteração se necessário.
- Filtro por ator vs destinatário separados — busca única em ambos é mais ergonômica para investigação.

