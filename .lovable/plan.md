

## Filtro por tipo no Rate Limit Hits — já implementado

A funcionalidade pedida **já existe** na aba Rate Limit Hits.

### O que já está no código

Em `src/components/audit/RateLimitHitsTab.tsx`, na toolbar de filtros, há um `NativeSelect` dedicado ao filtro de tipo:

```tsx
<NativeSelect
  value={type}
  onValueChange={(v) => setType(v)}
  aria-label="Filtrar por tipo de notificação"
  options={typeSelectOptions}
/>
```

As opções vêm do hook `useRateLimitHitTypes` (`src/hooks/useRateLimitHitTypes.ts`), que chama a RPC `get_rate_limit_hit_types` para listar dinamicamente os tipos presentes em `notification_rate_limit_hits` — mantendo as opções sempre em sincronia com os dados reais (sem hardcoded).

O valor selecionado é passado para `useRateLimitHits` como `type`, que repassa ao parâmetro `_type` da RPC `get_rate_limit_hits`. A primeira opção é `"Todos os tipos"` (valor `"all"`), que desativa o filtro.

### Como usar

1. Abra **Configurações → Auditoria → Rate Limit Hits**.
2. No 3º campo da toolbar de filtros (depois de busca e período), selecione o tipo desejado (ex.: `feedback_received`, `evaluation_due`, etc.).
3. A tabela e a paginação atualizam automaticamente; o card de resumo no topo continua mostrando o panorama geral.
4. Use **"Limpar filtros"** para voltar ao estado padrão.

### Se a intenção é diferente

Caso você queira algo além do que já existe, confirme qual destes (e eu planejo a mudança):

- **Multi-seleção** de tipos (ex.: ver `feedback_received` + `evaluation_due` ao mesmo tempo).
- **Agrupar tipos por categoria** (ex.: "Avaliações", "Feedback", "Sistema") em vez de lista plana.
- **Persistir o filtro escolhido** entre sessões (atualmente reseta ao recarregar a página, exceto via URL).
- **Filtro também no card de resumo** (hoje o resumo ignora o filtro de tipo).

