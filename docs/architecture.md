# Arquitetura do Sistema RH360

## Visão Geral
O RH360 é uma plataforma de gestão de pessoas construída com React e Lovable Cloud (Supabase). A arquitetura segue princípios de separação de responsabilidades (SoC) e é orientada a domínios de negócio (features).

## Diagrama ER Simplificado (Mermaid)

```mermaid
erDiagram
    profiles ||--o{ user_roles : "possui"
    profiles ||--o{ feedbacks : "envia/recebe"
    profiles ||--o{ evaluations : "avalia/avaliado"
    profiles ||--o{ objectives : "é dono"
    objectives ||--|{ key_results : "contém"
    key_results ||--o{ key_result_updates : "histórico"
    profiles ||--o{ training_enrollments : "estuda"
    trainings ||--o{ training_enrollments : "matricula"
```

## Fluxos de Dados Críticos

### 1. Autenticação e Autorização
- **Auth**: Gerenciado pelo Supabase Auth.
- **Roles**: Tabelas `user_roles` definem `admin`, `gestor` e `colaborador`.
- **Segurança**: RLS habilitada em todas as tabelas. Funções `SECURITY DEFINER` são usadas para validações complexas que atravessam tabelas.

### 2. Ciclo de Vida de Objetivos (OKR)
- Usuários criam Objetivos.
- Cada Objetivo tem múltiplos Key Results (KRs).
- O progresso do Objetivo é a média aritmética do progresso dos KRs.
- **Integridade**: Implementado Optimistic Locking via coluna `version` para evitar conflitos em edições simultâneas.

### 3. Avaliações de Desempenho
- Ciclos de avaliação (`evaluation_cycles`) são criados por admins.
- Avaliações (`evaluations`) ligam avaliador e avaliado.
- Ratings são registrados por competência.

## Infraestrutura
- **Frontend**: React + Vite + Tailwind CSS.
- **Backend**: Supabase (Postgres + Auth + Storage).
- **Edge Functions**: Usadas para processamento assíncrono (análise de sentimento, lembretes de 1:1).

## Performance — Índices e validação (Etapa 60/61)

Índices compostos adicionados para acompanhar o crescimento dos dados sem regressão de latência:

| Tabela                 | Índice                                            | Consulta acelerada                             |
| ---------------------- | ------------------------------------------------- | ---------------------------------------------- |
| `feedbacks`            | `idx_feedbacks_to_created` / `_from_created`      | caixa de entrada / enviados por data           |
| `one_on_ones`          | `idx_oo_manager_scheduled` / `_report_scheduled`  | agenda 1:1 por gestor/liderado                 |
| `objectives`           | `idx_objectives_owner`, `_period_status`          | painel OKR por dono e ciclo                    |
| `evaluations`          | `idx_eval_evaluator_cycle`, `_evaluee_cycle`      | avaliações abertas no ciclo                    |
| `pdi_actions`          | `idx_pdi_actions_pending` (parcial)               | ações abertas ordenadas por prazo              |
| `pdi_actions`          | `idx_pdi_actions_completed_at` (parcial)          | histórico de conclusões                        |
| `survey_responses`     | `idx_survey_responses_survey_q` / `_created`      | agregação por pesquisa/pergunta                |
| `training_enrollments` | `idx_training_enrollments_user`                   | histórico de treinamentos do usuário           |
| `notifications`        | `idx_notifications_user_created` (etapa 54)       | sininho e histórico paginado                   |

### Evidência (`EXPLAIN ANALYZE`, ambiente atual)

- **`notifications`** (`WHERE user_id=? ORDER BY created_at DESC LIMIT 30`) → **Bitmap Index Scan on `idx_notifications_user_created`**, execution **0.053 ms**.
- **`feedbacks`** e **`one_on_ones`**: nas volumetrias atuais (poucas linhas por tabela) o planner escolhe `Seq Scan`, o que é ótimo. Os índices compostos passam a ser usados automaticamente quando o custo do plano indexado ficar menor que o do sequencial.

Estatísticas do planner são mantidas frescas pelo cron semanal `analyze-hot-tables-weekly` (etapa 55, função `public.analyze_hot_tables`), e um snapshot ao vivo das consultas mais custosas está disponível na aba **Auditoria → Jobs Agendados → Consultas mais lentas** (etapa 58, RPC `public.get_slow_queries`).
