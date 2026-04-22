

## Limite de fixados configurável por usuário

### Objetivo

Substituir o `MAX_PINNED_ITEMS = 10` fixo por um limite configurável por usuário (5–50), persistido no servidor, com UI de ajuste na página `/configuracoes/favoritos` e fallback local.

### Estado atual

- `usePinnedSearches.ts` exporta `MAX_PINNED_ITEMS = 10` constante.
- Usado em: `GlobalSearch.tsx` (atLimit, toast, atalho), `PinnedSection.tsx` (badge `X / 10`), `ResultsSection.tsx` (banner), `RecentsSection.tsx`, página de favoritos.
- Persistência server-side via `user_pinned_searches` (tabela já existente).
- Não há tabela de preferências de usuário ainda.

### Solução

**1. Nova tabela `user_preferences`** (migration)

```sql
CREATE TABLE public.user_preferences (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  pinned_limit integer NOT NULL DEFAULT 10 CHECK (pinned_limit BETWEEN 5 AND 50),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.user_preferences ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users view own preferences" ON public.user_preferences
  FOR SELECT TO authenticated USING (user_id = auth.uid());
CREATE POLICY "Users insert own preferences" ON public.user_preferences
  FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());
CREATE POLICY "Users update own preferences" ON public.user_preferences
  FOR UPDATE TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());
```

Trigger `updated_at` reaproveitado do padrão existente. Range 5–50 protege contra abuso e mantém UX (badges pequenas, scroll razoável).

**2. Novo hook `usePinnedLimit`** em `src/hooks/usePinnedLimit.ts`

- Busca `pinned_limit` da tabela ao montar; cache em `localStorage` (chave `hr:pinned-limit:<userId>`) para resposta instantânea offline-first.
- Expõe `{ limit: number, setLimit: (n: number) => Promise<void>, loading: boolean, error: Error | null }`.
- Constantes: `DEFAULT_PINNED_LIMIT = 10`, `MIN_PINNED_LIMIT = 5`, `MAX_PINNED_LIMIT = 50`.
- `setLimit` faz upsert otimista (atualiza estado local + cache, depois persiste; rollback em erro com toast).
- Sem auth → retorna `DEFAULT_PINNED_LIMIT` e `setLimit` no-op.

**3. Refatorar `usePinnedSearches.ts`**

- Remover constante `MAX_PINNED_ITEMS` exportada (ou mantê-la como `DEFAULT_PINNED_LIMIT` para compat de testes existentes).
- Aceitar `limit?: number` opcional no hook (default `DEFAULT_PINNED_LIMIT`); `pin()` usa esse limit.
- Internamente, ler `usePinnedLimit()` direto (mais simples) — hook fica auto-suficiente. Trade-off: mais um query por mount, mitigado por cache.

**4. Atualizar consumidores**

- `GlobalSearch.tsx`: `const { limit } = usePinnedLimit()`; substituir `MAX_PINNED_ITEMS` por `limit` em `atLimit`, mensagens de toast/announce, dica do rodapé.
- `PinnedSection.tsx`: receber `limit` via prop ou consumir hook → badge `X / limit`.
- `ResultsSection.tsx` e `RecentsSection.tsx`: idem (banner mostra "Limite de X fixados…").
- Página `/configuracoes/favoritos` (`PinnedSearches.tsx`): novo card "Configurações de fixados" com slider/input numérico (5–50), valor atual, botão "Salvar", descrição explicativa em PT-BR.

**5. Validação e edge cases**

- Se usuário tem mais fixados que o novo `limit` (reduziu de 20 → 10): **não remover** automaticamente. UI mostra warning "Você tem X fixados; novos itens não poderão ser adicionados até desafixar Y." `pin()` continua bloqueando até `pinnedItems.length < limit`.
- Limit alterado em outra aba: realtime opcional via canal `user_preferences:<userId>` (fora de escopo — recarregar página resolve; cache local invalida na próxima query).
- Migrations não criam linha por usuário; row é criada lazy no primeiro `setLimit`. Default `10` aplicado client-side quando query retorna vazia.

### Mudanças

**Migration:**
- `supabase/migrations/<ts>_user_preferences.sql` — tabela + RLS + trigger updated_at.

**Novos:**
- `src/hooks/usePinnedLimit.ts` — hook com cache local + persistência server.
- `src/components/pinned/PinnedLimitCard.tsx` — UI de configuração (Card + Slider/Input + Button).
- `src/test/regressions/pinned-limit-configurable.test.tsx`:
  - `usePinnedLimit` retorna default 10 sem dados; reflete valor server após query.
  - `setLimit(15)` atualiza otimisticamente, persiste, e reflete em `usePinnedSearches.pin()`.
  - Limite < 5 ou > 50 rejeitado client-side com toast.
  - Reduzir limit abaixo do count atual não deleta itens; novos `pin()` retornam `"limit-reached"`.
  - Cache `localStorage` evita flicker em remount.

**Modificados:**
- `src/hooks/usePinnedSearches.ts` — consumir `usePinnedLimit()` ou aceitar `limit` opcional; remover constante hard-coded (manter export como `DEFAULT_PINNED_LIMIT` para compat).
- `src/components/layout/GlobalSearch.tsx` — usar `limit` dinâmico em todas as menções.
- `src/components/layout/global-search/PinnedSection.tsx` — badge dinâmico.
- `src/components/layout/global-search/ResultsSection.tsx` — banner dinâmico.
- `src/components/layout/global-search/RecentsSection.tsx` — propagar limit.
- `src/pages/PinnedSearches.tsx` — adicionar `<PinnedLimitCard />` no topo.

### Critérios de sucesso

- Usuário pode ajustar limite entre 5 e 50 na página de favoritos; mudança persiste cross-reload e cross-device.
- Cmd+K reflete o novo limite em badges, banners, toasts e atalho `Cmd+Shift+P` sem reload.
- Reduzir limite com fixados acima do novo cap não causa perda de dados.
- Default 10 mantido para usuários sem preferência salva (zero migração de dados necessária).
- Cache local elimina flicker no primeiro paint.
- Anúncios SR PT-BR ao salvar nova preferência.
- Sem regressão na suíte existente; novos testes passam.

### Detalhes técnicos

- **Range 5–50**: 5 é o mínimo útil (abaixo, recência domina); 50 é o máximo antes de UX degradar (badge de 2 dígitos ainda cabe, scroll na seção fixados continua razoável).
- **Cache local**: `localStorage` com TTL implícito (sobrescrito a cada query); chave por usuário evita vazamento entre contas no mesmo navegador.
- **Por que tabela dedicada e não JSON em `profiles`**: separação de domínio (preferências de UI ≠ identidade do usuário); facilita expansão futura (tema padrão, atalhos custom, etc.) sem migrar `profiles`.
- **CHECK constraint vs trigger**: `BETWEEN 5 AND 50` é imutável → CHECK é seguro aqui (não é validação temporal). Segue regra do projeto.
- **`MAX_PINNED_ITEMS` legado**: mantém export como alias de `DEFAULT_PINNED_LIMIT = 10` para não quebrar testes/imports existentes; novos consumidores usam o hook.

### Fora de escopo

- Limites por perfil (admin, gestor, colaborador) — pedido foi "por usuário"; perfis exigem políticas adicionais e UI de admin.
- Sincronização realtime cross-tab da preferência (recarregar resolve; raro o usuário mudar limite com 2 abas abertas).
- Migração automática de fixados quando reduz limite (UX confusa; preservar dados é mais seguro).
- UI de admin para forçar limite global (over-engineering).

