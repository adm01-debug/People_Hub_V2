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
*   **Estado em 01/01/2027 (medido, `npm audit --omit=dev`):** **1** vulnerabilidade alta em
    dependência de produção — `zod` `^3.25.76` (alerta `GHSA-mrhx-c7xc-m3w5`, faixa afetada
    `<4.6.6`; a correção só existe em `4.6.7`, que é bump de major). **Meta VIOLADA por 1 alta.**
    Registrada aqui com pacote, severidade e motivo, conforme a E124; a migração para `zod` 4
    (ajustar `.errors` → `.issues`, `required_error`/`invalid_type_error` → `error` e revisar
    `.flatten()`) fica em etapa própria. Não rodar `npm audit fix --force`. Desde a E125 o
    workflow semanal `.github/workflows/audit.yml` (`Audit semanal de dependencias`) roda
    `npm audit --omit=dev --audit-level=high` e publica o total por severidade no resumo da
    execução, **em modo informativo** (não reprova; decisão D13 pendente). Os workflows de PR
    continuam sem gate de audit até a D13.
    - **Histórico:** antes da E123, na fundação `87a69f7f`: **18** vulnerabilidades — 2 críticas,
      10 altas, 6 moderadas; depois da E123 (7 pacotes de teste em `devDependencies`, 47
      dependências) caiu para **10** — 1 crítica, 7 altas, 2 moderadas (`verificacao-e123.md`).
    - **Depois da E124 (`overrides` em `package.json`; nenhum código de aplicação alterado):**
      produção **1** — 1 alta (`zod`), 0 críticas, 0 moderadas; audit completo (inclui dev)
      **16** — 1 crítica (`vite`, direto), 8 altas, 7 moderadas, contra 26 (2C/14A/10M) antes.
      Os críticos/altos de produção restantes são dev/build-time fora do bundle (grep em `dist`
      de `glob`, `minimatch`, `brace-expansion`, `sucrase` = 0). Os `overrides` subiram
      transitivos em major (`glob 10.4.5 → 15.0.14`, `path-scurry 1.11.1 → 4.1.8`, `minimatch
      3.1.2 → 11.0.33`, `brace-expansion 1.1.12 → 2.1.8`, `picomatch 2.3.1 → 4.0.7`); dentro do
      mesmo major subiram `cross-spawn` (7.0.6 → 7.1.2, que saiu de produção e ficou só em dev),
      `fflate` (0.8.2 → 0.8.4), `postcss-selector-parser` (6.1.2 → 6.1.6), `source-map-js`
      (1.2.1 → 1.3.0) e `ws` (8.20.0 → 8.23.4, usa runtime de Realtime). Ver `verificacao-e124.md`.

---
*Última atualização: 01/01/2027*
