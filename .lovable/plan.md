

## Eliminar warnings de ref em StatCard e Badge

### Causa

`framer-motion` (e outros wrappers como `MotionCard`) propagam `ref` para filhos. Componentes funcionais sem `forwardRef` disparam:
> Function components cannot be given refs.

`StatCard` (interno em `Metas.tsx`) e `Badge` (`ui/badge.tsx`) são function components puros — qualquer consumidor que passe `ref` (direto ou via `motion()`/`asChild`) gera warning.

### Mudanças

**1. `src/components/ui/badge.tsx`**

Converter `Badge` para `forwardRef<HTMLDivElement, BadgeProps>`. Manter API e variants idênticos. `displayName = "Badge"`.

**2. `src/pages/Metas.tsx`**

Extrair `StatCard` para `forwardRef<HTMLDivElement, StatCardProps>`. Tipar props explicitamente (substitui `icon: any` por `LucideIcon`). `displayName = "StatCard"`. Sem mudança de comportamento ou layout.

### Não escopo

- Não envolver outros componentes (avaliar caso a caso se warnings reaparecerem).
- Não alterar `MotionCard` nem consumidores.
- Sem testes novos (mudança puramente estrutural; smoke `routes-smoke.test.tsx` cobre regressão de render).

### Validação

- `npm run build` sem erros TS.
- Console do preview limpo na rota `/metas` e em qualquer página que use `Badge` (Dashboard, Feedback, etc.).

