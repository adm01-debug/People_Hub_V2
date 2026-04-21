

## Link "investigar surto" no alerta de rate limit

Adicionar ao alerta enviado aos admins um link contextual que abre a aba **Auditoria → Rate Limit Hits** já filtrada para mostrar exatamente os hits que compuseram o surto da última hora — facilitando o pulo direto da notificação para a investigação.

### Como funciona

A função SQL que dispara o alerta (a mesma da iteração anterior, com severidade Info/Aviso/Crítico) passa a montar o campo `link` da notificação com query params que pré-aplicam os filtros existentes na aba:

```
/configuracoes?tab=audit&view=rate-limit-hits&period=1h&since=<ISO8601>
```

- `tab=audit&view=rate-limit-hits` — já é a deep-link suportada da aba.
- `period=1h` — nova opção do filtro de período (hoje há `all`, `today`, `7d`, `30d`).
- `since=<ISO8601>` — timestamp de quando o surto começou a ser contado (`now() - interval '1 hour'` no momento do disparo), preservado para que reabrir o link minutos depois ainda mostre a mesma janela.

A tabela já exibe as colunas pedidas (horário, ator com email, destinatário, tipo, título, hits) — não precisa de nova view.

### Arquitetura

```text
Alert SQL function (severidade)
   └─ link = /configuracoes?tab=audit&view=rate-limit-hits&period=1h&since=<ISO>

NotificationsBell / Notificacoes page
   └─ clique no link → React Router navega para /configuracoes?...

Configuracoes page (tab router existente)
   └─ ativa aba "audit" + view "rate-limit-hits"

RateLimitHitsTab
   ├─ lê searchParams na montagem
   ├─ se period=1h: aplica novo preset "1h"
   ├─ se since presente: usa como override do cálculo de "since"
   └─ banner discreto: "Mostrando hits desde HH:mm (do alerta)" + botão "limpar"
```

### Mudanças

**1. Migração — função de alerta**

Atualizar a função `alert_admins_on_rate_limit_hits()` (a mesma já planejada para severidade) para:

- Calcular `surge_since := now() - interval '1 hour'` no início.
- Construir `link_url := '/configuracoes?tab=audit&view=rate-limit-hits&period=1h&since=' || to_char(surge_since AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"')`.
- Passar `link_url` como argumento `_link` em `notify_user(...)` para cada admin.

Sem mudança de schema; apenas conteúdo do `link`.

**2. Frontend — `useRateLimitHits.ts`**

- Adicionar `"1h"` em `RateLimitHitsPeriod` (`"all" | "1h" | "today" | "7d" | "30d"`).
- Em `periodToSince`: caso `"1h"` → `new Date(Date.now() - 3_600_000).toISOString()`.
- Aceitar opção `sinceOverride?: string | null`. Quando presente e não vazio, prevalece sobre `periodToSince(period)` na chamada da RPC. Não muda assinatura da RPC — só substitui o valor passado em `_since`.

**3. Frontend — `RateLimitHitsTab.tsx`**

- Adicionar opção `{ value: "1h", label: "Última 1 hora" }` em `PERIOD_OPTIONS` (antes de "today").
- Ler `searchParams` na montagem com `useSearchParams`:
  - Se `period` ∈ {`1h`, `today`, `7d`, `30d`, `all`} → `setPeriod(...)`.
  - Se `since` presente e ISO válido → guardar em estado local `sinceOverride` e passar para o hook.
- Banner condicional acima da toolbar de filtros quando `sinceOverride` está ativo:
  - Texto: `"Mostrando hits desde {HH:mm} — vindo de alerta de rate limit."` (formatado com `date-fns` em `ptBR`).
  - Botão `"Limpar"` que limpa `sinceOverride`, remove `since` da URL (mantém `tab`/`view`/`period`).
- Ao mudar manualmente o `period` no select, descartar `sinceOverride` (filtros manuais sobrepõem o override do alerta).
- Anúncio para leitores de tela: `"Filtrado pelo alerta de rate limit"` quando `sinceOverride` é aplicado na primeira render.

**4. Sem mudanças em outros arquivos**

- `NotificationsBell` e a página `Notificacoes` já navegam para o `link` da notificação via React Router — comportamento atual é reaproveitado.
- `Configuracoes` já roteia `tab=audit` + `view=rate-limit-hits` — sem mudança.
- `useRateLimitHitTypes` e o card de resumo seguem iguais.

### Critérios de sucesso

- O alerta enviado aos admins (Info/Aviso/Crítico) inclui um link clicável.
- Clicar no link abre `Configurações → Auditoria → Rate Limit Hits` já com filtro de **1h** ativo.
- A tabela mostra apenas os hits da última hora a partir do `since` gravado no alerta — independentemente de quanto tempo passou entre o disparo e o clique.
- Banner indica claramente "vindo do alerta" e oferece botão para limpar.
- Mudar o filtro de período manualmente descarta o override e atualiza a URL.
- Recarregar a página com a URL completa preserva o estado filtrado.

### Detalhes técnicos

- `since` no link usa o `surge_since` calculado no momento do alerta — não `now()` no clique. Isso evita que cliques tardios mostrem janela diferente da que disparou o alerta.
- Validação do `since` no front: tentar `new Date(value)` e checar `!isNaN(date.getTime())`. Inválido → ignora, usa só `period`.
- O hook continua server-side via RPC `get_rate_limit_hits` (que aceita `_since`); nenhum esforço extra de filtro client-side.
- Acessibilidade: o banner é um `role="status"` discreto com `aria-live="polite"`, não rouba foco.
- Sem novas dependências, sem mudança de schema, sem nova RPC.

### Fora de escopo

- Página dedicada "Investigação de surto" com timeline própria — a aba existente já cobre a demanda com filtros.
- Filtrar também por `actor_id`/`type` dominante do surto — exigiria a função SQL escolher um critério (qual dominante?); por ora o admin filtra na UI se quiser.
- Compartilhamento do link fora da notificação (ex.: copiar para clipboard) — pode virar próxima iteração.
- Histórico de surtos passados (lista de "alertas anteriores") — tabela `notifications` já guarda isso; nova UI seria escopo separado.

