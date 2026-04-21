

## Atalhos de teclado — modal global via `?`

O modal já existe e está integrado. Ver `src/components/layout/KeyboardShortcutsDialog.tsx`, `keyboard-shortcuts-context.ts`, botão de ajuda no `AppHeader` e provider no `AppLayout`.

Atualmente lista:
- **Navegação**: `Ctrl/⌘ K` (busca), `?` (este modal)
- **Acessibilidade**: `Alt+Shift+H` (alto contraste)
- **Busca global aberta**: `↑↓`, `↵`, `Ctrl/⌘ D` / `Alt+P`, `Esc`

### Nada a fazer

A funcionalidade pedida já está implementada e validada (suíte 69/69 verde, E2E confirmado). Abrir via botão "Atalhos de teclado" no header ou tecla `?`.

Se quiser **estender** (ex.: adicionar seções para Salvar/Editar/Voltar, ou agrupar por página), me diga qual escopo seguir — opções já discutidas anteriormente:
- **A)** Implementar handlers globais de Salvar/Editar/Voltar e listá-los.
- **B)** Listar apenas atalhos existentes hoje + marcar futuros como "em breve".
- **C)** Manter como está (só o que existe).

