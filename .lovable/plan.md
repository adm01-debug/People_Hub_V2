

## Validação manual de dedupe em feedbacks reais

### Objetivo

Confirmar no banco que o dedupe (cooldown 5s client-side + 60s server-side em `notify_user`) se comporta corretamente em fluxo real de feedbacks:

1. 2 feedbacks com mensagens **diferentes** ao mesmo destinatário em rajada → **2 notificações**.
2. 2 feedbacks com mensagens **idênticas** ao mesmo destinatário em rajada → **1 notificação**.

### Pré-requisito de código

Hoje, ao criar um feedback (`useFeedbacks.createFeedback`), **não há chamada a `createNotification`** — o destinatário nunca é notificado. Então o teste "envie 2 feedbacks e confirme notificações" não pode ser executado sem antes ligar o destinatário ao pipeline de notificação.

### Mudança (1 arquivo)

**`src/hooks/useFeedbacks.ts`** — após o INSERT bem-sucedido em `feedbacks`, disparar:

```ts
import { createNotification } from "@/hooks/useNotifications";

// dentro de createFeedback, logo após o insert ok e quando to_id !== from_id:
await createNotification({
  userId: insertedFeedback.to_id,
  type: "feedback",
  title: "Você recebeu um novo feedback",
  message: feedbackMessagePreview, // primeiros ~120 chars do feedback
  link: `/feedback?highlight=${insertedFeedback.id}`,
  silent: true, // não mostrar toast de cooldown ao remetente
});
```

- Usar `silent: true`: o remetente não deve ver o toast "Notificação já enviada recentemente" — esse toast faz sentido em ações UI explícitas (reagir), não em criação de feedback.
- `message` deduplicado por conteúdo: garante que feedbacks com texto diferente passem e idênticos sejam bloqueados, exatamente o comportamento que vamos testar.
- Pular se `to_id === from_id` (auto-feedback não notifica).

### Roteiro de validação

Após o ajuste estar em produção (preview), executar via UI logado como usuário A com destinatário usuário B:

**Cenário 1 — mensagens diferentes (esperado: 2 notificações)**
1. Abrir `/feedback`, formulário "Enviar Feedback".
2. Selecionar B, tipo "praise", mensagem `"Ótima entrega no projeto X"`. Enviar.
3. Sem recarregar, mudar mensagem para `"Excelente colaboração na reunião"`. Enviar.
4. Verificar via SQL (read-only): 
   ```sql
   SELECT id, title, message, created_at 
   FROM notifications 
   WHERE user_id = '<B_id>' AND type = 'feedback' 
   ORDER BY created_at DESC LIMIT 5;
   ```
   Esperado: **2 linhas** distintas nos últimos 30 segundos.

**Cenário 2 — mensagens idênticas (esperado: 1 notificação)**
1. Aguardar >60s para limpar a janela do dedupe server-side.
2. Enviar 2 feedbacks consecutivos para B com mensagem **exatamente igual** (`"Bom trabalho na demo"`).
3. Verificar com a mesma query: **apenas 1 linha** nova; a 2ª chamada foi bloqueada (5s client-side se <5s; 60s server-side se entre 5s e 60s).

### Observações

- O cooldown client-side (5s) intercepta no browser do remetente; se ele esperar >5s mas <60s, a 2ª chamada vai ao servidor mas é bloqueada pelo dedupe interno do `notify_user`. Em ambos casos o resultado final é "1 notificação", o que é o que o teste verifica.
- O dedupe usa `(user_id, type, title, message)`: como `title` é fixo (`"Você recebeu um novo feedback"`) e `message` carrega o texto do feedback, mensagens diferentes geram chaves diferentes — passa; idênticas geram mesma chave — bloqueia.
- Toast "Notificação já enviada recentemente" **não aparecerá** porque usamos `silent: true`. Isso é intencional: a confirmação do dedupe é via consulta ao banco, não via UI do remetente.

### Não escopo

- Não notificar reações (curtir/descurtir) neste passo — escopo do plano anterior, ainda pendente.
- Não criar teste vitest novo para esse fluxo — o cooldown já tem cobertura unitária; este é um teste de integração manual.
- Não alterar `notify_user` nem `createNotification`.

### Validação técnica

- `npm run build` sem erros TS.
- Console limpo no `/feedback` ao enviar.
- Linha extra em `useFeedbacks.ts` cercada por try/catch ou ignorando erro silenciosamente para não quebrar o fluxo de criação se a notificação falhar.

