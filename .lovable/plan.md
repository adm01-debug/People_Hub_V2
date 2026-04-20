

## Padronização de datas em ObjectiveForm e KeyResultForm

### Auditoria

Reli ambos os arquivos. **Nenhum dos dois possui campos de data atualmente:**

| Form | Campos | Tipo |
|---|---|---|
| `ObjectiveForm` | título, descrição, escopo, **período**, time | `período` é `NativeSelect` com trimestres fixos ("Q1 2026"…) |
| `KeyResultForm` | título, métrica, início, meta | "início" e "meta" são valores numéricos do KR (`start_value`/`target_value`), **não datas** |

Não há `<input type="date">`, nem `format(..., "yyyy-MM-dd")`, nem `Date` em nenhum dos dois formulários.

### Caminhos possíveis

Como não há nada para "padronizar" no estado atual, há três interpretações possíveis do pedido. Preciso da sua escolha antes de mudar schema ou UI.

#### Opção A — Adicionar `start_date` e `end_date` ao Objetivo

Substitui (ou complementa) o `period` trimestral por um intervalo real de datas usando dois `DatePicker`s. Mais flexível, alinhado a OKRs modernos.

- Migration: adicionar `start_date date` e `end_date date` em `objectives` (nullable inicial p/ não quebrar registros).
- `ObjectiveForm`: dois `DatePicker`s lado a lado, com validação inline `end >= start` (mesmo padrão do PDI).
- `useObjectiveMutations.createObjective`: aceitar e gravar as novas colunas com `toLocalDateString`.
- `ObjectiveCard`: exibir o intervalo (badge "22/04 → 30/06").
- Decidir se `period` continua (string label) ou é derivado/removido.

#### Opção B — Adicionar `due_date` ao Key Result

KR ganha prazo individual (comum em OKRs trimestrais com checkpoints).

- Migration: `due_date date` em `key_results` (nullable).
- `KeyResultForm`: um `DatePicker` "Prazo" (opcional).
- `KRProgressDialog`/`ObjectiveCard`: mostrar prazo + alertar se vencido.

#### Opção C — Encerrar sem mudança

Confirmo o relatório acima e fecho a tarefa. Nenhum dos dois formulários tem campos de data hoje, então não há o que padronizar.

### Recomendação

**Opção A** é a mais alinhada ao escopo "OKRs" e ao trabalho recente (PDI ganhou range com validação). Já reusa o `DatePicker` corrigido + `toLocalDateString` + padrão de validação `end >= start`. Posso aplicar o mesmo guard de submit e mensagem inline.

Se aprovar A, executo:

1. Migration `objectives` + `start_date`/`end_date` (nullable).
2. `ObjectiveForm`: dois `DatePicker`s + `dateRangeInvalid` + mensagem `role="alert"`.
3. `useObjectiveMutations.createObjective`: serializar com `toLocalDateString`.
4. `ObjectiveCard`: exibir intervalo formatado em pt-BR.
5. Manter `period` como label complementar (não remover por ora — risco em filtros/gráficos da página Metas).

Me diga **A**, **B**, **C** ou uma combinação (ex.: A+B).

