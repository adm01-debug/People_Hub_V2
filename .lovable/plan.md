

## Padronização de `forwardRef` — varredura e ajuste mínimo

### Resultado da varredura

Vasculhei `src/**` por componentes function que poderiam receber `ref` via `motion()` ou Radix `Slot`/`asChild`:

| Vetor | Resultado |
|---|---|
| `<MotionCard …>` em consumidores | **0 ocorrências** — wrapper definido mas não usado |
| `motion.X` direto envolvendo componentes function customizados | nenhum |
| `*Trigger asChild` com filho function-component customizado | nenhum (todos são `Button`/`Link`/`span`/`div`, que já encaminham ref) |
| Componentes UI que usam `Slot` internamente | já em `forwardRef` (`Button`, `SidebarMenuButton`, `SidebarGroupLabel`, `SidebarGroupAction`, `SidebarMenuAction`, `SidebarMenuSubButton`) |
| Console do preview | sem warning "Function components cannot be given refs" |

Conclusão: **não há regressão ativa.** Único componente local que segue o padrão antigo de `function StatCard` é o de `src/pages/PDI.tsx` (espelha o que foi corrigido em `Metas.tsx`). Padronizar agora previne warning futuro se alguém envolver o grid em `MotionCard` ou animação `motion()`.

### Mudança proposta (1 arquivo)

**`src/pages/PDI.tsx`** — converter `StatCard` interno para `forwardRef`:

- Importar `forwardRef` e `LucideIcon` (substitui `icon: any`).
- `const StatCard = forwardRef<HTMLDivElement, StatCardProps>((props, ref) => …)` repassando `ref` ao `<Card>`.
- Definir `StatCard.displayName = "StatCard"`.
- Sem alteração de markup, classes, ARIA ou comportamento.

### Não escopo

- Não tocar em `MotionCard` (já correto, sem consumidores).
- Não modificar componentes `ui/*` que já usam `forwardRef`.
- Não converter `Drawer`, `DrawerHeader`, `DrawerFooter`, `Pagination` — não recebem ref nos consumidores atuais; conversão preventiva infla diff sem ganho.
- Sem testes novos (mudança puramente estrutural, coberta por `routes-smoke.test.tsx`).

### Validação

- `npm run build` sem erros TS.
- Console limpo em `/pdi` (e demais rotas, já confirmado para `Metas`/`Badge`).
- `grep -rn "^function StatCard\|^const StatCard = (" src/` retorna apenas a versão `forwardRef`.

