# Verificação E081 — qualificar pgcrypto nas funções de token de API (DB-010)

Data: 2026-12-31 (UTC) · Main verificada: `95a938e2` (merge da E080, PR #162).
Banco: PostgreSQL descartável `pg-descartavel`, imagem `supabase/postgres:15.8.1.085` (PostgreSQL 15.8).
Nada foi escrito em produção. Aplicação em produção é a E091 (pendente).

## Resumo

- **Resultado: correção validada em descartável.** A E080 registrou falha (`function digest(text, unknown) does
  not exist` e `function gen_random_bytes(integer) does not exist`, porque a `pgcrypto` fica em `extensions` e as
  funções rodam com `search_path = public`). Esta etapa cria a migration
  `supabase/migrations/20270108120000_api_tokens_pgcrypto_schema.sql`, que recria `public.create_api_token` e
  `public.verify_api_token` com o mesmo corpo, qualificando `extensions.gen_random_bytes` e `extensions.digest`.
- **Escopo preservado:** mesmas assinaturas, `SECURITY DEFINER`, `SET search_path = public`; nenhum GRANT repetido;
  extensão e tabela `api_tokens` intocadas. `CREATE OR REPLACE` preservou as permissões vigentes.
- **Efeito no negócio:** o administrador volta a criar token de API e a API pública volta a aceitar token válido.
- **Regra 8:** migration R3, `aprovacao_humana=sim` → PR fica **aberta aguardando aprovação do dono**. Merge e
  aplicação em produção (E091) não foram feitos.

## Etapa × estado

| Item | Resultado | Evidência |
|---|---|---|
| Schema da pgcrypto (E080) | `extensions` | `select n.nspname from pg_extension e join pg_namespace n on n.oid = e.extnamespace where e.extname = 'pgcrypto'` |
| Antes: `verify_api_token('teste')` | erro `function digest(text, unknown) does not exist` | chamada direta no descartável |
| Antes: `create_api_token(...)` como `authenticated` | erro `function gen_random_bytes(integer) does not exist` | `set role authenticated` |
| Aplicar a migration 2 vezes | OK nas duas | `psql -v ON_ERROR_STOP=1 -f` (1ª e 2ª execuções) |
| Depois: `verify_api_token('teste')` | `0` sem erro | chamada direta |
| Depois: `create_api_token('teste', ['read'], null)` como `authenticated` | JSON com `token`, `prefix`, `id` e `warning` | sessão de administrador simulada (`has_role` stub + `auth.uid()` com `request.jwt.claim.sub`) |
| Depois: `verify_api_token(<token criado>)` como `service_role` | 1 linha; token inválido → 0 linhas | bloco `DO` |
| `has_function_privilege('authenticated', 'public.verify_api_token(text)', 'execute')` | `false` (não mudou) | consulta de privilégios |
| Permissões após recriar | `create_api_token`: `authenticated`, `anon`, `service_role`; `verify_api_token`: só `service_role` | `pg_proc.proacl` (igual ao estado anterior) |
| `pg_get_functiondef(...) ilike '%.digest(%'` / `'%.gen_random_bytes(%'` | `true` / `true` (checagem da E091) | duas funções |
| Produção | NÃO VERIFICADO | E002 pendente (D01); aplicação é a E091 |

### Saídas registradas (descartável)

```
-- ANTES (estado original, sem a migration nova)
verify_api_token('teste'):
ERROR:  function digest(text, unknown) does not exist
LINE 1: encode(digest(_token, 'sha256'), 'hex')
create_api_token como authenticated:
ERROR:  function gen_random_bytes(integer) does not exist
LINE 1: _raw := 'rh360_' || encode(gen_random_bytes(32), 'hex')

-- APLICAR A NOVA MIGRATION (1ª e 2ª vez)
OK-1
OK-2

-- DEPOIS
verify_api_token('teste'):
0

create como authenticated (admin simulado):
{"id": "d3b105b6-...", "token": "rh360_<omitido>", "prefix": "rh360_3b671395",
 "warning": "Guarde este token — não será exibido novamente."}

verify token valido  -> 1 linhas; prefix=rh360_27bbed6c
verify token invalido -> 0 linhas
verify com authenticated -> ERROR: permission denied for function verify_api_token

-- privilegios depois (authenticated.verify | service_role.verify | authenticated.create | anon.create | anon.verify)
f|t|t|t|f

-- proacl
 create_api_token | prosecdef=t | proconfig={search_path=public} | {postgres=X, anon=X, authenticated=X, service_role=X}
 verify_api_token  | prosecdef=t | proconfig={search_path=public} | {postgres=X, service_role=X}

-- pg_get_functiondef ilike
 verify.digest = t | create.gen_random_bytes = t | create.digest = t
```

## Checklist da etapa

- [x] Descartável, aplicar 2 vezes → `select count(*) from public.verify_api_token('teste')` = 0 sem erro
- [x] Descartável, sessão de administrador simulada: `select public.create_api_token('teste')` → JSON com `token` e `prefix`
- [x] `select has_function_privilege('authenticated', 'public.verify_api_token(text)', 'execute')` no descartável → false (permissão não mudou)
- [x] Migration nova validada em Postgres descartável (saída anexada acima)
- [ ] Aprovação humana registrada (quem/quando) antes de mergear → **pendente: PR aberta aguardando o dono (regra 8)**
- [ ] CI da PR verde e PR mergeada na main (nº registrado) → **NÃO mergeada (regra 8)**: PR #163 aberta aguardando o dono
- [ ] Aplicação em produção feita em E091 → **NÃO VERIFICADO / pendente** (E091 depende de E082, E084 e aprovação humana)
- [x] Inventário atualizado: DB-010 → em andamento (correção em PR)

## Observações

- Réplica mínima do descartável: `pgcrypto` já existia no schema `extensions`; `auth` criado só para o stub de
  `auth.uid()`; `has_role` e `set_updated_at` reduzidos a stubs; a migration `20260717115813` (inteira) foi
  aplicada sem edição. Os grants de `20260723162807` (e a parte de tokens de `20260723153615`) foram aplicados
  diretamente, pois `20260723153615` cita outras funções que não fazem parte desta réplica.
- Rollback: recriar as duas funções com o corpo de `20260717115813_cb6b8070-56fb-4438-815c-8eb4978a660c.sql:26-53`.
- Token em texto claro omitido de propósito; o prefixo exibido é o retorno da própria função.
