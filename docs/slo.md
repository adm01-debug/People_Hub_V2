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
*   **Meta (SLO):** **> 70%** de cobertura de linhas em `src/` — meta desejada (aspiracional), **sem bloqueio de CI** (decisão D12: intenção, não regra).
*   **Janela de Medição:** Por build (CI).
*   **Estado em 01/01/2027 (medido, `npm run test:coverage` na `main` commit `1d186d20`, 523 arquivos):** **45,8%** de cobertura de linhas (43,2% statements, 33,46% branches, 36,6% functions), 0 arquivos de teste contabilizados (E121). **Abaixo da meta desejada de 70%; sem gate no CI.**

## 4. Segurança (Security)

*   **Indicador (SLI):** Vulnerabilidades críticas/altas em dependências de produção.
*   **Meta (SLO):** **0** vulnerabilidades críticas/altas no ambiente de produção.
*   **Janela de Medição:** Semanal (Audit).
*   **Estado em 01/01/2027 (medido, `npm audit --omit=dev`):** **20** vulnerabilidades —
    2 críticas, 12 altas, 6 moderadas. **Meta VIOLADA.** Não existe gate automático de
    audit em nenhum workflow; a correção exige bump de major de `react-router`, `vitest`,
    `jsdom`, `zod` e `dompurify` e está registrada como dívida em
    `docs/estado/12-lacunas-e-contradicoes.md`.

---
*Última atualização: 01/01/2027*
