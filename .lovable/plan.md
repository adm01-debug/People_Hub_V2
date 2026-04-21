

## Análise: botão "Atualizar" já implementado

O botão de recarregar **já existe** na aba Rate Limit Hits, no canto superior direito do card principal.

### O que já está no código

Em `src/components/audit/RateLimitHitsTab.tsx`, dentro do `CardHeader`:

```tsx
<Button
  variant="outline"
  size="sm"
  onClick={() => {
    reload();
    setSummaryReloadKey((k) => k + 1);
  }}
  disabled={loading}
>
  <RefreshCw className={`h-4 w-4 mr-2 ${loading ? "animate-spin" : ""}`} />
  Atualizar
</Button>
```

Comportamento atual:

- Recarrega a lista paginada chamando `reload()` do hook `useRateLimitHits` (refaz a RPC `get_rate_limit_hits` mantendo página, busca, período e tipo).
- Recarrega o card de resumo (top destinatário + gráfico de 24h) via `setSummaryReloadKey`, que força o remount do `RateLimitHitsSummaryCard`.
- Fica desabilitado enquanto `loading` está ativo, evitando duplo-clique.
- Ícone `RefreshCw` gira (`animate-spin`) durante o loading como feedback visual.

### Conclusão

Nenhuma mudança é necessária — a feature já está disponível. Para usar:

1. Abra **Auditoria → Rate Limit Hits**.
2. Clique em **Atualizar** no canto superior direito do card "Limites de notificação atingidos".
3. A lista e o card de resumo recarregam preservando filtros e página atual.

### Se a intenção for diferente

Se você quer algo além disso, confirme qual destes (e eu planejo a mudança):

- **Auto-refresh periódico** (ex.: a cada 30s) com toggle on/off.
- **Botão separado por seção** (um para o resumo, outro para a lista) em vez do atual que recarrega ambos.
- **Atalho de teclado** (ex.: `R` ou `Cmd/Ctrl+R` interceptado) para recarregar sem clicar.
- **Reposicionar/destacar** o botão (ex.: movê-lo para a toolbar de filtros, torná-lo mais visível).

