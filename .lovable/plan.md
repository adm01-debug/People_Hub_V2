
Modo alto contraste opcional, toggle em Configurações, persistido, aplica tokens AAA 7:1.

## Abordagem

### 1. Estender `useTheme` (`src/hooks/useTheme.tsx`)
- Adicionar estado `highContrast: boolean`, persistido em `localStorage` (chave `rh360-high-contrast`).
- Expor `highContrast`, `setHighContrast(b)`, `toggleHighContrast()` no contexto.
- Effect: aplica/remove classe `hc` em `document.documentElement` (independente de light/dark).

### 2. Tokens AAA em `src/index.css`
Adicionar dois blocos novos depois dos existentes `:root` e `.dark`:

```css
.hc {
  --background: 0 0% 100%;
  --foreground: 0 0% 0%;          /* preto puro sobre branco = 21:1 */
  --card: 0 0% 100%;
  --card-foreground: 0 0% 0%;
  --muted: 0 0% 92%;
  --muted-foreground: 0 0% 15%;   /* >= 7:1 sobre bg */
  --border: 0 0% 20%;             /* bordas fortes */
  --input: 0 0% 20%;
  --ring: 220 100% 30%;
  --primary: 220 100% 28%;        /* azul escuro >= 7:1 sobre branco */
  --primary-foreground: 0 0% 100%;
  --secondary: 0 0% 90%;
  --secondary-foreground: 0 0% 0%;
  --accent: 0 0% 90%;
  --accent-foreground: 0 0% 0%;
  --destructive: 0 70% 30%;       /* vermelho escuro AAA */
  --destructive-foreground: 0 0% 100%;
  --success: 140 80% 22%;
  --warning: 35 100% 25%;
  --info: 215 100% 28%;
  --sidebar-background: 0 0% 100%;
  --sidebar-foreground: 0 0% 0%;
  --sidebar-border: 0 0% 20%;
}
.hc.dark {
  --background: 0 0% 0%;
  --foreground: 0 0% 100%;        /* branco sobre preto = 21:1 */
  --card: 0 0% 5%;
  --card-foreground: 0 0% 100%;
  --muted: 0 0% 12%;
  --muted-foreground: 0 0% 88%;
  --border: 0 0% 80%;
  --input: 0 0% 80%;
  --ring: 60 100% 70%;
  --primary: 55 100% 70%;         /* amarelo claro sobre preto = ~16:1 */
  --primary-foreground: 0 0% 0%;
  --secondary: 0 0% 15%;
  --secondary-foreground: 0 0% 100%;
  --accent: 0 0% 15%;
  --accent-foreground: 0 0% 100%;
  --destructive: 0 100% 75%;
  --destructive-foreground: 0 0% 0%;
  --success: 130 100% 75%;
  --warning: 45 100% 70%;
  --info: 200 100% 75%;
  --sidebar-background: 0 0% 0%;
  --sidebar-foreground: 0 0% 100%;
  --sidebar-border: 0 0% 80%;
}
.hc * {
  text-shadow: none !important;
}
.hc :focus-visible {
  outline: 3px solid hsl(var(--ring)) !important;
  outline-offset: 2px !important;
}
```
Mantém todos os componentes funcionando — só sobrescreve as variáveis HSL via classe extra.

### 3. UI em `src/pages/Configuracoes.tsx`
Nova aba "Acessibilidade" antes de "Organização":
- Card com `Eye` icon, título "Modo de alto contraste".
- `Switch` controlado por `useTheme().highContrast`, `onCheckedChange={toggleHighContrast}`.
- Descrição: "Aplica cores com contraste AAA (7:1) em todos os textos para melhor legibilidade. Pode ser combinado com tema claro ou escuro."
- Texto de ajuda mostrando estado atual.

### 4. (Opcional, mesma edit) Atalho de teclado
Não — manter escopo no toggle. Sem atalho global pra evitar conflitos.

## Arquivos
- editar: `src/hooks/useTheme.tsx`
- editar: `src/index.css`
- editar: `src/pages/Configuracoes.tsx`

## Validação
- Configurações → aba Acessibilidade → ligar toggle → app inteiro muda para tons AAA.
- Combinar com tema escuro → branco puro sobre preto puro.
- Recarregar → preferência persiste.
- Cmd+K, dialogs, sidebar, charts mantêm legibilidade.
- Foco fica com outline grosso e amarelo/azul forte.
