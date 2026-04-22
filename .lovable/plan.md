

## Atalho "Gerenciar fixados" no Cmd+K quando limite atingido

### Objetivo

Quando o usuário atinge 10 fixados e tenta fixar mais, oferecer um caminho rápido para gerenciar/remover via Cmd+K — sem precisar lembrar a URL `/configuracoes/favoritos` ou rolar até a seção Fixados.

### Solução

**1. Novo item de comando "Gerenciar fixados" no `QuickCommandsList`**

Adicionar entrada no modo `>` comandos:
- Label: `"Gerenciar fixados"`
- Sublabel: `"Reordenar, remover ou limpar pesquisas fixadas"`
- Ícone: `Settings2` (lucide)
- Path: `/configuracoes/favoritos`
- Sempre disponível (não depende do limite).

**2. Banner do limite (já planejado) ganha botão de ação**

No banner inline em `ResultsSection` que aparece quando `atLimit === true`, adicionar dois botões à direita:
- **"Ver fixados"** → fecha o Cmd+K e faz scroll para a seção Fixados (se houver `pinned > 0` no Cmd+K, basta rolar dentro do dialog até `[data-pinned-section]`; alternativa: fechar e abrir novamente sem query, que mostra fixados no topo).
- **"Gerenciar"** → fecha o Cmd+K e navega para `/configuracoes/favoritos`.

Ambos com `aria-label` PT-BR claros.

**3. Toast "limite atingido" ganha ação navegacional**

O toast `toast.warning("Limite de 10 fixados atingido...")` (já implementado) recebe `action`:
- Label: `"Gerenciar"`
- onClick: `setOpen(false)` + `navigate("/configuracoes/favoritos")`.

Isso transforma a rejeição em um caminho de ação imediato.

**4. Atalho de teclado dedicado**

Quando o Cmd+K está aberto E `pinnedItems.length >= MAX_PINNED_ITEMS`, `Cmd/Ctrl + Shift + P` (ou `g f` em sequência ao estilo Vim — escolhido `Cmd+Shift+P` por ser mais descobrível e consistente com VSCode):
- Fecha o dialog e navega para `/configuracoes/favoritos`.
- Anúncio SR: `"Abrindo gerenciamento de fixados"`.
- Visível na linha de dica do rodapé do Cmd+K quando `atLimit`.

**5. Dica no rodapé do Cmd+K**

A linha de dica em `GlobalSearch.tsx` (rodapé) ganha um sufixo condicional quando `atLimit`:
- `"… · Cmd+Shift+P gerenciar fixados"` (ou `Ctrl+Shift+P`).
- Cor `text-amber-600 dark:text-amber-400` para chamar atenção.

**6. Documentar atalho no `KeyboardShortcutsDialog`**

Adicionar linha:
- `"Cmd/Ctrl+Shift+P"` — `"Gerenciar fixados (no Cmd+K, quando limite atingido)"`.

### Mudanças

**Modificados:**
- `src/components/layout/global-search/QuickCommandsList.tsx` — adicionar comando "Gerenciar fixados".
- `src/components/layout/global-search/ResultsSection.tsx` — banner de limite ganha botões "Ver fixados" + "Gerenciar".
- `src/components/layout/GlobalSearch.tsx`:
  - Toast de limite recebe `action: { label: "Gerenciar", onClick: ... }`.
  - Listener de `Cmd/Ctrl+Shift+P` quando `atLimit`.
  - Sufixo condicional na dica do rodapé.
- `src/components/layout/KeyboardShortcutsDialog.tsx` — documentar novo atalho.

**Sem mudança em:** `usePinnedSearches.ts`, página `/configuracoes/favoritos` (já existe e cobre gestão completa).

**Novos:**
- `src/test/regressions/pinned-limit-manage-shortcut.test.tsx`:
  - Comando "Gerenciar fixados" aparece no modo `>`.
  - Botão "Gerenciar" no banner de limite navega para `/configuracoes/favoritos` e fecha o dialog.
  - Botão "Ver fixados" fecha o dialog (ou rola, conforme implementação escolhida).
  - Toast de limite tem botão "Gerenciar" funcional.
  - `Cmd+Shift+P` com Cmd+K aberto e limite atingido navega corretamente.
  - `Cmd+Shift+P` sem limite atingido **não** dispara navegação (atalho só ativa no contexto certo).
  - Sufixo do rodapé aparece só quando `atLimit`.

### Critérios de sucesso

- Com 10 fixados, banner inline em `ResultsSection` mostra botões "Ver fixados" e "Gerenciar".
- Toast warning de tentativa de fixar tem ação "Gerenciar" que leva para `/configuracoes/favoritos`.
- `Cmd+Shift+P` (ou `Ctrl+Shift+P`) no Cmd+K com limite atingido fecha o dialog e abre a página de favoritos.
- Comando "Gerenciar fixados" aparece sempre no modo `>` (descoberta passiva).
- Sufixo amarelo no rodapé só aparece quando relevante.
- Anúncios SR PT-BR em todas as transições.
- Sem regressão na suíte existente; novos testes passam.

### Detalhes técnicos

- `Cmd+Shift+P` foi escolhido por: (a) consistência com VSCode "Command Palette"; (b) baixa colisão com atalhos do navegador (Chrome usa `Ctrl+Shift+P` para "Nova janela anônima" no Linux/Windows mas o `e.preventDefault()` dentro do Cmd+K aberto resolve); (c) descoberta natural via dica visível.
- A navegação usa `navigate()` do react-router já em escopo. Sem refresh.
- O comando "Gerenciar fixados" no modo `>` reutiliza o pipeline de `recordAndGo` (entra em recentes, comportamento esperado).
- Alternativa rejeitada: scroll-to-section dentro do Cmd+K. Motivo: a seção "Fixados" no Cmd+K já está no topo quando vazia query, então "Ver fixados" basicamente significa "limpar input"; melhor levar diretamente à página de gestão completa onde o usuário pode reordenar/remover em massa com UI dedicada.

### Fora de escopo

- Modal inline de gestão dentro do Cmd+K (duplicaria a página existente).
- Permitir remover fixados em massa via Cmd+K (a página `/configuracoes/favoritos` já cobre).
- Tornar o atalho `Cmd+Shift+P` global fora do Cmd+K (escopo do pedido é "no Cmd+K").

