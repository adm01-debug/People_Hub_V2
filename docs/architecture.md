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
