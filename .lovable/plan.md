

## Validar rate limit (20/min) e dedupe combinados em rajada de 25 notificações

Verificação no preview, sem mudanças de código.

### Contexto

Três camadas atuando sobre `notify_user`:

1. **Cooldown client-side** (5s, chave `userId|type|title|message`) — bloqueia a 2ª chamada idêntica antes de sair do navegador.
2. **Dedupe server-side** (60s, mesma chave composta) — bloqueia inserts duplicados que cheguem no servidor.
3. **Rate limit server-side** (20/min/usuário) — incrementa `notification_rate_limits.count` e nega novas chamadas após o teto.

O problema: como o cooldown client-side bloqueia rajada idêntica antes da rede, um loop de 25 chamadas via `createNotification` resultaria em **1 RPC apenas** — sem exercitar o rate limit. Para validar rate limit precisamos **driblar o cooldown client-side** (chamar `supabase.rpc("notify_user", ...)` diretamente do console, sem passar por `createNotification`) **e** variar o `_message` para também driblar o dedupe server-side, isolando o rate limit como única defesa em ação.

### Estratégia

Executar 25 chamadas RPC diretas via console do navegador, com `_message` único por chamada (`"rate-limit-test #N"`), todas com mesmo `_user_id` (o próprio user logado). Resultado esperado:

- 20 chamadas retornam IDs (rate limit ainda tem espaço, dedupe não bate por mensagem diferente).
- 5 chamadas retornam `null` (rate limit estourou).
- `notification_rate_limits.count` = 20+ (dependendo de `count` prévio na janela).
- 20 linhas novas em `notifications`.

Depois, repetir uma 26ª chamada **idêntica à 1ª** (mesma `_message`) para confirmar que o dedupe server-side ainda bloqueia mesmo se houvesse espaço no rate limit — mas como o rate limit já estourou, o resultado será `null` por qualquer das duas razões. Esse passo é opcional.

> Observação sobre o pedido original: enviar 25 notificações **idênticas** + esperar dedupe = "apenas 1 notificação inserida" só ocorre se driblarmos **apenas** o cooldown client-side (chamar RPC direto) **mantendo `_message` constante**. Nesse caso o rate limit `count` chega no máximo a ~25 (cada chamada incrementa antes do dedupe checar duplicata) — mas só 1 INSERT acontece. Vou rodar **dois cenários** para cobrir ambos os ângulos da pergunta.

### Passos

1. `browser--navigate_to_sandbox` em `/feedback` (qualquer rota autenticada serve; `/feedback` garante sessão ativa e `supabase` carregado).
2. `supabase--read_query` (baseline):
   ```sql
   select count(*) as notif_total from public.notifications;
   select user_id, window_start, count
   from public.notification_rate_limits
   order by window_start desc limit 5;
   ```
3. **Cenário A — rajada idêntica (testa dedupe + rate limit `count`)**: via `browser--act` (modo natural language) executar no console DevTools — alternativa: como `browser--act` não acessa DevTools, injetar via `browser--act` "evaluate" também não existe. Solução real: usar `browser--act` para colar um snippet em qualquer `<input>` ou criar uma chamada via Network não funciona. **Plano viável**: `browser--act` natural language → "Open browser DevTools console" não funciona. Então usar caminho alternativo: `browser--observe` para localizar o campo de mensagem do FeedbackForm e enviar 25 feedbacks via UI → impraticável (cada submit reseta form em ~2s, total ~50s, ultrapassa janela de rate limit).

   **Melhor abordagem**: usar `browser--navigate_to_url` para `javascript:` URI **não permitido**. Então o caminho real é instrumentar via teste automatizado curto: criar **arquivo temporário** `src/test/manual/rate-limit-burst.ts` que importa `supabase`, faz loop de 25 RPCs, exporta resultados via `console.log`. Carregar a página, abrir devtools manualmente é exigir ação do usuário.

   **Caminho mais limpo e factível com as ferramentas disponíveis**: pular o browser e fazer 25 INSERTs via `supabase--insert` no backend? Não — `notifications` proíbe INSERT direto (`with check false`); só via RPC. E `supabase--read_query` é SELECT-only.

   **Plano definitivo**: pedir ao usuário para colar o snippet abaixo no console do preview (DevTools → Console). Não há ferramenta para automatizar essa rajada sem instrumentar código.

   ```js
   // Cole no console do preview, em qualquer rota autenticada:
   (async () => {
     const { supabase } = await import("/src/integrations/supabase/client.ts");
     const { data: { user } } = await supabase.auth.getUser();
     const results = [];
     for (let i = 0; i < 25; i++) {
       const { data, error } = await supabase.rpc("notify_user", {
         _user_id: user.id,
         _type: "system",
         _title: "Rate limit test",
         _message: `burst #${i}`, // mensagem única → dribla dedupe
         _link: null,
       });
       results.push({ i, data, error: error?.message ?? null });
     }
     console.table(results);
     window.__rateLimitResults = results;
   })();
   ```

4. `supabase--read_query` (após executar):
   ```sql
   select count(*) as inserted
   from public.notifications
   where type = 'system'
     and title = 'Rate limit test'
     and created_at > now() - interval '2 minutes';

   select user_id, window_start, count
   from public.notification_rate_limits
   where window_start > now() - interval '2 minutes'
   order by count desc;
   ```

5. **Cenário B (opcional, em segunda janela de 1min)** — rajada idêntica para isolar dedupe:
   ```js
   // Mesmo snippet, mas _message constante:
   _message: "duplicada-fixa"
   ```
   Esperado: 1 linha em `notifications`, `count` em `notification_rate_limits` sobe ~20 (rate limit conta tentativas antes do dedupe abortar — confirmar pelo SELECT).

### Critérios de sucesso

**Cenário A (mensagens variadas)**:
- `notifications` recebe **20 INSERTs** novos (rate limit estoura na 21ª).
- `notification_rate_limits.count` = **20** para a janela atual do user.
- Resultados 21-25 retornam `data: null` no `console.table`.

**Cenário B (mensagens idênticas)**:
- `notifications` recebe **1 INSERT** novo (dedupe server-side bloqueia 24).
- `notification_rate_limits.count` reflete o comportamento real do RPC (a contagem incrementa mesmo se dedupe abortar? — observar).

### Pré-requisitos

- Sessão logada no preview.
- Usuário precisa colar o snippet no console DevTools (browser tools não acessam DevTools diretamente).
- Acesso `supabase--read_query` (já habilitado).

### Sem alterações de código

Apenas verificação. Resultados serão reportados com:
- contagem real de INSERTs por cenário,
- valor final de `notification_rate_limits.count`,
- amostra dos retornos `data`/`error` da rajada.

Se o `count` não bater com as expectativas (ex.: incrementa mesmo quando dedupe aborta, ou só incrementa em INSERT bem-sucedido), abro plano dedicado para revisar a ordem das checagens dentro de `notify_user`.

