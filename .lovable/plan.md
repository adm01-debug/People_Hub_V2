

## Padronização de datas em EvaluationForm e TrainingForm

### Auditoria

| Form | Campos | Tipo |
|---|---|---|
| `EvaluationForm` | ratings (1–5), comentário por competência, comentário geral | Sem campos de data — datas (`submitted_at`, ciclo) são server-side ou já existem em `cycles` |
| `TrainingForm` | título, descrição, tipo, duração (horas), capa | Sem campos de data |

**Nenhum dos dois usa `<input type="date">` nem manipula `Date` em campos editáveis pelo usuário.** Os usos de `Date` no módulo Trainings estão em:
- `CertificateDialog`: formata `completed_at` (read-only, gerado pelo sistema).
- `TrainingsAnalytics`: agrega histórico (read-only).

### Caminhos possíveis

#### Opção A — Adicionar `due_date` opcional ao Treinamento

Permite definir prazo para conclusão de cada treinamento.

- Migration: `due_date date` em `trainings` (nullable).
- `TrainingForm`: `DatePicker` "Prazo (opcional)" + serialização com `toLocalDateString`.
- `TrainingCard`: badge "Prazo: 30/06" + alerta visual se vencido.
- `useTrainings`: aceitar e persistir o campo.

#### Opção B — Adicionar janela `start_date`/`end_date` ao Ciclo de Avaliação

Hoje `cycles` já tem `start_date`/`end_date` no schema, mas não há UI para criar/editar ciclos no app — apenas seed via SQL. Criar um `CycleForm` com dois `DatePicker`s + validação `end >= start` (mesmo padrão de PDI/Objectives).

- Novo componente `CycleForm` em `src/components/evaluation/`.
- Hook `useCycleMutations` (create/update).
- Página/seção em `Avaliacao.tsx` ou `Configuracoes.tsx` para listar e editar ciclos.
- Reusa `DatePicker` + `toLocalDateString` + `dateRangeInvalid`.

Escopo bem maior que A (envolve nova UI de gestão, não só padronização).

#### Opção C — Encerrar sem mudança

Confirmo o relatório e fecho a tarefa. `EvaluationForm` e `TrainingForm` não têm campos de data hoje.

### Recomendação

**Opção A** é compatível com o trabalho recente (PDI, Objectives ganharam range com validação) e tem escopo cirúrgico — uma migration nullable, um `DatePicker` opcional, um badge no card. Reusa toda a infraestrutura já corrigida (`DatePicker` com `pointer-events-auto`, `toLocalDateString`).

Se aprovar A, executo:

1. Migration `trainings` + `due_date date` (nullable).
2. `useTrainings`: incluir `due_date` no tipo `Training` e no `createTraining`/`updateTraining`.
3. `TrainingForm`: campo "Prazo (opcional)" com `DatePicker` + serialização local.
4. `TrainingCard`: badge formatado em pt-BR; cor `destructive` se `due_date < hoje` e não há `completed_at`.
5. `src/integrations/supabase/types.ts`: regenerado pela migration.

**Opção B** requer escopo separado — não é "padronização" e sim "criar UI nova". Recomendo abrir tarefa dedicada se houver demanda.

Me diga **A**, **B**, **C** ou combinação (ex.: A+B).

