

## Botão "Marcar como não lida" em notificações

Permitir reverter o estado de leitura de uma notificação tanto no popover do sino quanto na página `/notificacoes`.

### 1. Hook `src/hooks/useNotifications.ts`

Adicionar função `markAsUnread(id: string)`:
```ts
const markAsUnread = async (id: string) => {
  const { error } = await supabase.from("notifications").update({ read: false }).eq("id", id);
  if (error) console.warn("useNotifications.markAsUnread error:", error.message);
};
```
Expor no retorno do hook ao lado de `markAsRead` e `markAllAsRead`.

RLS já permite (`Update own notifications` cobre qualquer mudança em `read`). Sem migração.

### 2. `src/components/notifications/NotificationsBell.tsx`

- Trocar o `<button>` da notificação por um wrapper com **dois alvos clicáveis**:
  - Área principal (texto + ícone): mantém comportamento atual (`handleClick` → marca como lida + navega).
  - Botão de ação no canto direito (visível em hover ou sempre, com ícone `Mail`/`MailOpen` de `lucide-react`): alterna leitura sem navegar.
- Implementação: usar `<div>` container + `<button>` interno para a ação, com `e.stopPropagation()` no handler de toggle para não disparar o clique externo.
- `aria-label` dinâmico: "Marcar como não lida" / "Marcar como lida".
- Anunciar via `useAnnounce`: "Notificação marcada como não lida" / "Notificação marcada como lida".

### 3. `src/pages/Notificacoes.tsx`

- Mesma abordagem: cada `<li>` ganha um botão de ação à direita (ícone `MailOpen` se lida, `Mail` se não lida) que chama `markAsRead`/`markAsUnread` conforme o estado.
- `stopPropagation` para não acionar o clique do item (que navega/marca como lida).
- Visível sempre em mobile (sem hover); em desktop pode usar `opacity-0 group-hover:opacity-100 focus:opacity-100` para discrição.
- Anúncio via `useAnnounce` espelhando o sino.

### Acessibilidade

- Botão com `aria-label` claro e estado refletido em `aria-pressed` (ou label dinâmico, escolha label dinâmico para simplicidade e consistência com o resto do app).
- `useAnnounce` para feedback ao leitor de tela.
- Foco do teclado: o botão de ação é separado do alvo principal, ambos tabuláveis.

### Sem mudanças

- RLS, schema, migrações, `notify_user`, `LiveAnnouncer`, `useAnnounce`.
- Comportamento existente de "Marcar todas" e clique para navegar.

### Validação

- Clicar em uma notificação não lida → fica lida (comportamento atual preservado).
- Clicar no novo botão de uma notificação lida → volta a ser não lida; badge do sino incrementa; leitor anuncia mudança.
- Clicar no botão de uma não lida (sem navegar) → fica lida; badge decrementa; sem navegação.
- Funciona idêntico no popover e na página `/notificacoes`.

