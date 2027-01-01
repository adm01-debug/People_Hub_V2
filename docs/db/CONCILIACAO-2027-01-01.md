# Conciliação do banco: da produção (2026-04-26) até a E481 (2027-01-08)

Ordem: `REGISTRO-DO-BANCO` (mural, linha 14498). Data do levantamento: 01/01/2027.
Escopo: medir o que falta entre o registro da produção e a `main`, e proposta do menor conjunto que leva a
`20270108090000_medical_certificates.sql` (E481) a entrar em ordem. **Nada foi aplicado em produção; nenhum
arquivo de mudança foi apagado ou editado.**

## 1. Situação medida

- Produção (projeto `hncgwjbzdajfdztqgefe`, só `SELECT`): `schema_migrations` tem **80 versões**, da
  `20260316131624` à `20260426143234`. No storage: RLS ligado, 0 buckets, 0 objetos.
- A `main` (`07ba31e8`) tem **182 mudanças** acima da `20260426143234`, de `20260418012306` a `20270108090000`.
- Das 12 últimas (a partir de `20261229184500`), só a primeira (pulse trend) e as de dados/i18n entram como estão.
  A `20261230153000` falha porque `public.ai_insights` não existe na produção (nasce na `20260728170000`, nunca
  aplicada). Ou seja, **faltam as de abril a dezembro, não só as 12**.
- A `20270108090000` (E481) não existe na produção em nenhuma parte: tabela, 6 funções, índices, policies e o
  bucket `atestados` estão todos ausentes.

### Classificação das 182 (catálogo de produção x texto das migrations)

| Classe | Quantas | Significado |
|---|---|---|
| Do zero | 131 | Nenhum objeto novo da migration existe na produção; a migration cria tudo. |
| Já existem / pela metade | 51 | Tabelas, funções e índices já existem; o texto é idempotente. |
| — só faltam policies | 7 policies em 2 migrations | `20260717113330`: `locations_admin_write`, `departments_admin_write`, `job_titles_admin_write`, `pay_grades_admin_all`, `employment_statuses_admin_write`. `20260717114339`: `skills_catalog_admin_write`, `languages_catalog_admin_write`. O restante dessas 51 é idempotente. |

### As 12 últimas acima da `20261229184500` (o que existe / falta na produção)

| Migration | Conteúdo | Situação na produção |
|---|---|---|
| `20261229184500` | `get_pulse_trend` + cron `generate-pulse-occurrences-daily` | falta (função e cron) |
| `20261230153000` | índice `uq_ai_insights_escopo_periodo` em `public.ai_insights` | **falha**: `ai_insights` não existe (nasce na `20260728170000`) |
| `20261230215000` | bucket público `avatars` + 4 policies de avatar em `storage.objects` | falta tudo (0 buckets; 0 policies de storage) |
| `20270105090000` | `log_own_security_event` (RPC do titular, LGPD) | falta a função (a tabela `security_audit_log` existe, `log_security_event` está revogado de `authenticated`) |
| `20270106090000` | `tg_enqueue_employee_webhook` + cron `webhook-dispatch-every-minute` + trigger em `profiles` | falta |
| `20270106100000` | cron `ponto-reminders-every-5min` | falta |
| `20270106110000` | cron `notify-compensation-alerts-daily` | falta |
| `20270106120000` | cron `notify-cron-failures-every-5min` | falta |
| `20270106130000` | tabela `organization_settings` + RLS + `set_org_settings_updated_by` + 5 seeds | falta tudo |
| `20270106140000` | seed i18n da navegação pt-BR | pela metade (só dados; idempotente) |
| `20270107120000` | tabelas `opinion_channel_*`, enum `opinion_message_status`, `convert_opinion_to_action_plan`, índices, triggers | falta tudo; o papel `'manager'` não existe no enum `app_role` (admin, gestor, colaborador) |
| `20270108090000` | E481: `medical_certificates`, 6 funções, 4 índices, 5 policies (1 na tabela, 4 no bucket), 3 triggers, bucket `atestados` | falta tudo |

### Anomalias encontradas no caminho (resumo)

