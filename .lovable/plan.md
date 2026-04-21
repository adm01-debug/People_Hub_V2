

## Teste unitário para `buildPinnableMap`

Adicionar teste cobrindo a normalização dos `value` strings usados pelo `cmdk` e a resolução correta no atalho `Cmd+D`.

### Contexto

`GlobalSearch` mantém um mapa que associa cada `value` normalizado do `CommandItem` ao item fixável correspondente (`{id, kind, label, sublabel, path}`). Quando o usuário pressiona `Cmd+D`, o handler lê o `value` selecionado pelo `cmdk` e usa o mapa para alternar pin/unpin. Como `cmdk` normaliza strings (lowercase, trim), o helper precisa produzir chaves equivalentes para o lookup funcionar.

### Exploração necessária antes do teste

Confirmar:
1. Onde `buildPinnableMap` está definido (provavelmente em `src/components/layout/GlobalSearch.tsx` ou extraído para um arquivo dedicado).
2. Forma exata da normalização (lowercase + trim? remoção de acentos?).
3. Assinatura: entradas (profiles, objectives, feedbacks, trainings) e saída (`Map<string, PinnableItem>`).

Se o helper estiver inline no componente, **extraí-lo** para `src/components/layout/global-search/buildPinnableMap.ts` (export nomeado puro) antes de testar — caso contrário o teste fica acoplado ao componente.

### Arquivos

| Arquivo | Mudança |
|---|---|
| `src/components/layout/global-search/buildPinnableMap.ts` | (novo, se necessário) Extrair helper puro do `GlobalSearch.tsx`. Export `buildPinnableMap(index: SearchIndex): Map<string, PinnableItem>` e `normalizeValue(s: string): string`. |
| `src/components/layout/GlobalSearch.tsx` | (se extração ocorrer) Importar do novo módulo, manter comportamento idêntico. |
| `src/components/layout/global-search/__tests__/buildPinnableMap.test.ts` | (novo) Casos de teste. |

### Casos de teste

1. **Mapa vazio quando índice vazio**: `buildPinnableMap({ profiles: [], objectives: [], feedbacks: [], trainings: [] })` retorna `Map` size 0.
2. **Profile resolve por value normalizado**: índice com `{id: "p1", full_name: "Ana Costa"}` → `map.get(normalizeValue("profile-p1-Ana Costa"))` retorna item com `kind: "profile"`, `id: "p1"`, `label: "Ana Costa"`, `path: "/feedback?to=p1"`.
3. **Objective**: `{id: "o1", title: "Aumentar Receita"}` → lookup pelo value normalizado retorna `kind: "objective"`, path correto (`/metas?id=o1` ou equivalente).
4. **Feedback**: idem, com `path: "/feedback?id=..."`.
5. **Training**: idem, com `path: "/treinamentos?id=..."`.
6. **Normalização case-insensitive**: `normalizeValue("PROFILE-p1-Ana COSTA") === normalizeValue("profile-p1-ana costa")`.
7. **Trim de espaços**: `normalizeValue("  foo  ") === "foo"`.
8. **Múltiplos itens não colidem**: dois profiles diferentes geram chaves distintas no mapa.
9. **Valor exato usado pelo `CommandItem`**: o teste reconstrói a mesma string usada como `value={...}` no JSX e confirma que o lookup funciona — garantia de que o `Cmd+D` não quebra silenciosamente se a string mudar de um lado e não do outro.

### Convenção

- `vitest` + `describe`/`it`/`expect` (já configurado no projeto, ver `vitest.config.ts` e `src/test/setup.ts`).
- Sem mocks de Supabase nem React — helper é puro.
- Fixtures inline mínimas (não importar do `useGlobalSearchIndex`).

### Fora de escopo

- Não testar o handler `Cmd+D` em si (já coberto indiretamente por `GlobalSearch.test.tsx`; teste E2E do atalho via `userEvent.keyboard("{Meta>}d{/Meta}")` pode ser próxima iteração).
- Não testar `cmdk` interno.
- Sem mudança no comportamento — apenas extração + cobertura.

