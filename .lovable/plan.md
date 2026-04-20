

## Teste manual de status realtime offline (não automatizável)

Esse teste exige alternar a aba do DevTools para **Offline** e observar o console em tempo real — duas ações que as ferramentas disponíveis não conseguem executar:

- O `browser--act` não acessa o painel DevTools do Chrome (fica fora do viewport da página).
- Não há API para alternar o modo offline da sessão de browser remota.
- Logs de console capturados pela ferramenta são snapshots, não stream contínuo necessário para correlacionar com o toggle offline.

Portanto, isso precisa ser feito por você. Abaixo está o roteiro exato.

### Passo a passo

1. Abrir o preview: `https://id-preview--9f63d671-41e1-487b-ae13-67be1c8315b8.lovable.app`
2. Fazer login (qualquer rota autenticada já abre canais realtime — Dashboard, Feedback, PDI etc.).
3. Abrir DevTools (F12) → aba **Console**. Filtrar por `realtime subscribe status`.
4. Confirmar que ao carregar a página aparece pelo menos um log inicial `SUBSCRIBED` (não é warn, é silencioso — apenas indica que canais subiram).
5. Ir em DevTools → aba **Network** → dropdown **No throttling** → trocar para **Offline**.
6. Aguardar 10–30s. Esperado no console:
   - `[<channel-name>] realtime subscribe status: CHANNEL_ERROR` (quando o WS falha o handshake/heartbeat)
   - ou `[<channel-name>] realtime subscribe status: TIMED_OUT` (se demorar além do timeout interno do supabase-js, ~10s)
   - `[<channel-name>] realtime subscribe status: CLOSED` (já capturado hoje, deve continuar aparecendo no unmount/reconexão)
7. Voltar Network para **No throttling**. Esperado: nova tentativa de subscribe e eventualmente `SUBSCRIBED` novo (silencioso).

### Onde olhar no código se quiser correlacionar

- Logger central: `src/lib/realtime.ts` → `createRealtimeChannel` faz `console.warn` para `CHANNEL_ERROR | TIMED_OUT | CLOSED`.
- Canais ativos relevantes para reproduzir rapidamente: `useDashboard` (`dashboard-rt-…`), `useFeedbacks`, `useNotifications`, `usePDIList`.

### O que reportar de volta

- Quais status apareceram (CHANNEL_ERROR, TIMED_OUT, ambos, nenhum).
- Nome do(s) canal(is) entre colchetes nos warns.
- Se o `err` veio populado no warn (segundo argumento do `console.warn`).

### Se quiser que eu evolua o código depois do teste

Casos comuns que viro tarefa após seu retorno:
- Se só vier `CLOSED` e nunca `CHANNEL_ERROR/TIMED_OUT` → ajustar `createRealtimeChannel` para também logar `SUBSCRIBED`/reconexões e garantir cobertura.
- Se vier `err` undefined → enriquecer log com timestamp e nome do canal já está OK; talvez adicionar contagem de retries.
- Se warns inundarem console em offline prolongado → adicionar throttle (1 warn por canal por minuto).

Nenhuma mudança de código agora — apenas roteiro de teste manual.