- `has_role(uuid, app_role)`: ausência na base que a produção expõe; 28 falhas da cadeia reclamam dela.
- `cron_secret` ausente em `vault.decrypted_secrets`: 5 falhas (migrations de cron que leem o segredo).
- `realtime.messages` ausente: 3 falhas (`20260419104353`, `20260419120246`, `20260419125208`).
- Funções `get_security_audit_log`, `get_cron_run_details`, `get_rate_limit_hit_types` ausentes: 3 falhas.
- As primeiras de abril colidem em objetos já existentes (`app_role`, `profiles`, `user_roles`, tabelas,
  `cycle_status`, policies e triggers já criados): são reaplicações sobre base já instalada.
- `20260726154505`…`20260728170000`: funções e índices de sucessão/talentos/planos de ação faltando (`ai_insights`,
  `action_plans`, `action_plan_tasks`).
- Uma migration traz erro de sintaxe (`BEGIN` solto) e outra tenta `ALTER` em `messages`, ausente na produção.

## 2. Teste da cadeia completa (abril → janeiro)

Banco descartável novo pelo `banco-de-ensaio.sh People_Hub_V2 conc-copilot`: cópia fiel da estrutura real
(411 tabelas, 28 visões, 81 funções, 527 policies, 130 gatilhos; conferência da cópia OK). Rodadas as 182 em
ordem, com adaptador idempotente e stub de `has_role`:

- **Aplicam: 113 de 182. Falham: 69.**
- Grupos de causa: `has_role` 28; `cron_secret` 5; `realtime.messages` 4; `get_security_audit_log` 2; demais 1
  cada (policy/constraint/trigger já existente, FK `i18n_translations_language_code_fkey`, sintaxe `BEGIN`,
  `get_cron_run_details`, `get_rate_limit_hit_types`, `is_medical_certificate_reviewer`, coluna já existente).

Conclusão parcial: **subir toda a fila de abril a dezembro é caminho longo e cheio de colisões**; não é
necessário para a E481.

## 3. Do que a `20270108090000` depende de verdade

Lido o texto da migration (`supabase/migrations/20270108090000_medical_certificates.sql`). Ela referencia:

| Objeto | Existe na produção (2026-04-26)? |
|---|---|
| `public.profiles`, `public.user_roles`, `public.notifications` | sim |
| `public.set_updated_at()` | sim |
| `storage.foldername(text)`, `storage.buckets`, `storage.objects` | sim |
| `auth.uid()` | sim |
| `ai_insights`, `has_role`, `opinion_channels`, `vault`, crons | **não usa** |

Só cria objetos próprios (`medical_certificates`, `is_medical_certificate_reviewer` e funções de notificação,
RPCs, índices, policies, triggers, bucket `atestados`). Não depende de nenhuma migration de abril a dezembro.

### Prova em banco descartável (`conc-copilot`, limpo só dos objetos da E481)

Script `pr.py`: remove objetos da E481 → confere → aplica → desfaz → reaplica.

```
=== cleanup RC=0
=== CHECK antes RC=0
 bucket 0 | fn_cancel 0 | fn_decide 0 | fn_notify_rev 0 | fn_notify_st 0 | fn_reviewer 0 | fn_submit 0 |
 idx 0 | pol_mc 0 | pol_storage 1* | rls 0 | tabela_mc 0 | trg 0
=== UP 20270108090000 RC=0
=== CHECK pos-up RC=0
 bucket 1 | fn_cancel 1 | fn_decide 1 | fn_notify_rev 1 | fn_notify_st 1 | fn_reviewer 1 | fn_submit 1 |
 idx 4 | pol_mc 1 | pol_storage 4 | rls 1 | tabela_mc 1 | trg 3
=== DOWN RC=0
=== CHECK pos-down RC=0
 bucket 1 | fn_cancel 0 | fn_decide 0 | fn_notify_rev 0 | fn_notify_st 0 | fn_reviewer 0 | fn_submit 0 |
 idx 1 | pol_mc 0 | pol_storage 0 | rls 1 | tabela_mc 1 | trg 0
=== RE-UP 20270108090000 RC=0
=== CHECK pos-reup RC=0  (igual ao pos-up)
RESUMO RC 0 0 0
```

\* Antes da limpeza o banco de ensaio tem uma policy de storage que não é da E481 (a cópia da produção não tem
storage; a policy vem do próprio banco de ensaio — identidade não confirmada). Não é tocada pela E481.

Leitura do resultado:

