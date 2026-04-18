
Etapa 12 = polish. Preciso auditar consistência visual, loading skeletons, empty states, responsividade mobile e a11y em todos os módulos. Vou listar achados prováveis sem reler tudo (já naveguei módulos por módulos nas etapas anteriores).

Áreas conhecidas:
- Dashboard: skeletons + empty states ✅ ok
- Feedback, Metas, OneOnOne, PDI, Clima, Treinamentos, Avaliação: precisam ter loading + empty consistentes
- AppHeader: sino + trigger sidebar; mobile precisa hamburguer (SidebarTrigger sempre visível)
- Tela branca em /feedback observada → suspeita: Suspense/lazy ou query inicial sem Skeleton no shell

# Plano — Etapa 12: Polish geral

## Escopo
Polimento transversal sem novas features. Foco em 4 frentes:

### 1. Loading states consistentes
- Padronizar `<Skeleton/>` em todas as páginas durante fetch inicial (não tela em branco).
- Substituir qualquer `return null` enquanto `loading` por skeleton da estrutura da página (header + grid de cards).
- Páginas a auditar: Feedback, Metas, OneOnOne, PDI, Clima, Treinamentos, Avaliacao, Configuracoes.

### 2. Empty states amigáveis
- Componente compartilhado `EmptyState` (extrair do Dashboard para `src/components/ui/empty-state.tsx`) com ícone + mensagem + CTA opcional.
- Aplicar em todas as listas vazias (sem feedbacks, sem objetivos, sem 1:1s, sem PDIs, sem treinamentos, sem avaliações pendentes/recebidas).

### 3. Responsividade mobile
- AppHeader: garantir `SidebarTrigger` sempre visível em <768px.
- Páginas: revisar grids `md:grid-cols-2 lg:grid-cols-3` para empilhar bem em mobile; tabs com scroll horizontal quando >3 abas.
- Dialogs: `max-h-[90vh] overflow-y-auto` para forms longos (avaliação, 1:1, PDI).

### 4. Acessibilidade
- `aria-label` em todos os IconButtons (sino, sidebar trigger, ações de card).
- `<Dialog>` com `DialogTitle` sempre presente (alguns podem estar visualmente ocultos; usar `sr-only`).
- Foco visível: garantir que Tab navega de forma sensata em forms.
- Contraste: revisar texto `text-muted-foreground` sobre `bg-muted` (pode estar abaixo de AA).

## Arquivos esperados
- novo: `src/components/ui/empty-state.tsx`
- editar: `src/pages/{Feedback,Metas,OneOnOne,PDI,Clima,Treinamentos,Avaliacao,Configuracoes}.tsx` — loading + empty
- editar: `src/components/layout/AppHeader.tsx` — aria-labels e mobile trigger
- editar: `src/pages/Dashboard.tsx` — usar EmptyState compartilhado

## Validação
- Cada rota: ao recarregar, mostra skeleton (nunca tela em branco).
- Listas vazias: mostram EmptyState com ícone + mensagem + CTA.
- Mobile (375px): sidebar abre via hamburguer, sem overflow horizontal, cards empilham.
- Lighthouse a11y: alvo ≥95 nas páginas principais.

## Próximas etapas
- Etapa 13: Segurança final (linter + RLS audit).
