

## Atalho de teclado global para alto contraste

Adicionar `Alt+Shift+H` que alterna o modo de alto contraste de qualquer página, com feedback via `LiveAnnouncer` e toast.

### Arquitetura

Criar um hook global `useHighContrastShortcut` montado uma única vez no `AppLayout` (cobre todas as rotas autenticadas). O hook escuta `keydown` no `window`, ignora quando o foco está em campos editáveis, e chama `toggleHighContrast()` + `announce()`.

### Mudanças

**1. `src/hooks/useHighContrastShortcut.ts` (novo)**

```ts
import { useEffect } from "react";
import { useTheme } from "@/hooks/useTheme";
import { useAnnounce } from "@/hooks/useAnnounce";
import { toast } from "sonner";

function isEditableTarget(el: EventTarget | null): boolean {
  if (!(el instanceof HTMLElement)) return false;
  const tag = el.tagName;
  if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return true;
  if (el.isContentEditable) return true;
  return false;
}

export function useHighContrastShortcut() {
  const { highContrast, toggleHighContrast } = useTheme();
  const announce = useAnnounce();

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      // Alt+Shift+H (code "KeyH" funciona independente do layout)
      if (e.altKey && e.shiftKey && !e.ctrlKey && !e.metaKey && e.code === "KeyH") {
        if (isEditableTarget(e.target)) return;
        e.preventDefault();
        toggleHighContrast();
        const next = !highContrast;
        const msg = `Alto contraste ${next ? "ativado" : "desativado"}`;
        announce(msg, "assertive");
        toast.success(msg, { description: "Atalho: Alt+Shift+H" });
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [highContrast, toggleHighContrast, announce]);
}
```

**2. `src/components/layout/AppLayout.tsx`** — chamar o hook uma vez:

```tsx
import { useHighContrastShortcut } from "@/hooks/useHighContrastShortcut";
// ...
export function AppLayout({ children }: AppLayoutProps) {
  useHighContrastShortcut();
  // resto inalterado
}
```

**3. `src/components/layout/AppHeader.tsx`** — adicionar dica de atalho no `aria-label` e `title` do botão de alto contraste para descoberta:

```tsx
aria-label={
  highContrast
    ? "Alto contraste: ativado. Desativar (Alt+Shift+H)"
    : "Alto contraste: desativado. Ativar (Alt+Shift+H)"
}
title="Alto contraste (Alt+Shift+H)"
```

**4. `src/pages/Configuracoes.tsx`** — mencionar o atalho na descrição da seção de acessibilidade:

> "...Pode ser combinado com o tema claro ou escuro. Atalho: **Alt+Shift+H**."

### Detalhes técnicos

- `e.code === "KeyH"` em vez de `e.key === "H"` evita problemas com layouts de teclado que reposicionam letras ou com `Shift` mudando o caractere.
- Filtro `isEditableTarget` evita disparar enquanto o usuário digita (inputs, textareas, contenteditable como o `MeetingNotesEditor`).
- Anúncio em prioridade `assertive` porque é resultado de ação direta do usuário e deve ser ouvido imediatamente.
- Toast complementa o announce visualmente (usuários sem screen reader também precisam de feedback, já que a mudança visual em si pode ser sutil).
- Hook montado em `AppLayout` (não em `App.tsx`) garante que só está ativo em rotas autenticadas — não interfere em `/auth` ou `/reset-password`.
- `ThemeProvider` já está no `App.tsx` envolvendo tudo, então `useTheme` está disponível dentro do `AppLayout`. `LiveAnnouncer` também já envolve as rotas (assumido pela existência de `useAnnounce` no `AppHeader`).

### Validação

1. Em qualquer página autenticada (Dashboard, Clima, etc.), pressionar `Alt+Shift+H` → tema de alto contraste alterna, toast aparece, screen reader anuncia.
2. Focar um `<Input>` (ex: campo Nome em Configurações), pressionar `Alt+Shift+H` → nada acontece (não interfere na digitação).
3. Pressionar repetidamente → alterna corretamente entre ativado/desativado, anúncio reflete o estado novo.
4. `Alt+H` sozinho (sem Shift) → não dispara.

