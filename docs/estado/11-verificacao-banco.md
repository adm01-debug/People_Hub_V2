# 11 — Verificação adversarial das afirmações sobre o banco

> Objetivo desta passagem: **derrubar** as afirmações do [doc 07](07-banco-de-dados-declarado.md)
> e do `ESTADO_ATUAL.md` sobre o banco — não confirmá-las. Cada item foi remedido com método
> próprio, independente do usado na auditoria original.
>
> **Produção não foi tocada.** Os testes empíricos rodaram em cluster PostgreSQL 16 local e
> descartável (`initdb` em `/tmp`, destruído ao fim). Nenhuma conexão com banco remoto.

## Placar

| | |
|---|---:|
| Afirmações que **sobrevivem** | 7 |
| Afirmações **derrubadas** | 0 |
| Afirmações **corrigidas na formulação** | 1 (A6) |
| Erros de método encontrados **na verificação** (meus) | 3 |

Nenhuma afirmação central caiu. Mas três dos meus próprios extratores estavam errados e
precisaram ser refeitos antes de produzir número confiável — registrado abaixo, porque um
verificador que não audita a si mesmo não vale mais que o auditado.

---

## A1. "RLS declarada em 121 de 121 tabelas" — ✅ SOBREVIVE

**Método próprio.** Extraí `CREATE TABLE` e `ALTER TABLE ... ENABLE ROW LEVEL SECURITY`
separadamente, e tratei o caminho dinâmico à parte.

```
tabelas declaradas:                   121
ENABLE RLS literal:                   113
+ bloco DO $$ (20260717114339:160-180): 8
total com RLS:                        121
tabelas sem RLS por nenhum caminho:     0
```

O bloco dinâmico em `supabase/migrations/20260717114339_004c34fa-….sql:178` faz
`EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY;', t)` sobre um array de 8
tabelas. **Grep literal não vê essas 8** — quem auditar por grep ingênuo concluirá, errado, que
há 8 tabelas desprotegidas.

> **Erro meu, corrigido em voz alta:** minhas duas primeiras tentativas deram "85 sem RLS" e
> depois "113 sem RLS" — números impossíveis, já que somados ao total com RLS ultrapassavam 121.
> A causa foi um `sed` que deixava o sufixo ` enable` colado no nome da tabela, fazendo o `comm`
> comparar `absences enable` contra `absences`. Só o terceiro extrator produziu resultado
> coerente. Publicar o primeiro teria inventado um achado crítico inexistente.

## A2. "310 policies declaradas" — ✅ SOBREVIVE

```
CREATE POLICY literais:                   286
statements EXECUTE format(... CREATE POLICY):  3  (laços sobre o array de 8 tabelas)
```

3 laços × 8 tabelas ≈ 24 policies dinâmicas, que somadas às 286 literais reproduzem as 310
relatadas. Consistente.

## A3. "99 statements SECURITY DEFINER, nenhum sem SET search_path" — ✅ SOBREVIVE

Reimplementado em Python, delimitando o corpo de cada função até o `$$;` de fechamento em vez de
casar por linha:

```
SECURITY DEFINER encontrados: 99
sem SET search_path:           0
```

Zero. É disciplina acima da média — a ausência de `search_path` fixo em `SECURITY DEFINER` é o
vetor clássico de escalação de privilégio, e este repositório não tem nenhum caso.

## A4. "121 tabelas no contrato gerado × 121 nas migrations, drift zero" — ✅ SOBREVIVE, e foi ampliada

Refeito com método próprio e **estendido aos outros tipos de objeto**, que a auditoria original
não tinha cruzado:

| Objeto | No contrato `types.ts` | Nas migrations | Drift |
|---|---:|---:|---|
| Tabelas | 121 | 121 | **0** nos dois sentidos |
| Funções | 70 | 87 | **0** — a diferença são exatamente as **17 funções de trigger**, que por definição não entram no PostgREST |
| Views | 19 | 19 | **0** |
| Enums | 13 | 13 | **0** |

O esquema nasce do repositório. **Ressalva importante:** isso vale para o esquema, **não para o
Storage** — nenhum bucket é declarado em migration (ver risco nº 7 do `ESTADO_ATUAL.md`).

## A5. "O `REVOKE` de `EXECUTE` sobre `has_role` quebra consultas de usuário autenticado" — ✅ SOBREVIVE

A afirmação mais consequente da auditoria, atacada por cinco ângulos.

**1. Existe `GRANT` posterior que a auditoria não viu?** Não. Ordem cronológica completa dos
statements que afetam `has_role`:

