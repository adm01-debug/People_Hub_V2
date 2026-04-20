

## Bug: anúncio "Nova notificação: ..." não é lido ao receber feedback

### Causa-raiz

Mesmo padrão do bug de "Feedback enviado" que acabamos de corrigir, mas no caminho de **realtime → LiveAnnouncer**:

1. **Prioridade `polite` competindo com outras regiões.** Quando chega uma notificação via INSERT:
   - O callback chama `announce(\`Nova notificação: ${title}\`)` **sem prioridade** → cai em `polite`.
   - Logo em seguida, `loadRef.current()` faz refetch das notificações; o `NotificationsBell` re-renderiza e atualiza o `<Badge aria-live="polite">` com o novo `unreadCount`. Esse badge é uma região polite local que **compete pelo mesmo canal** e frequentemente "engole" o anúncio do `LiveAnnouncer`.
   - Se o feedback que originou a notificação foi enviado por outro usuário em outra aba, normalmente não há toast Sonner concorrente — mas há `EmptyState`/skeletons em outras telas que ainda podem estar no canal polite (em rotas que não recebemos a correção anterior, embora já tenhamos limpado os globais).

2. **Badge do bell é a região polite mais "barulhenta".** O `<Badge aria-live="polite">` no `NotificationsBell` muda valor toda vez que chega notificação. Leitores priorizam a região visualmente próxima do foco/ponto de origem da mudança, então o `9+` ganha do anúncio escondido em `sr-only`.

3. **`announce` capturado em closure estável.** Está OK (vem de `useMemo` no `LiveAnnouncer`), não é a causa — mas vale espelhar o padrão `useRef` para resiliência caso o provider seja remontado.

### Correções

**Arquivo 1: `src/hooks/useNotifications.ts`** (callback INSERT do realtime)

- Promover o anúncio para **`assertive`** — recebimento de notificação por terceiros é evento que justifica `role="alert"` (não compete com badges/toasts polite).
- Adicionar **delay de 150ms** via `setTimeout` para garantir que o re-render do badge (disparado pelo `loadRef.current()`) já tenha consumido seu slot polite antes do anúncio assertive entrar.
- Usar **ref para `announce`** (`announceRef`) para evitar recriação do canal se o provider for remontado e mantém a referência sempre fresca.

```ts
const announceRef = useRef(announce);
useEffect(() => { announceRef.current = announce; }, [announce]);

// dentro do useEffect do realtime, no onChange do INSERT:
onChange: (payload) => {
  const title = payload?.new?.title;
  if (title) {
    setTimeout(
      () => announceRef.current(`Nova notificação: ${title}`, "assertive"),
      150,
    );
  }
  loadRef.current();
},
```

E remover `announce` das dependências do `useEffect` do realtime (passa a usar `announceRef`), evitando recriação desnecessária do canal.

**Arquivo 2: `src/components/notifications/NotificationsBell.tsx`** (badge)

- Remover `aria-live="polite"` do `<Badge>` do contador — o bell já é descrito por `aria-label` dinâmico no botão (`"Notificações, X não lidas"`), que cobre o caso. Manter `aria-live` no badge gera ruído duplicado e compete com o `LiveAnnouncer`.

```tsx
<Badge
  className="absolute -top-1 -right-1 h-5 min-w-5 px-1 flex items-center justify-center text-[10px] bg-destructive"
>
  {unreadCount > 9 ? "9+" : unreadCount}
</Badge>
```

O `aria-label` do botão (`"Notificações, X não lidas"`) já comunica o estado quando o usuário faz tab ou foca o bell — não precisamos anunciar a cada mudança de número (verboso).

### Verificação

- Manual: abrir duas abas autenticadas com usuários diferentes, enviar feedback de A para B, ouvir "Nova notificação: Você recebeu um feedback" na aba de B com leitor de tela.
- O `notifications-channel.test.tsx` continua verde (não testa anúncios, só nomes de canal).

### Por que `assertive` é seguro aqui

Notificações entrantes são interrupções legítimas (igual a "mensagem nova" em apps de chat). `role="alert"` é o canal apropriado, e nosso `LiveAnnouncer` já isola assertive em região própria com timeout de 3s. Não vai gerar fadiga porque o `notify_user` RPC já tem dedup de 60s + rate-limit de 20/min.

