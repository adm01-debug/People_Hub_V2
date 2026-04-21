

## Barrel export para `global-search`

Criar `src/components/layout/global-search/index.ts` re-exportando os módulos do diretório para simplificar imports no `GlobalSearch.tsx`.

### Arquivo novo

`src/components/layout/global-search/index.ts`:
```ts
export { PinnedSection } from "./PinnedSection";
export { QuickCommandsList } from "./QuickCommandsList";
export { ResultsSection } from "./ResultsSection";
export { SortablePinnedRow } from "./SortablePinnedRow";
export { PinToggleButton } from "./PinToggleButton";
export { RecentsSection } from "./RecentsSection";
export { recentIconFor } from "./icons";
export { buildPinnableMap, normalizeValue, commandValues } from "./buildPinnableMap";
export type { PinnableItem } from "./types";
```

### Arquivo editado

`src/components/layout/GlobalSearch.tsx`: consolidar os 6 imports atuais de `./global-search/*` em um único import de `./global-search`.

Antes:
```ts
import { PinnedSection } from "./global-search/PinnedSection";
import { RecentsSection } from "./global-search/RecentsSection";
import { QuickCommandsList } from "./global-search/QuickCommandsList";
import { ResultsSection } from "./global-search/ResultsSection";
import type { PinnableItem } from "./global-search/types";
import { buildPinnableMap, normalizeValue } from "./global-search/buildPinnableMap";
```

Depois:
```ts
import {
  PinnedSection,
  RecentsSection,
  QuickCommandsList,
  ResultsSection,
  buildPinnableMap,
  normalizeValue,
  type PinnableItem,
} from "./global-search";
```

### Fora de escopo

- Não alterar imports em testes (`__tests__/buildPinnableMap.test.ts` continua importando direto do módulo para evitar dependência circular durante testes unitários puros).
- Não mover/renomear arquivos do diretório.
- Sem mudança de comportamento.