```
20260514211523  REVOKE EXECUTE ... FROM public, anon
20260514211523  GRANT  EXECUTE ... TO authenticated
20260723153721  REVOKE EXECUTE ... FROM authenticated, PUBLIC   ← último
```

**2. Existe `GRANT` escondido em bloco dinâmico?** Não. Os únicos privilégios concedidos por
`EXECUTE format` estão em `20260717114339:176-177` e são de **tabela**
(`GRANT SELECT, INSERT, UPDATE, DELETE ON public.%I`), não de `EXECUTE` sobre função. Também não
há nenhum `GRANT ... ON ALL FUNCTIONS` em todo o repositório.

**3. `authenticated` herda de algum papel que ainda tenha o privilégio?** O único `GRANT` de
`EXECUTE` sobre `has_role` no repositório inteiro é para `authenticated`, e é anterior ao
`REVOKE`.

**4. Teste empírico com prova de causalidade** (cluster local descartável, produção intocada):

```sql
CREATE ROLE authenticated NOLOGIN;
CREATE TABLE t(id int); INSERT INTO t VALUES (1),(2);
CREATE FUNCTION has_role(_r text) RETURNS boolean
  LANGUAGE sql SECURITY DEFINER SET search_path=public AS $$ SELECT true $$;
ALTER TABLE t ENABLE ROW LEVEL SECURITY;
CREATE POLICY p ON t FOR SELECT TO authenticated USING (public.has_role('admin'));
GRANT SELECT ON t TO authenticated;
```

| Passo | Resultado real |
|---|---|
| 1) Estado inicial (`EXECUTE` via `PUBLIC`) | `2` linhas |
| 2) Após `REVOKE EXECUTE ... FROM authenticated, PUBLIC` | **`ERROR: permission denied for function has_role`** |
| 3) Após devolver `GRANT EXECUTE ... TO authenticated` | `2` linhas |

O passo 3 é o que fecha o argumento: não é correlação. O `REVOKE` é a **causa**, e reconceder o
privilégio é o conserto.

**5. As policies realmente chamam `has_role`?** Sim — a verificação adversarial de código morto
([doc 10](10-verificacao-codigo-morto.md)) contou **170 linhas de `CREATE POLICY`/`USING`**
referenciando `has_role`.

**Estado final medido**, respeitando ordem cronológica e destinatário de cada statement:
**49 funções terminam sem `EXECUTE` para `authenticated`/`PUBLIC`; 23 são chamadas diretamente
pelo frontend.**

**Continua `NAO_VERIFICADO` contra o banco vivo** — e é exatamente por isso que importa: ou o
banco divergiu do repositório, ou essas telas estão quebradas.

## A6. "5 crons declarados; 2 apontam para outro projeto" — ✅ SOBREVIVE, formulação corrigida

Confirmado: `20260422111634_14cf3e7e-….sql:26` e `:42` apontam para
`https://ylwiaaelvwkdaocpojke.supabase.co`, enquanto `supabase/config.toml` declara
`project_id = "smcbyapunlwwukpoixrj"`.

> **Correção de método:** uma busca ingênua por esse ref no repositório devolve **6** ocorrências,
> o que sugeriria um problema maior. Quatro delas são **os próprios documentos desta auditoria**.
> No código real são **2**. Um auditor que se cita a si mesmo como evidência infla o próprio
> achado — vale para qualquer varredura feita depois que os relatórios entram no repositório.

## A7. "Nenhuma tabela criada e depois removida" — ✅ SOBREVIVE

```
DROP TABLE:    0
DROP VIEW:     0
DROP FUNCTION: 5   (2 nomes distintos)
RENAME TO:     0
```

As duas funções derrubadas — `cleanup_notification_rate_limits` e `get_rate_limit_hits` — são
**recriadas em migrations posteriores**. Não há objeto fantasma no inventário.

---

## Correções que a auditoria precisa incorporar

Nenhuma correção de conteúdo: as sete afirmações sobrevivem. As correções são de **método**, e
valem para a próxima rodada:

1. **Nunca conte RLS por grep literal.** 8 das 121 tabelas só recebem RLS dentro de
   `EXECUTE format`. O mesmo vale para policies (3 laços) e para a publicação realtime (16 de 22
   tabelas publicadas dentro de um `DO $$`).
2. **Verifique a aritmética antes de publicar.** "121 com RLS e 113 sem" é impossível e denuncia
   o extrator quebrado. Um teste de soma teria pegado meus três erros na hora.
3. **Exclua os próprios relatórios das varreduras.** Depois que os documentos entram no
   repositório, o auditor passa a encontrar a si mesmo.
