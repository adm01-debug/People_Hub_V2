

## Validar resultados do snippet no banco

Não há contexto sobre qual snippet foi executado nem o que validar. Para rodar as queries de verificação corretas, preciso de uma destas informações:

### Opções

1. **Cole o SQL/snippet executado** — eu rodo `supabase--read_query` espelhando os mesmos `SELECT`s e comparo contagens, valores recentes e integridade referencial das linhas afetadas.
2. **Diga o domínio afetado** (ex.: `notifications`, `feedbacks`, `objectives`, `climate_surveys`) — eu inspeciono as últimas N linhas da(s) tabela(s) relevantes, contadores por tipo/status e logs em `security_audit_log` / `notification_rate_limit_hits` quando aplicável.
3. **Cite o objetivo da validação** (ex.: "ver se o backfill de notificações criou 1 linha por feedback recente", "confirmar que o rate limit não bloqueou nada nas últimas 24h") — eu desenho as queries específicas para esse critério.

### O que farei após receber a info

- Rodar `supabase--read_query` em modo somente-leitura nas tabelas indicadas.
- Cruzar com `supabase--analytics_query` (postgres_logs) se houver suspeita de erro recente.
- Reportar: contagens esperadas vs encontradas, linhas suspeitas (se houver) e veredito (passou / falhou / ambíguo).

### Não escopo

- Não alterar dados (sem `INSERT`/`UPDATE`/`DELETE`).
- Não criar migrations.
- Não tocar código de aplicação.

