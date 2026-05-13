# SLO (Service Level Objectives)

Este documento define os objetivos de nível de serviço para o RH360.

## 1. Disponibilidade (Availability)
- **SLI:** Porcentagem de requisições HTTP bem-sucedidas (status 2xx/3xx) ao longo de um mês.
- **SLO:** > 99.5% de disponibilidade mensal.

## 2. Latência (Latency)
- **SLI:** Tempo total de resposta (RTT) para requisições de leitura (GET) e escrita (POST/PUT).
- **SLO (p95):** < 800ms para requisições críticas de dados.
- **SLO (p50):** < 300ms para navegação estática.

## 3. Integridade de Dados
- **SLI:** Número de conflitos de escrita (lost updates) detectados.
- **SLO:** 0 instâncias por mês (garantido via Optimistic Locking implementado em 2026-05-13).

## 4. Cobertura de Testes
- **SLI:** Cobertura de linhas medida pelo Vitest.
- **SLO:** > 70% de cobertura global.
