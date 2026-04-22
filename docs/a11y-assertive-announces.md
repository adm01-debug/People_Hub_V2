# Padrão de announces assertivos em mutações (RH)

Guia de referência para qualquer hook de mutação no app de RH (PDI, OKR, 1:1, Treinamentos, Clima, Feedback etc.). O objetivo é garantir que toda ação do usuário que muda estado no backend seja anunciada de forma consistente para tecnologias assistivas (NVDA, JAWS, VoiceOver).

A referência canônica desta convenção é [`src/hooks/usePDIMutations.ts`](../src/hooks/usePDIMutations.ts). Novas mutações **devem** seguir o mesmo formato.

---

## 1. Hooks utilizados

Sempre dentro de um hook de mutação (nunca em componentes):

```ts
import { useAnnounceError, useAnnounceSuccess } from "@/hooks/useAnnounce";

const announceSuccess = useAnnounceSuccess();
const announceError = useAnnounceError();
```

- `announceSuccess(msg)` → fala em `role="alert"` (assertivo) **após delay de 120ms** (definido em `LiveAnnouncer`). O delay garante que leitores de tela como NVDA/JAWS percebam a mudança no nó live mesmo quando o toast também é renderizado no mesmo frame.
- `announceError(msg)` → fala em `role="alert"` (assertivo) **imediatamente** (sem delay). Erros têm prioridade.

> Não use `announce(msg, "polite")` para resultado de mutação — sucesso e erro de ação do usuário são sempre **assertivos**.

---

## 2. Convenção de mensagens

Formato: **"Entidade qualificada" + "particípio passado"**, em português, sem ponto final, na voz passiva impessoal.

| Operação | Sucesso | Erro |
|---|---|---|
| Criar | `"<Entidade> criada"` / `"criado"` | `"Erro ao criar <entidade>"` |
| Atualizar | `"<Entidade> atualizada"` | `"Erro ao atualizar <entidade>"` |
| Excluir | `"<Entidade> excluída"` | `"Erro ao excluir <entidade>"` |
| Concluir | `"<Entidade> concluída"` | `"Erro ao concluir <entidade>"` |
| Cancelar | `"<Entidade> cancelada"` | `"Erro ao cancelar <entidade>"` |

**Regras:**
1. Sempre qualifique a entidade com o módulo (`"Plano PDI"`, `"Ação do PDI"`, `"Reunião 1:1"`, `"Key Result"`, `"Objetivo"`). Evite termos genéricos como `"Item criado"` ou `"Ação concluída"` — eles são ambíguos quando o usuário tem múltiplas mutações em paralelo.
2. Use o gênero correto do substantivo (`Plano criado` vs `Ação criada`).
3. Mantenha as mensagens **curtas** (≤ 6 palavras). Detalhes ficam no toast.
4. **Toast e announce coexistem.** O toast é visual (Sonner / `useToast`); o announce é para AT. Ambos são chamados no mesmo handler.

### Exemplos canônicos (PDI)

```ts
// Sucesso
announceSuccess("Plano PDI criado");
announceSuccess("Plano PDI concluído");
announceSuccess("Plano PDI cancelado");
announceSuccess("Plano PDI excluído");
announceSuccess("Ação do PDI criada");
announceSuccess("Ação do PDI concluída");
announceSuccess("Ação do PDI excluída");

// Erro
announceError("Erro ao criar plano");
announceError("Erro ao excluir plano PDI");
announceError("Erro ao criar ação do PDI");
announceError("Erro ao excluir ação do PDI");
```

---

## 3. Quando anunciar

| Cenário | Anunciar? |
|---|---|
| Mutação bem-sucedida iniciada pelo usuário | **Sim**, `announceSuccess` |
| Mutação que falhou (qualquer `error` do Supabase) | **Sim**, `announceError` |
| Mutação silenciosa de manutenção (ex: marcar tópico como discutido) | Opcional — só se a mudança for perceptível visualmente e relevante |
| Mudança de estado vinda de realtime (outro usuário) | **Não** anuncie aqui — quem cuida disso é o subscriber central (ex: `usePDIList`, `useNotifications`) |
| Apenas mudança de filtro/UI local | **Não** |

> Mutadores **não** devem se inscrever em realtime. O hook de listagem central (`useXxxList`) já propaga a atualização para a UI.

---

## 4. Estrutura do handler

Padrão obrigatório:

```ts
const createSomething = useCallback(async (input: Input) => {
  if (!user) return false;

  const { error } = await supabase.from("table").insert({ ...input });

  if (error) {
    toast({ title: "Erro ao criar X", description: error.message, variant: "destructive" });
    announceError("Erro ao criar X");
    return false;
  }

  toast({ title: "X criado!", description: "..." });
  announceSuccess("X criado");
  return true;
}, [user, announceSuccess, announceError]);
```

Pontos importantes:
- `announceError` vem **depois** do toast de erro, no mesmo branch.
- `announceSuccess` vem **depois** do toast de sucesso, no branch feliz.
- Sempre inclua `announceSuccess`/`announceError` nas dependências do `useCallback`.
- Retorne `boolean` para que a UI saiba se deve fechar diálogos / resetar formulários.

---

## 5. Garantias de teste

Todo novo handler com announce deve ter cobertura em `src/test/regressions/`:

1. **Sucesso** — `role="alert"` recebe a mensagem esperada.
   Exemplos: `mutations-announce.test.tsx`, `pdi-update-plan-status-announce.test.tsx`.
2. **Erro** — quando o Supabase devolve `{ error }`, `role="alert"` recebe a mensagem de erro.
   Exemplo: `pdi-mutations-error-announce.test.tsx`.
3. **Delay** — para sucessos, `role="alert"` permanece vazio antes de ~120ms e é preenchido depois.
   Exemplo: `pdi-announce-delay.test.tsx`.

Use `LiveAnnouncer` real nos testes (não mockar) para validar a entrega ponta-a-ponta:

```tsx
import { LiveAnnouncer } from "@/components/a11y/LiveAnnouncer";

function Wrapper({ children }) {
  return (
    <QueryClientProvider client={qc}>
      <MemoryRouter>
        <LiveAnnouncer>{children}</LiveAnnouncer>
      </MemoryRouter>
    </QueryClientProvider>
  );
}
```

E aguarde a mensagem com `waitFor` (timeout ≥ 1000ms para acomodar o delay de 120ms + `requestAnimationFrame`):

```tsx
await waitFor(
  () => expect(screen.getByRole("alert")).toHaveTextContent("Ação do PDI criada"),
  { timeout: 1000 },
);
```

---

## 6. Checklist para code review

Ao revisar um novo hook de mutação, confirme:

- [ ] Importa `useAnnounceSuccess` e `useAnnounceError` (não `announce` cru).
- [ ] Toda mutação bem-sucedida chama `announceSuccess` com mensagem qualificada.
- [ ] Todo branch de erro chama `announceError`.
- [ ] Mensagens seguem o formato "Entidade qualificada + particípio".
- [ ] Sem realtime dentro do mutador.
- [ ] Testes de regressão para sucesso, erro e delay.
- [ ] Dependências do `useCallback` incluem os hooks de announce.