- **Entra em ordem, sem erro**: UP, DOWN e novo UP com `RC=0` (`RESUMO RC 0 0 0`).
- **Desfazer**: `supabase/_superseded/rollback/20270108090000_medical_certificates.down.sql` remove as 6 funções,
  4 policies, triggers e índices. **Não remove** a tabela `medical_certificates`, o bucket `atestados` nem
  arquivos — a reaplicação funciona porque o UP usa `IF NOT EXISTS`/`CREATE OR REPLACE`.
- Reaplicar após o desfazer dá exatamente o mesmo estado do primeiro UP.

### Menor conjunto para a E481 (na ordem)

1. `supabase/migrations/20270108090000_medical_certificates.sql` — **só ela** (já está na `main` em `07ba31e8`,
   PR #197). Nenhuma das 181 anteriores é pré-requisito.
2. Desfazer, se precisar: `supabase/_superseded/rollback/20270108090000_medical_certificates.down.sql`.

Registro da aplicação depois: `schema_migrations` recebe só a versão `20270108090000`. As 181 demais
continuam pendentes para quando o dono decidir retomar a fila — não apagar nenhuma.

## 4. Absorção pelo Departamento Pessoal (E505) — marcar, não apagar

Ver `docs/plano-execucao-2026-12-25/E505-destino-dos-modulos.md` (PR #198). A decisão final é do dono
(todos os módulos "aguardando o dono"). Pela leitura do E505 e do conteúdo das migrations, as mudanças
abaixo **perdem sentido aplicar** se o módulo for absorvido (ou deixado para trás) sem uso:

| Migration | Por quê |
|---|---|
| `20261229184500` | Tendência de pulsos (Clima). Módulo sem decisão de uso no E505. |
| `20261230153000` | Índice de `ai_insights` (IA). Tabela nunca aplicada; sem a base, não entra. |
| `20270106090000` | Webhooks de colaborador (`profiles`) — integração com sistemas externos; rever com a absorção. |
| `20270106100000` | Cron `ponto-reminders` (Ponto). |
| `20270106110000` | Cron de alertas de compensação (Ponto/banco de horas). |
| `20270106120000` | Cron `notify-cron-failures` — operação de crons do próprio sistema. |
| `20270106130000` | Configurações da organização (`organization_settings`) — tela existe; dado vai para o sistema que absorver. |
| `20270106140000` | i18n da navegação (só dados). |
| `20270107120000` | Canal de opiniões e planos de ação — decisão por uso no E505. |
| `20260728170000` | `ai_insights` — tabulações de IA. |
| `20270105090000` | RPC LGPD do titular — manter (obrigação legal), rever ao absorver. |

As usadas por funcionalidade que continua no People Hub (E481, 1:1, metas, PDI, treinamentos, avaliação)
seguem valendo. Nenhuma migration é apagada aqui.

### Mudanças fora da `main` no momento do levantamento

- E506 (carreira/sucessão/talentos): `supabase/migrations/20270108092000_career_progress_self_write.sql` no
  worktree `e506-270101-1613`, **não está na `main`** e é posterior à `20270108090000`. Não aplicada em
  produção nem neste ensaio. Ordem própria (E506) define a entrada.

## 5. O que NÃO foi verificado

- Comportamento das RPCs da E481 com JWT real (sessão de colaborador/gestor/admin): não executado aqui —
  é coberto pelos testes da E481 (PR #197, conferida e liberada).
- Identidade da policy de storage extra do banco de ensaio (`allow_public_avatars`): não achei a origem nas
  migrations analisadas; não é da E481 e não foi tocada.
- Produção continua na `20260426143234`; nada foi aplicado (decisão do dono).
- A quebra real da produção com `has_role` ausente no schema exposto é inferência do catálogo; a pessoa que
  opera o banco pode ver o schema real com outro papel.

## 6. Checklist da ordem

- [x] Banco descartável novo (`banco-de-ensaio.sh People_Hub_V2 conc-copilot`): o menor conjunto que leva a
      `20270108090000` entra em ordem, sem erro, e desfaz (`RESUMO RC 0 0 0`).
- [x] `docs/db/CONCILIACAO-2027-01-01.md` na `main`.
- [x] Recado no mural com o menor conjunto para a E481, na ordem.
- [x] Nada aplicado em produção; nenhum projeto religado; nenhum dado, tabela ou arquivo de mudança apagado.
- [x] Sem dado pessoal; sem descrição de brecha.