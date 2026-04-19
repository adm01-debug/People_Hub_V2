
User wants admin to see aggregated free-text comments from anonymous surveys, with pagination + search. Privacy: must remain anonymous (no user_id exposed).

Current state:
- `survey_responses` has `text_value` for `text` type questions
- Admin RLS already allows SELECT on all responses
- For anonymous surveys, `user_id` is null → already safe
- For non-anonymous, `user_id` is set → must NEVER expose it on this view

Approach: server-side RPC `get_survey_text_responses(_survey_id, _search, _limit, _offset)` that returns only `{question_text, text_value, created_at}` — never `user_id`. Admin-only via `has_role` check inside SECURITY DEFINER. Frontend: new tab "Comentários" in Clima page (admin-only) with survey selector, search input (debounced), pagination controls.

Pagination component already exists (`src/components/ui/pagination.tsx`).

# Plano — Comentários agregados anônimos no Clima (admin)

## 1. Backend (RPC SECURITY DEFINER)
Nova função `public.get_survey_text_responses`:
- Args: `_survey_id uuid`, `_search text DEFAULT NULL`, `_limit int DEFAULT 20`, `_offset int DEFAULT 0`
- Retorna: `question_text text`, `comment text`, `created_at timestamptz`, `total_count bigint`
- Acesso: apenas admin (`has_role(auth.uid(), 'admin')`) — `RAISE EXCEPTION` caso contrário
- Privacidade: **nunca seleciona `user_id`** — só `text_value`. Mesmo em pesquisas não-anônimas, a view de "comentários agregados" desacopla autoria por design
- Filtra: `q.type = 'text'`, `r.text_value IS NOT NULL AND length(trim(text_value)) > 0`
- Busca: ILIKE `%search%` em `text_value` quando informado
- Ordena: `created_at DESC`
- `total_count` via window function (`COUNT(*) OVER()`) para paginação

## 2. Hook
`useClimateComments(surveyId, search, page, pageSize)` em `src/hooks/useClimate.ts`:
- Debounce de 300ms na busca
- Chama RPC, retorna `{ comments, total, loading }`
- Cache simples por `(surveyId, search, page)` — sem realtime (comentários novos só aparecem ao refresh manual ou navegar — ok para baixa frequência)

## 3. UI — nova tab "Comentários" em `src/pages/Clima.tsx`
Visível só para `isAdmin`. Estrutura:
- Select de pesquisa (apenas active/closed; default = pesquisa ativa atual)
- Input de busca com ícone Search + debounce
- Lista de cards: pergunta (caption pequena cinza) + texto (corpo) + data relativa
- `<Pagination>` no rodapé (10 por página)
- Empty state quando vazio
- Banner de privacidade discreto: "Comentários exibidos sem identificação para preservar anonimato"

Como `Clima.tsx` já tem 251 linhas, extraio o conteúdo da nova aba para `src/components/clima/CommentsTab.tsx` (componente novo, ~120 linhas).

## 4. Privacidade & segurança
- RPC com `SECURITY DEFINER` + `search_path = public` + check de admin no topo
- Frontend nunca recebe `user_id`/`question_id`/`survey_id` na linha — só campos seguros
- Auditoria via Network: confirmar payload contém apenas `{question_text, comment, created_at, total_count}`

## 5. Entregáveis
1. Migration: `CREATE FUNCTION public.get_survey_text_responses(...)` + GRANT EXECUTE para `authenticated`
2. `src/hooks/useClimate.ts`: novo hook `useClimateComments`
3. `src/components/clima/CommentsTab.tsx`: novo componente
4. `src/components/clima/index.ts`: export do novo componente
5. `src/pages/Clima.tsx`: nova `<TabsTrigger>` + `<TabsContent>` (visível só se `isAdmin`)

## Modo necessário
Default mode (migration + 3 file edits + 1 new file).
