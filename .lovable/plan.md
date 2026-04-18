
Quick, focused enhancement to `PDIPlanCard`. Add a destaque visual no header do card mostrando quantas ações estão atrasadas (com `due_date < hoje` e `completed = false`).

## Mudança
Em `src/components/pdi/PDIPlanCard.tsx`:
- Calcular `overdueCount` a partir de `plan.actions`
- Se `overdueCount > 0`, renderizar um Badge destacado ao lado do `statusBadge`:
  - Variante `destructive`, com ícone `AlertTriangle` da lucide
  - Texto: `{n} atrasada(s)` (singular/plural)
  - Animação sutil `animate-pulse` para chamar atenção
- Posicionar logo abaixo do nome do colaborador (junto do statusBadge atual), garantindo wrap em mobile

## Arquivos
- editar: `src/components/pdi/PDIPlanCard.tsx`

## Validação
- Card com ação vencida mostra badge vermelho "X atrasada(s)" pulsando
- Card sem ações vencidas não mostra o badge
- Marcar a ação atrasada como concluída faz o badge sumir (realtime via `usePDIList`)
