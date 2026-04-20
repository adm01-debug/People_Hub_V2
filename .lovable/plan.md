
Trivial. Mock supabase já existe, NotificationsBell e Notificacoes ambos chamam `useNotifications` que cria channel com `useId()` único — bug original era IDs duplicados. Teste vai montar os dois juntos e asseverar que `supabase.channel` foi chamado com 2 IDs distintos.

# Plano — Teste de regressão: canais realtime únicos

## Arquivo novo
`src/test/regressions/notifications-channel.test.tsx`

## O que testa
1. Limpa `supabaseMock.channel.mock.calls`.
2. Renderiza dentro do mesmo provider tree:
   ```tsx
   <>
     <NotificationsBell />
     <Notificacoes />
   </>
   ```
3. Aguarda `loading=false` (waitFor).
4. Coleta todos os nomes de canal passados em `supabase.channel(name)`.
5. Filtra os que começam com `notif-rt-`.
6. Asserts:
   - Pelo menos 2 canais criados (um por hook).
   - Todos os nomes são únicos (`new Set(names).size === names.length`).
   - Cada nome bate com regex `/^notif-rt-test-user-id-:?.+/` (userId + useId).

## Por que funciona
- `useId()` gera ID estável e único por instância de hook → dois mounts simultâneos = dois IDs diferentes.
- Se alguém reverter para canal estático (ex.: `notif-rt-${userId}`), o teste falha imediatamente.

## Setup já pronto
- `src/test/mocks/supabase.ts` expõe `supabaseMock.channel` como `vi.fn`.
- `src/test/mocks/auth.tsx` mocka user com `id: "test-user-id"`.
- `renderWithProviders` cobre Router/Query/Theme/Tooltip.

## Validação
Rodar `npx vitest run src/test/regressions` → 1 teste, deve passar.

## Modo
Default (1 arquivo novo + rodar vitest).
