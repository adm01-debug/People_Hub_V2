
Já analisei `src/hooks/useClimate.ts` no contexto: o refator **já está aplicado**. O arquivo exporta:

- `useClimateList()` — consome `SharedCache` (refCount, listeners, canal único `climate-rt-${userId}`, inflight dedup)
- `useClimateMutations()` — stateless, lê do cache só quando precisa
- `useClimate()` — composite que combina os dois (compat com `Clima.tsx`)
- `useClimateComments()` — admin-only para comentários paginados

O padrão é idêntico ao de `useFeedbacks` e `useTrainings`: shared cache module-level, refCount para liberar canal, listeners notificados via `notify()`, inflight Promise para evitar fetches concorrentes.

## Conclusão
Não há trabalho de refator a fazer no hook. O que pode agregar valor é **alinhar os consumidores** ao novo padrão (separation of concerns):

## Plano — Migrar consumidores para hooks especializados

### 1. Auditar consumidores
Procurar usos de `useClimate()` no projeto. Esperado:
- `src/pages/Clima.tsx` — usa lista + mutations + questions (mantém composite, é a página principal)
- Componentes em `src/components/clima/*` — provavelmente recebem dados via props, sem chamar hook diretamente

### 2. Onde fizer sentido, trocar `useClimate()` por:
- `useClimateList()` quando o componente só lê
- `useClimateMutations()` quando só escreve (ex: dialog de submissão isolado)

### 3. Manter `useClimate()` exportado
Não remover — é o composite usado pela página e garante backward compat.

### 4. Sem mudanças no hook em si
Zero edição em `useClimate.ts`. Só ajustes pontuais em consumidores se a auditoria mostrar ganho.

## Alternativa
Se você só queria **confirmar** que o padrão está aplicado: **está**. Pode pular este passo e seguir adiante (ex: migrar date inputs do PDI para Calendar do shadcn, que ficou como sugestão da etapa anterior).

## Modo
Default mode (auditoria rápida + ~0-3 edições mínimas em consumidores, sem tocar no hook).
