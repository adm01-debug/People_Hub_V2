

## Botão rápido de alto contraste no AppHeader

Adicionar um toggle de alto contraste ao lado do seletor de tema no `AppHeader`, usando ícone `Eye`/`EyeOff` para feedback visual imediato e mantendo a opção em `/configuracoes` como fonte canônica.

### Mudança única em `src/components/layout/AppHeader.tsx`

1. Importar `Eye` e `EyeOff` de `lucide-react` (substituindo/somando ao import atual de `Sun, Moon, Menu, Monitor, Check`).
2. Consumir `highContrast` e `toggleHighContrast` do hook `useTheme` (já exportados).
3. Consumir `useAnnounce` de `@/hooks/useAnnounce` para anunciar a mudança a leitores de tela.
4. Inserir um `Button variant="ghost" size="icon"` **antes** do `DropdownMenu` do tema, dentro do bloco `flex items-center gap-1 sm:gap-2 shrink-0`:
   - `aria-label` dinâmico: `"Alto contraste: ativado. Desativar"` ou `"Alto contraste: desativado. Ativar"`.
   - `aria-pressed={highContrast}` para refletir estado de toggle.
   - Ícone: `EyeOff` quando ativo, `Eye` quando inativo (espelha o padrão visual do toggle de tema).
   - `onClick`: chama `toggleHighContrast()` e em seguida `announce(\`Alto contraste \${!highContrast ? "ativado" : "desativado"}\`)`.
   - `<span className="sr-only">` adicional reforçando o estado para SR que ignorem `aria-pressed`.

### Comportamento

- Persistência: já garantida por `useTheme` via `localStorage["rh360-high-contrast"]` — sem código adicional.
- Sincronização com `/configuracoes → Acessibilidade`: ambos consomem o mesmo contexto, então alternar em qualquer lugar atualiza o outro instantaneamente.
- Mobile: botão herda o mesmo `shrink-0` do container; não compete por espaço com a busca global.

### Sem mudanças

- `useTheme.tsx`, `Configuracoes.tsx`, `index.css` (tokens AAA já existentes), testes existentes.
- Sem nova dependência, sem migração, sem schema.

### Validação

- Clicar no botão alterna a classe `hc` no `<html>` (validado visualmente igual ao teste AAA já aprovado).
- `aria-label` muda dinamicamente; `aria-pressed` reflete estado.
- `LiveAnnouncer` anuncia "Alto contraste ativado/desativado".
- Estado persiste após reload (mesmo storage key).

