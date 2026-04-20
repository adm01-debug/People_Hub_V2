

## Próxima etapa: anúncios de acessibilidade nos módulos críticos

Expandir o uso de `useAnnounce` para as ações principais dos módulos que ainda não verbalizam confirmação/erro a leitores de tela, espelhando o padrão já consolidado em `useFeedbacks` ("Feedback enviado") e `useNotifications` ("Nova notificação: ...").

### Módulos a cobrir

| Hook | Ação | Anúncio polite | Anúncio assertive (erro) |
|---|---|---|---|
| `useObjectiveMutations` | Criar objetivo | "Objetivo criado" | "Erro ao criar objetivo" |
| `useObjectiveMutations` | Atualizar progresso de KR | "Progresso atualizado" | "Erro ao atualizar progresso" |
| `useOneOnOneMutations` | Agendar 1:1 | "1:1 agendada" | "Erro ao agendar 1:1" |
| `useOneOnOneMutations` | Concluir 1:1 | "1:1 concluída" | — |
| `usePDIMutations` | Criar plano PDI | "Plano PDI criado" | "Erro ao criar plano" |
| `usePDIMutations` | Concluir ação PDI | "Ação concluída" | — |
| `useTrainings` | Inscrever em treinamento | "Inscrição realizada" | "Erro na inscrição" |
| `useTrainings` | Concluir treinamento | "Treinamento concluído" | — |
| `useEvaluationDetail` | Submeter avaliação | "Avaliação enviada" | "Erro ao enviar avaliação" |
| `useClimate` | Responder pesquisa de clima | "Resposta registrada" | "Erro ao registrar resposta" |

### Padrão de implementação (idêntico ao já usado)

Em cada hook listado:
1. Importar `useAnnounce` de `@/hooks/useAnnounce`.
2. Chamar `const announce = useAnnounce()` no topo.
3. Após cada `await supabase.…` bem-sucedido → `announce("<mensagem polite>")`.
4. Em `catch` ou ramo de erro com `toast.error` → `announce("<mensagem>", "assertive")`.

Sem mudança de assinatura, sem alteração de UI visual — apenas adição de chamadas a `announce`.

### Sem mudanças

- `LiveAnnouncer.tsx`, `useAnnounce.ts`, `live-announcer-context.ts` — infraestrutura já completa.
- Componentes de UI, formulários, schemas, RLS, migrações.
- Toasts visuais continuam funcionando como hoje (anúncio é complementar, não substitutivo).

### Validação

- Smoke test existente (`routes-smoke.test.tsx`) continua passando.
- Teste manual com VoiceOver/NVDA: cada ação acima deve ser verbalizada em até 1s após confirmação do servidor.
- Console limpo, sem warnings novos.

### Notas técnicas

- `useAnnounce` retorna no-op fora de `<LiveAnnouncer>`, então hooks usados em testes sem provider não quebram.
- Cooldown/dedup não é necessário aqui (ações são disparadas por gesto explícito do usuário, não por stream realtime).
- Mensagens em português, curtas (<40 chars), sem pontuação final para fluidez do TTS.

