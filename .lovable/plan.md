

## Botão "Fixar este colaborador" nos cards fora do Cmd+K

### Objetivo

Adicionar um botão de atalho nos cards/itens que representam colaboradores em telas como Dashboard, Feedback, 1:1, PDI, Avaliações etc., que abre o Cmd+K já pré-preenchido com o nome do colaborador e foco direto no botão de pin do primeiro resultado — fluxo "buscar similar / fixar" que já está implementado no GlobalSearch.

### Estado atual

- `GlobalSearch.tsx` já escuta `hr:open-global-search` com `detail: { query?, focusTarget? }` e implementa foco no primeiro pin quando `focusTarget === "first-pin"`.
- `PinnedShortcuts.tsx` (Dashboard) já dispara esse evento com `focusTarget: "first-pin"` no fluxo "buscar similar".
- Cards de colaboradores aparecem em vários lugares: 
  - `OneOnOneCard` (mostra colaborador da reunião)
  - `FeedbackCard` (autor/destinatário)
  - `PDIPlanCard` (colaborador do plano)
  - `EvaluationForm` / cards de avaliação
  - Listas de colaboradores em filtros e seletores
- **Nenhum desses cards tem botão de "fixar colaborador"**. Usuário precisa: abrir Cmd+K manualmente → digitar nome → achar item → clicar pin. Atrito alto.

### Solução

**1. Componente reutilizável `PinEmployeeButton`**

Novo arquivo: `src/components/pinned/PinEmployeeButton.tsx`. Botão pequeno (ícone `Pin` + tooltip) que recebe:
```ts
{ employeeName: string; variant?: "icon" | "icon-text"; size?: "sm" | "md" }
```
Click despacha:
```ts
window.dispatchEvent(new CustomEvent("hr:open-global-search", {
  detail: { query: employeeName, focusTarget: "first-pin" }
}));
```
- Variante padrão `"icon"`: só ícone `Pin` em botão `ghost` 8x8, com `aria-label="Fixar [nome]"` e tooltip "Fixar este colaborador".
- Variante `"icon-text"`: ícone + texto "Fixar" (para uso em menus/dropdowns).
- Anuncia via `useAnnounce`: `"Abrindo busca para fixar [nome]"`.

**2. Integração nos cards**

Adicionar `<PinEmployeeButton employeeName={...} />` nos seguintes locais (canto superior direito do card, alinhado com outros action buttons existentes ou em dropdown menu se já houver):

- `src/components/oneonone/OneOnOneCard.tsx`: usar nome do colaborador (`employee.full_name` ou similar). Posicionar perto do menu de ações existente.
- `src/components/feedback/FeedbackCard.tsx`: usar nome do destinatário (`recipient_name`) — quem é alvo do feedback é mais relevante para fixar.
- `src/components/pdi/PDIPlanCard.tsx`: usar nome do colaborador do plano.
- Não adicionar em: `EvaluationForm` (é form, não card), `TrainingCard` (não é colaborador), `ObjectiveCard` (objetivo, não pessoa) — fora do escopo "cards de colaboradores".

**3. Posicionamento e estilo**

- Posição: alinhar à direita do header do card, antes ou depois do menu de ações `⋯` existente, sem deslocar layout principal.
- Mostrar apenas no hover do card em desktop (via `group-hover:opacity-100 opacity-0 transition`), sempre visível em mobile (via media query).
- Tooltip via `Tooltip` shadcn já presente no projeto.

**4. Acessibilidade**

- `aria-label="Fixar [nome do colaborador]"` (interpolado).
- `title` idem para tooltip nativo fallback.
- Foco visível com `focus-visible:ring-1 focus-visible:ring-ring`.
- Anúncio SR ao clicar: `"Abrindo busca para fixar [nome]"`.
- Comportamento em teclado: Tab navega até o botão, Enter ativa, foco passa para Cmd+K → primeiro pin (já implementado).

**5. Edge cases**

- Nome vazio/null: botão não renderiza (return null).
- Nome com caracteres especiais (acentos, hífens): cmdk normaliza, sem tratamento adicional necessário.
- Colaborador já fixado: o botão segue funcionando — ao chegar no Cmd+K, o primeiro pin button mostra estado "Desafixar". Sem custo, sem confusão (usuário verá `PinOff` icon + tooltip "Desafixar").

### Mudanças

**Novos:**

- `src/components/pinned/PinEmployeeButton.tsx`: componente conforme descrito (~50 linhas, usa `Button` ghost + `Pin` icon + `Tooltip`).
- `src/components/pinned/__tests__/PinEmployeeButton.test.tsx`:
  - Render com `employeeName="João Silva"` → botão presente com `aria-label="Fixar João Silva"`.
  - Click dispara `hr:open-global-search` com `{ query: "João Silva", focusTarget: "first-pin" }` (verificar via spy em `window.dispatchEvent`).
  - `employeeName` vazio → não renderiza.
  - Anúncio SR chamado com mensagem correta.

**Modificados:**

- `src/components/oneonone/OneOnOneCard.tsx`: importar e usar `PinEmployeeButton` no header do card.
- `src/components/feedback/FeedbackCard.tsx`: idem com `recipient_name`.
- `src/components/pdi/PDIPlanCard.tsx`: idem com nome do colaborador.

**Sem mudança em:** `GlobalSearch.tsx` (contrato do evento já suporta), hooks de pinned, outros cards.

### Critérios de sucesso

- Cards de colaborador (1:1, Feedback, PDI) mostram botão "Fixar este colaborador".
- Click abre Cmd+K com query pré-preenchida e foco no botão de pin do primeiro resultado.
- Enter no botão de pin fixa o colaborador imediatamente (fluxo já existente).
- Tooltip claro, aria-label descritivo, anúncio SR.
- Sem regressão visual nos cards (botão discreto, hover-reveal em desktop).
- Novo teste passa; sem regressão em testes de cards existentes.

### Detalhes técnicos

- **Por que reutilizar `hr:open-global-search` em vez de chamar `pin()` direto**: pin direto pula a confirmação visual no Cmd+K, frustrando o usuário se o colaborador não estiver no índice (fora de scope de busca). Passar pelo Cmd+K dá feedback imediato + permite cancelar com Esc.
- **Por que `focusTarget: "first-pin"`**: paridade com `PinnedShortcuts` "buscar similar"; usuário só precisa apertar Enter para concluir.
- **Por que componente separado em vez de helper inline**: 3+ call sites com mesmo padrão; encapsular tooltip, aria, dispatch e announce evita duplicação.
- **Por que hover-reveal em desktop**: cards já são densos; botão sempre visível polui. Mobile não tem hover, então mantém visível.
- **Por que não em `ObjectiveCard`/`TrainingCard`**: não representam colaboradores. Pedido foi explícito ("cards de colaboradores").

### Fora de escopo

- Botão equivalente para objetivos, treinamentos, feedbacks (entidades não-pessoa) — pedido restrito a colaboradores.
- Atalho de teclado dedicado por card — atrito desnecessário; botão visível resolve.
- Confirmação modal antes de abrir Cmd+K — quebra fluxo rápido.
- Preview/avatar do colaborador no botão — over-design; ícone `Pin` é universal.
- Bulk pin de vários colaboradores selecionados — fora do escopo do pedido.

