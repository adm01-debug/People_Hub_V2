# SLO (Service Level Objectives) — RH360

Este documento define os objetivos de nível de serviço para a plataforma RH360, estabelecendo metas claras de qualidade e confiabilidade.

## 1. Disponibilidade (Availability)

*   **Indicador (SLI):** Percentual de requisições bem-sucedidas (HTTP 2xx/3xx) vs total de requisições.
*   **Meta (SLO):** **> 99.5%** ao mês.
*   **Janela de Medição:** Mensal.

## 2. Latência (Latency)

*   **Indicador (SLI):** Tempo de resposta das Edge Functions e RPCs (lado do servidor).
*   **Meta (SLO):**
    *   **p95 < 800ms** para operações síncronas.
    *   **p99 < 2s** para operações complexas (ex: processamento de sentimentos).
*   **Janela de Medição:** Diária.

## 3. Qualidade (Quality)

*   **Indicador (SLI):** Cobertura de testes unitários e de integração.
*   **Meta (SLO):** **> 70%** de cobertura de linhas em `src/`.
*   **Janela de Medição:** Por build (CI).

## 4. Segurança (Security)

*   **Indicador (SLI):** Vulnerabilidades críticas/altas em dependências.
*   **Meta (SLO):** **0** vulnerabilidades no ambiente de produção.
*   **Janela de Medição:** Semanal (Audit).

---
*Última atualização: 13/05/2026*
