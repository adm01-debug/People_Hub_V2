
Read-only mode — não posso executar browser tools. Apresento o plano de teste E2E de acessibilidade que executarei após aprovação.

## Escopo
Validar navegação por teclado em todo o app: skip-link, ordem de foco, visibilidade do foco, alcance de botões delete, traps em dialogs, atalhos (Cmd+K, Esc).

## Plano de execução

### 1. Setup
- `navigate_to_sandbox` em 1280×800 → `/` (Dashboard).
- Se cair em `/auth`, parar e pedir login.
- `read_console_logs` baseline.

### 2. Skip-link (primeira coisa a testar)
- Recarregar página, `act` press `Tab` uma vez.
- `screenshot` → confirmar "Pular para o conteúdo principal" visível no canto superior esquerdo com estilo focus.
- `act` press `Enter` → foco vai para `#main-content`.
- Próximo `Tab` deve focar primeiro elemento do main, não voltar pra sidebar.

### 3. Foco visível global
- Em cada página principal (Dashboard, Metas, Feedback, OneOnOne, PDI, Treinamentos, Clima, Configuracoes, Notificacoes), tabular ~10 elementos e screenshot a cada ~5 tabs.
- Verificar ring/outline em: links da sidebar, botão hambúrguer mobile, GlobalSearch trigger, NotificationsBell, theme toggle, avatar/menu, tabs, cards interativos, botões primários.
- Reportar qualquer elemento sem indicador de foco visível.

### 4. Sidebar (desktop) — ordem e alcance
- A partir do skip-link, Shift+Tab até voltar à sidebar, depois Tab sequencial até passar por todos os NavLinks.
- Confirmar que o botão de colapsar é alcançável e Enter alterna estado.

### 5. GlobalSearch via teclado
- `Meta+k` (fallback `Control+k`) → Command dialog abre, foco no input.
- Digitar "a" → setas ↑/↓ navegam itens, Enter executa, Esc fecha e devolve foco ao trigger.
- Digitar "> " → modo comando, ↑↓ + Enter executa.
- Reabrir vazio → grupo "Recentes" + "Limpar histórico" alcançáveis com setas.

### 6. Dialogs / Forms — focus trap + Esc
Em cada página com dialog (Metas, OneOnOne, PDI, Treinamentos, Clima, Feedback, Avaliação):
- Abrir o dialog via teclado (Tab até o botão "Novo X" → Enter).
- Tab cíclico dentro do dialog (não escapa para o fundo).
- Esc fecha e devolve foco ao trigger.
- Screenshot do estado focado.

### 7. Botões delete — alcance via teclado
Cobrir os principais:
- **OneOnOne TopicsList**: o botão `Trash2` tem `opacity-0 group-hover:opacity-100 focus-visible:opacity-100`. Tabular até ele e screenshot — confirmar que se torna visível no foco (não só no hover).
- **PDI ações**, **Objectives KR**, **Trainings cards**, **Clima questions**, **Feedback cards**, **Notifications**: tabular pelos itens da lista e validar que cada delete/excluir é focalizável e visível.
- Não pressionar Enter em nenhum delete (não-destrutivo).
- Reportar qualquer delete que dependa exclusivamente de hover (sem `focus-visible:opacity-100`).

### 8. Tabs e Selects
- Tabs (Radix): ←/→ navega entre tabs, Tab sai do tablist para o painel.
- Selects (Radix): Enter abre, ↑↓ navega, Enter seleciona, Esc fecha.
- Validar em Feedback (filtros), Clima (tabs), Treinamentos (tabs).

### 9. Mobile (375×812)
- `set_viewport_size` → 375×812 sem recarregar.
- Tab até hambúrguer → Enter → drawer abre.
- Tabular dentro do drawer, validar foco trap (se aplicável) e backdrop click ainda funciona.
- Recarregar para testar skip-link em mobile.

### 10. Reporte
- Tabela: página | elemento | resultado (✅/⚠️/❌) | screenshot.
- Lista de bugs com gravidade:
  - **Crítico**: elemento interativo inalcançável.
  - **Alto**: foco invisível.
  - **Médio**: ordem de tab confusa, focus trap quebrado.
  - **Baixo**: falta de aria-label.
- Para bugs triviais que eu detecte, reportar com sugestão de fix (não aplicar — modo plano).

## Limites
- Não testarei leitor de tela (NVDA/VoiceOver) — fora do escopo do browser automation.
- Não validarei contraste de cor automatizado — apenas observação visual.
- Drag-and-drop e canvas não suportados pelo browser tool (não aplicável aqui).

## Fallbacks
- Se `Meta+k` não disparar, clicar no trigger e reportar como possível bug de atalho.
- Se browser indisponível, reportar e sugerir teste manual com checklist.
