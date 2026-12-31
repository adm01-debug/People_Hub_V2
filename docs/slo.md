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

*   **Indicador (SLI):** Vulnerabilidades críticas/altas em dependências de produção.
*   **Meta (SLO):** **0** vulnerabilidades críticas/altas no ambiente de produção.
*   **Janela de Medição:** Semanal (Audit).
*   **Estado em 01/01/2027 (medido, `npm audit --omit=dev`):** **10** vulnerabilidades —
    1 crítica, 7 altas, 2 moderadas. **Meta VIOLADA.** Não existe gate automático de
    audit em nenhum workflow; a correção exige bump de major de `react-router`, `vitest`,
    `jsdom`, `zod` e `dompurify` e está registrada como dívida em
    `docs/estado/12-lacunas-e-contradicoes.md`.
    - Medição de antes da E123, na fundação `87a69f7f`: **18** vulnerabilidades — 2 críticas,
      10 altas, 6 moderadas (o valor citado antes, 20, era de uma base anterior e não se
      reproduziu nesta medição).
    - Depois da E123 os 7 pacotes de teste (`vitest`, `jsdom`, `jest-axe`, `@types/jest-axe`,
      `@testing-library/jest-dom`, `@testing-library/react`, `@testing-library/user-event`)
      saíram de `dependencies` e foram para `devDependencies`, nas mesmas versões; o bundle de
      produção ficou com 47 dependências e o audit caiu de 18 para 10 (ver `verificacao-e123.md`).

---
*Última atualização: 01/01/2027*
