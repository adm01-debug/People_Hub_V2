
## Investigação: `/dashboard` retorna 404

### Causa

Em `src/App.tsx`, o `Dashboard` está montado na **rota raiz `/`**, não em `/dashboard`:

```tsx
<Route path="/" element={<Protected><Dashboard /></Protected>} />
```

Não existe nenhuma rota `/dashboard` declarada. Qualquer acesso a `/dashboard` cai no catch-all `<Route path="*" element={<NotFound />} />`, que renderiza a página 404 (`src/pages/NotFound.tsx`) e loga `"404 Error: User attempted to access non-existent route: /dashboard"` no console.

A SPA fallback do Lovable está funcionando — o servidor entrega o `index.html`. O 404 é **client-side**, vindo do React Router, não da hospedagem.

### Rota correta da home autenticada

**`/`** — protegida por `ProtectedRoute` (redireciona para `/auth` se não logado). Após login, o usuário é levado para `/`, que renderiza o `Dashboard`.

### Opções para resolver (escolha uma)

1. **Adicionar `/dashboard` como alias** que redireciona ou renderiza o mesmo `Dashboard`:
   ```tsx
   <Route path="/dashboard" element={<Protected><Dashboard /></Protected>} />
   ```
   Útil se links externos, bookmarks ou docs apontarem para `/dashboard`.

2. **Mover o Dashboard para `/dashboard`** e fazer `/` redirecionar:
   ```tsx
   <Route path="/" element={<Navigate to="/dashboard" replace />} />
   <Route path="/dashboard" element={<Protected><Dashboard /></Protected>} />
   ```
   Mais explícito, mas exige atualizar links internos (sidebar, breadcrumbs, redirects pós-login) que hoje apontam para `/`.

3. **Manter como está** (`/` é a home) e corrigir o link/bookmark que está apontando para `/dashboard`.

### Recomendação

Opção 1 — alias. Zero risco de quebrar navegação interna existente, resolve bookmarks/links externos, e mantém `/` como home canônica.

### Validação

- Acessar `/dashboard` logado → renderiza Dashboard sem 404.
- Acessar `/` continua funcionando.
- Console deixa de logar o erro 404 ao visitar `/dashboard`.
