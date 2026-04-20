
Adicionar modo "comandos" no Cmd+K: quando o input começar com `> `, mostrar lista de ações rápidas em vez de resultados de busca. Enter executa.

## Comandos iniciais
- **Criar feedback** → `/feedback?action=new`
- **Criar objetivo** → `/metas?action=new`
- **Agendar 1:1** → `/one-on-one?action=new`
- **Novo PDI** → `/pdi?action=new`
- **Registrar treinamento** (admin) → `/treinamentos?action=new`
- **Nova pesquisa de clima** (admin) → `/clima?action=new`

## Mudanças

### 1. `src/components/layout/GlobalSearch.tsx`
- Estado `query` controlado no `CommandInput` (`value`/`onValueChange`).
- Detectar prefixo: `isCommandMode = query.trimStart().startsWith("> ")`.
- Quando `isCommandMode`: renderizar APENAS um `CommandGroup heading="Comandos"` com os items filtrados pela parte após `> ` (cmdk filtra automaticamente via `value` do CommandItem).
- Quando não: fluxo atual (perfis/objetivos/feedbacks/treinamentos).
- Cada `CommandItem` de comando tem `onSelect` que chama `go(path)`.
- Adicionar dica no rodapé: `> comandos · ↑↓ navegar · ↵ executar`.
- Limpar `query` ao fechar/abrir o dialog.
- Filtrar comandos admin via `useAuth().profile?.role` ou `useUserRole` (verificar qual existe — provavelmente checar `isAdmin` do hook de roles; se não existir flag pronta no contexto, mostrar todos por simplicidade e gating já é feito nas próprias páginas).

### 2. Páginas-alvo (abrir formulário ao detectar `?action=new`)
Cada página já tem seu `*Form` controlado por estado local de Dialog. Mudança mínima: efeito que lê `searchParams.get("action") === "new"`, abre o dialog correspondente e limpa o param.

- `src/pages/Feedback.tsx` → abrir `FeedbackForm` dialog.
- `src/pages/Metas.tsx` → abrir `ObjectiveForm` dialog.
- `src/pages/OneOnOne.tsx` → abrir `OneOnOneForm` dialog.
- `src/pages/PDI.tsx` → abrir `PDIPlanForm` dialog.
- `src/pages/Treinamentos.tsx` → abrir `TrainingForm` dialog (admin).
- `src/pages/Clima.tsx` → abrir `SurveyForm` dialog (admin).

Verificar antes de editar: alguns `*Form` são auto-contidos com `DialogTrigger` próprio (estado interno) — nesses casos, refatorar para aceitar `open`/`onOpenChange` controlado externamente, OU adicionar uma prop `autoOpen`/ref imperativo. Caminho mais simples: cada página já renderiza o form no header — adicionar estado controlado `[autoOpenForm, setAutoOpenForm]` e passar via prop nova `defaultOpen` (effect que dispara click no trigger é frágil; melhor controlar de fora).

Decisão: adicionar prop opcional `open?: boolean; onOpenChange?: (o:boolean)=>void` em cada `*Form` que hoje é auto-contido. Quando providos, sobrescrevem o estado interno. Effect na página seta `open=true` quando `?action=new` e limpa o param.

### 3. UX
- Placeholder do input muda dinamicamente: modo comando → `"Digite o comando..."`; normal → texto atual.
- Hint sutil acima da lista quando vazio em modo normal: `Dica: digite '> ' para ver comandos`.

## Validação
- Cmd+K → digitar `> fee` → ver "Criar feedback" → Enter → vai para `/feedback`, dialog do form abre, URL fica limpa.
- Cmd+K → digitar `> ` (só prefixo) → lista todos os comandos.
- Cmd+K → digitar `ana` → fluxo normal de busca (sem comandos).
- Reabrir Cmd+K → input limpo, modo normal.
- Mobile: mesmo comportamento via tap.

## Arquivos
- editar: `src/components/layout/GlobalSearch.tsx`
- editar: `src/pages/Feedback.tsx`, `Metas.tsx`, `OneOnOne.tsx`, `PDI.tsx`, `Treinamentos.tsx`, `Clima.tsx`
- editar: `FeedbackForm.tsx`, `ObjectiveForm.tsx`, `OneOnOneForm.tsx`, `PDIPlanForm.tsx`, `TrainingForm.tsx`, `SurveyForm.tsx` — adicionar suporte a `open`/`onOpenChange` controlado externamente (somente nos que hoje são 100% auto-contidos)
