
Adicionar terceiro modo "system" ao theme toggle, com listener em tempo real para `prefers-color-scheme`.

## Mudanças

### 1. `src/hooks/useTheme.tsx`
- Tipo `Theme = "light" | "dark" | "system"` (preferência do usuário).
- Novo estado derivado `resolvedTheme: "light" | "dark"` (o que de fato é aplicado).
- `getInitialTheme()`: retorna `"system"` como default se nada salvo.
- useEffect aplica `resolvedTheme` ao `<html>` (toggle classe `dark`).
- Quando `theme === "system"`: cria `matchMedia("(prefers-color-scheme: dark)")` listener; recalcula `resolvedTheme` em tempo real. Cleanup no unmount/troca.
- Quando `theme === "light" | "dark"`: `resolvedTheme = theme`.
- Persiste `theme` (preferência) no localStorage; "system" também é persistido.
- Context expõe: `theme`, `resolvedTheme`, `setTheme`, `toggleTheme` (mantém ciclo light↔dark para compat).

### 2. `src/components/layout/AppHeader.tsx`
- Substituir botão único por `DropdownMenu` (shadcn já disponível) com 3 itens: Claro (Sun), Escuro (Moon), Sistema (Monitor).
- Trigger continua mostrando ícone Sun/Moon baseado em `resolvedTheme` (transição mantida); aria-label dinâmico ("Tema: claro/escuro/sistema").
- Item ativo destacado (check ou `data-state`).

### 3. Verificar consumidores de `useTheme`
- Buscar usos de `theme` que assumem só "light"/"dark" → trocar para `resolvedTheme` onde precisar saber o tema renderizado.

## Validação
- TS limpo. Trocar pra "Sistema" e mudar tema do SO → UI acompanha sem reload. Recarregar → preferência persiste. Toggle ainda funciona via teclado.
