# Guia de teste manual — Indicador de sincronização do Cmd+K em duas abas

Este guia valida que o badge **SyncStatusBadge** (Sincronizando / Sincronizado / Local apenas / Erro) e o `lastSyncSource` (`servidor`, `tempo real`, `outra aba`, etc.) refletem corretamente as mutações de fixados (`pin`, `unpin`, `reorder`, `clear`) quando feitas em **duas abas simultâneas**, **sem recarregar nenhuma das abas**.

> Pré-requisito: estar logado com a mesma conta nas duas abas. Realtime habilitado em `user_pinned_searches` (já configurado).

## Setup

1. Abra a aplicação em **duas abas do mesmo navegador** (Aba A e Aba B), ambas autenticadas com o mesmo usuário.
2. Em ambas as abas: `Cmd/Ctrl + K` para abrir o Global Search.
3. Em ambas: vá até a seção **"Fixados"** (deve haver pelo menos 2 itens fixados; se não, fixe alguns na Aba A primeiro).
4. Localize o **SyncStatusBadge** (canto superior da seção Fixados). Estado inicial esperado em ambas: **"Sincronizado"** (ícone ✓ verde) com tooltip mostrando `· via servidor`.

---

## Cenário 1 — `pin` na Aba A propaga para Aba B

**Aba A:**
1. Digite uma busca (ex.: nome de colaborador) que retorne um resultado **ainda não fixado**.
2. Clique no ícone de pin (📌) do resultado.
3. **Esperado na Aba A:**
   - Badge pisca `Sincronizando…` (azul, ícone Cloud com pulse) por <500ms.
   - Volta para `Atualizado agora` (verde) com tooltip `via servidor`.
   - O item aparece imediatamente na seção Fixados.

**Aba B (NÃO recarregar, NÃO clicar em nada):**
4. Em até ~2s, o item recém-fixado deve aparecer na seção Fixados.
5. **Esperado na Aba B:**
   - Badge pisca `Sincronizando…` brevemente.
   - Volta para `Atualizado agora` com tooltip `via tempo real`.

✅ **Aprovado se:** ambas as abas mostram o mesmo item fixado, badge reflete a fonte (`servidor` na origem, `tempo real` na receptora), nenhuma aba foi recarregada.

---

## Cenário 2 — `unpin` na Aba B propaga para Aba A

**Aba B:**
1. Na seção Fixados, clique no botão **PinOff** de um item.
2. **Esperado na Aba B:**
   - Badge pisca `Sincronizando…` → `Atualizado agora · via servidor`.
   - Item desaparece da lista de fixados.
   - Toast aparece com botão "Desfazer".

**Aba A:**
3. Em até ~2s, o mesmo item desaparece da seção Fixados.
4. **Esperado na Aba A:**
   - Badge pisca `Sincronizando…` → `Atualizado agora · via tempo real`.

✅ **Aprovado se:** o item some das duas abas, badge da Aba A indica `via tempo real`, sem reload.

---

## Cenário 3 — `reorder` (Alt+↓) na Aba A propaga para Aba B

**Aba A:**
1. Use as setas para navegar até o **primeiro** item fixado (deve ficar destacado).
2. Pressione `Alt + ↓` para movê-lo para a posição 2.
3. **Esperado na Aba A:**
   - Badge: `Sincronizando…` → `Atualizado agora · via servidor`.
   - Anúncio SR: "{label} movido para posição 2 de N".
   - Ordem visual atualizada imediatamente.

**Aba B:**
4. Em até ~2s, a nova ordem deve ser refletida.
5. **Esperado na Aba B:**
   - Badge: `Sincronizando…` → `Atualizado agora · via tempo real`.
   - Itens reordenados na mesma sequência da Aba A.

✅ **Aprovado se:** ordem idêntica nas duas abas, badge da Aba B mostra `via tempo real`, sem reload.

---

## Cenário 4 — `clear` (limpar todos) na Aba A propaga para Aba B

**Aba A:**
1. Na seção Fixados, clique no botão **"Limpar todos"** (ou similar) e confirme.
2. **Esperado na Aba A:**
   - Badge: `Sincronizando…` → `Atualizado agora · via servidor`.
   - Seção Fixados desaparece (vazia).
   - Toast: "N fixados removidos — Desfazer".

**Aba B:**
3. Em até ~2s, a seção Fixados deve esvaziar.
4. **Esperado na Aba B:**
   - Badge: `Sincronizando…` → `Atualizado agora · via tempo real`.
   - Lista vazia, mesma da Aba A.

✅ **Aprovado se:** ambas abas vazias, badge da Aba B `via tempo real`, sem reload.

---

## Cenário 5 — Undo cross-tab

**Aba A:**
1. Após o `clear` do Cenário 4, clique em **"Desfazer"** no toast (dentro de 6s).
2. **Esperado na Aba A:**
   - Fixados retornam na ordem original.
   - Badge: `Sincronizando…` → `Atualizado agora · via servidor`.

**Aba B:**
3. Em até ~2s, os fixados retornam.
4. **Esperado na Aba B:**
   - Badge: `via tempo real`.

✅ **Aprovado se:** restauração completa nas duas abas via Realtime.

---

## Cenário 6 — Falha de rede (degradação para `local_only`)

**Aba A:**
1. Abra DevTools → Network → marque **Offline**.
2. Tente fixar um novo item.
3. **Esperado na Aba A:**
   - Item aparece localmente (UI otimista).
   - Badge: `Sincronizando…` → `Erro` (ícone ⚠ vermelho, tooltip "clique para tentar novamente") ou `Local apenas` (CloudOff amarelo) dependendo do tipo de falha.
4. Reabilite a rede (desmarque Offline).
5. Clique no badge `Erro` para retry (se exibido).
6. **Esperado:** badge volta para `Atualizado agora · via servidor`.

**Aba B (online o tempo todo):**
7. Após o retry da Aba A, deve receber a atualização via Realtime.
8. Badge: `via tempo real`.

✅ **Aprovado se:** Aba A se recupera sem reload, Aba B sincroniza via Realtime.

---

## Checklist final

- [ ] Cenário 1 (pin) — propagação A→B via Realtime
- [ ] Cenário 2 (unpin) — propagação B→A via Realtime
- [ ] Cenário 3 (reorder) — ordem idêntica nas duas abas
- [ ] Cenário 4 (clear) — limpeza propaga
- [ ] Cenário 5 (undo) — restauração propaga
- [ ] Cenário 6 (offline → online) — recuperação sem reload
- [ ] Em **nenhum** cenário foi necessário recarregar uma aba
- [ ] `lastSyncSource` corretamente exibe `via servidor` na origem e `via tempo real` na receptora
- [ ] Tooltip do badge sempre mostra "há Xs" coerente

## Notas de troubleshooting

- **Badge fica preso em `Sincronizando…` por >5s**: verifique conexão Realtime — abra console e procure por `pinned:<userId>` channel; pode estar com erro de subscribe.
- **Aba B não recebe atualização**: confirme que `user_pinned_searches` está em `supabase_realtime` publication. RLS bloqueando? Confirme `auth.uid() = user_id`.
- **Badge alterna `servidor` ↔ `tempo real` rapidamente**: o echo-guard de 1500ms (`ECHO_WINDOW_MS` em `serverSync.ts`) deveria suprimir isso. Se persistir, é regressão.
