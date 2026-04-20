

## Teste manual com leitor de tela: feedback + notificação realtime

Validar que o `LiveAnnouncer` anuncia corretamente as duas situações principais:
1. Confirmação após envio de feedback ("Feedback enviado").
2. Chegada de nova notificação em tempo real ("Nova notificação: ...").

Este é um **roteiro de teste manual** — requer leitor de tela ativo no SO, o que não pode ser automatizado pelo agente.

### Pré-requisitos

- **macOS**: VoiceOver (Cmd+F5 para ativar/desativar).
- **Windows**: NVDA (gratuito, baixar em nvaccess.org). Ativar antes de abrir o navegador.
- **Linux**: Orca (`orca` no terminal).
- Sessão autenticada no preview com **dois usuários disponíveis** (você + um colega/conta secundária) ou dois navegadores/abas anônimas com contas distintas.

### Parte 1 — Anúncio "Feedback enviado"

1. Abrir o preview em `/feedback` com o leitor de tela já ativo.
2. No card "Enviar Feedback":
   - **Para quem?** → selecionar qualquer colega.
   - **Tipo** → "Elogio".
   - **Mensagem** → digitar pelo menos 10 caracteres (ex.: "Ótimo trabalho na entrega de hoje!").
   - Manter "Feedback público" ligado.
3. Clicar em **Enviar**.
4. **Escutar**: o leitor deve falar **"Feedback enviado"** (anúncio polite via `LiveAnnouncer`).
5. Confirmar visualmente que o formulário foi resetado e que o feedback aparece no feed à direita.

**Onde está o anúncio no código**: `useFeedbacks.ts` → `sendFeedback()` chama `announce("Feedback enviado")` após sucesso. Se não ouvir, abrir DevTools → Elements e inspecionar o elemento `<div role="status" aria-live="polite">` para confirmar que o texto apareceu lá brevemente.

### Parte 2 — Anúncio "Nova notificação: ..."

Notificações chegam via canal realtime do Supabase. Para disparar uma para **você**, peça que outro usuário gere um evento que crie notificação a você — o caminho mais simples:

**Opção A — dois usuários (recomendado)**:
1. Em **outro navegador/aba anônima**, logar como o segundo usuário.
2. Esse segundo usuário vai em `/feedback` e envia um feedback **para você** (selecionando seu nome no campo "Para quem?").
3. Voltar para a sua aba (com leitor ativo). Em até ~2 segundos, escutar:
   - **"Nova notificação: <título>"** (ex.: "Nova notificação: Novo feedback recebido").
4. Confirmar visualmente que o sino de notificações no header ganhou um badge com contador atualizado.

**Opção B — sem segundo usuário**:
1. Como administrador, criar uma 1:1 onde você é o `report_id` (executada por outro manager) — mais trabalhoso.
2. Ou usar o painel do Supabase (Database → SQL Editor) para invocar manualmente:
   ```sql
   select public.notify_user(
     '<seu-user-id>'::uuid,
     'system',
     'Teste de notificação realtime',
     'Mensagem de validação do LiveAnnouncer',
     null
   );
   ```
   Isso só funciona se você tiver papel `admin` (a função exige). O anúncio deve disparar imediatamente na aba aberta.

**Onde está o anúncio no código**: `useNotifications.ts` → handler `INSERT` chama `announce(\`Nova notificação: ${title}\`)`. A subscrição usa `createRealtimeChannel` com filtro `user_id=eq.<você>`.

### Critérios de sucesso

- ✅ Após clicar em "Enviar" no formulário de feedback, o leitor verbaliza **"Feedback enviado"** em até 1 segundo.
- ✅ Ao receber um feedback de outro usuário (ou notificação manual via SQL), o leitor verbaliza **"Nova notificação: <título>"** em até ~3 segundos (latência do realtime).
- ✅ Nenhum anúncio duplicado, fragmentado ou cortado.
- ✅ Console sem erros de `useNotifications.realtime` ou `LiveAnnouncer`.

### Diagnóstico se algo falhar

| Sintoma | Causa provável | Ação |
|---|---|---|
| Não ouve "Feedback enviado" | Leitor não ativo OU `<div role="status">` vazio | Inspecionar elemento; verificar console por erros em `sendFeedback` |
| Não ouve "Nova notificação" | Canal realtime não conectou | Console deve ter `[notif-rt-...] realtime subscribe status: SUBSCRIBED`. Se aparecer `CHANNEL_ERROR` ou `TIMED_OUT`, reload e tente novamente |
| Anúncio aparece mas é repetido | Múltiplas montagens do `LiveAnnouncer` | Confirmar que está apenas em `App.tsx` no nível raiz |
| Notificação chega visualmente mas sem áudio | Storage/cache do leitor | Desligar e religar o leitor; recarregar a página |

### Sem mudanças de código

Plano exclusivamente de validação manual. Nenhum arquivo será editado.

