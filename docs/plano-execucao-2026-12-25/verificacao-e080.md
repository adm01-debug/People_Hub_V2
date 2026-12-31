# Verificação E080 — criar e validar token de API (DB-010)

Data: 2026-12-31 (UTC) · Main verificada: `fc28793a` (merge da E115, PR #161).
Banco: PostgreSQL descartável `pg-descartavel`, imagem `supabase/postgres:15.8.1.085` (PostgreSQL 15.8),
apagado ao final (`pg-descartavel apagar`). Nada foi escrito em produção.

## Resumo

- **Resultado: FALHA reproduzida.** As duas funções de token de API quebram no descartável.
  `public.verify_api_token('teste')` falha com `function digest(text, unknown) does not exist` e
  `public.create_api_token(...)` (como `authenticated`) falha com
  `function gen_random_bytes(integer) does not exist`.
  - Causa: `20260717115813_cb6b8070-56fb-4438-815c-8eb4978a660c.sql:26-53` chama `gen_random_bytes` e
    `digest` sem qualificar o schema, com `SET search_path = public`. A imagem do Supabase ergue a
    `pgcrypto` no schema **`extensions`**, que não está no `search_path` das funções.
  - Efeito no negócio: o administrador não cria token de API e a API pública responde 401 a todo token
    (`supabase/functions/public-api/index.ts:29-31`).
- **Fluxo decidido (spec, passo 4):** como as consultas falharam por função inexistente → **seguir para a
  E081** (migration que qualifica `extensions.gen_random_bytes` e `extensions.digest`, sem mover a
  extensão, sem mexer em grants nem na tabela `api_tokens`). A E081 é tipo `migration`, risco R3,
  `aprovacao_humana=sim` → regra 8: PR fica aberta aguardando o dono, e a aplicação em produção é a E091.
- **Passo 3 (produção): NÃO VERIFICADO.** A E002 (leitura de produção, D01) está pendente; não houve
  leitura do schema da `pgcrypto` nem da contagem de `api_tokens` no projeto de produção.

## Etapa × estado

| Item | Resultado | Evidência |
|---|---|---|
| Schema da pgcrypto (checklist 1) | `extensions` | `pg_extension` + `pg_namespace`: `pgcrypto -> extensions` |
| `verify_api_token('teste')` (checklist 2) | erro `function digest(text, unknown) does not exist` | chamada direta como `postgres` |
| `gen_random_bytes(4)` com `search_path = public` (checklist 3) | erro `function gen_random_bytes(integer) does not exist` | bloco `begin; set local search_path = public; ... rollback;` |
| `create_api_token('t', array['read'], null)` como `authenticated` | erro `function gen_random_bytes(integer) does not exist` | `set role authenticated` |
| Grants vigentes (`create_api_token` para `authenticated`/`anon`/`service_role`; `verify_api_token` só `service_role`) | conferidos no descartável | `pg_proc.proacl` após `20260723153615` e `20260723162807` |
| Produção (passo 3) | NÃO VERIFICADO | E002 pendente (D01) |

### Saídas registradas (descartável)

```
-- 1) schema da extensão
select n.nspname from pg_extension e join pg_namespace n on n.oid = e.extnamespace where e.extname = 'pgcrypto';
 extensions

-- extensões instaladas
pgcrypto -> extensions

-- 2) verificação de token como está no repositório
select count(*) from public.verify_api_token('teste');
ERROR:  function digest(text, unknown) does not exist

-- 3) geração de bytes sob o mesmo search_path das funções
begin; set local search_path = public; select length(gen_random_bytes(4)); rollback;
ERROR:  function gen_random_bytes(integer) does not exist

-- criação de token como usuário administrador simulado (authenticated + has_role stub)
set role authenticated; select public.create_api_token('t', array['read'], null);
ERROR:  function gen_random_bytes(integer) does not exist
```

## Checklist da etapa

- [x] `select n.nspname ... where e.extname = 'pgcrypto'` → `extensions` registrado
- [x] `select count(*) from public.verify_api_token('teste')` → erro de função `digest` inexistente registrado (falha)
- [x] `begin; set local search_path = public; select length(gen_random_bytes(4)); rollback;` → erro de função `gen_random_bytes` inexistente registrado (falha)
- [x] Resultado registrado no plano e fluxo decidido → **E081**
- [x] Inventário atualizado: DB-010 → em andamento (encaminhado à E081)
- [x] Banco descartável apagado (`pg-descartavel apagar`)

## Observações

- Réplica mínima do descartável: `pgcrypto` já existia no schema `extensions`; `auth` criado só para o
  stub de `auth.uid()`; `has_role` e `set_updated_at` reduzidos a stubs para a reprodução. A migration
  `20260717115813` (inteira) e os grants de `20260723153615`/`20260723162807` foram aplicados sem edição.
- `verify_api_token` é invocada pela edge function `public-api` com `service_role`; `create_api_token`
  é invocada pelo usuário `authenticated` com papel `admin` (`has_role(auth.uid(),'admin')`).
