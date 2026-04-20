

## Filtros na aba Auditoria de segurança

Adiciona filtros client-side ao `AuditLogTab` para refinar os 100 registros mais recentes por: ação, ator (email), intervalo de datas e usuário-alvo (UUID parcial). Tudo em memória — zero round-trips extras, resposta instantânea conforme o usuário digita/seleciona.

### Por que client-side

`useSecurityAuditLog` já carrega até 100 entradas via `select`. Filtrar em memória mantém a UX fluida e evita refetch a cada keystroke. Se o volume crescer (>1000), migramos para filtros server-side em iteração futura.

### Mudanças

#### 1. `src/components/audit/AuditLogTab.tsx` — adicionar barra de filtros

Acima da `<Table>`, novo bloco com 4 controles em grid responsivo (`grid gap-3 md:grid-cols-4`):

- **Ação** — `NativeSelect` com opções: `Todas` (default) + uma opção por chave de `ACTION_META` (`role_granted`, `role_revoked`, `feedback_deleted`, `profile_updated_by_other`).
- **Ator (email)** — `<Input>` text, filtra `actor_email` por `includes` case-insensitive. Placeholder: "Buscar por email do ator…".
- **Período** — dois `DatePicker` (de `@/components/ui/date-picker`) lado a lado: "De" e "Até". Comparação inclusiva por dia (normaliza `from` para 00:00:00 e `to` para 23:59:59 antes do `>=` / `<=` em `created_at`).
- **Usuário-alvo** — `<Input>` text, filtra `target_user_id` por `includes` case-insensitive (UUID parcial: prefixo, sufixo ou trecho do meio).

Botão **"Limpar filtros"** (`variant="ghost"`, `size="sm"`) à direita da grid, visível só quando algum filtro está ativo. Reseta tudo para o estado vazio.

Estado novo no componente:
```ts
const [actionFilter, setActionFilter] = useState<string>("all");
const [actorEmail, setActorEmail] = useState("");
const [dateFrom, setDateFrom] = useState<Date | undefined>();
const [dateTo, setDateTo] = useState<Date | undefined>();
const [targetUserId, setTargetUserId] = useState("");
```

Lista derivada via `useMemo`:
```ts
const filtered = useMemo(() => entries.filter(e => {
  if (actionFilter !== "all" && e.action !== actionFilter) return false;
  if (actorEmail && !(e.actor_email ?? "").toLowerCase().includes(actorEmail.toLowerCase())) return false;
  if (targetUserId && !(e.target_user_id ?? "").toLowerCase().includes(targetUserId.toLowerCase())) return false;
  if (dateFrom && new Date(e.created_at) < startOfDay(dateFrom)) return false;
  if (dateTo && new Date(e.created_at) > endOfDay(dateTo)) return false;
  return true;
}), [entries, actionFilter, actorEmail, targetUserId, dateFrom, dateTo]);
```

`startOfDay`/`endOfDay` de `date-fns`.

#### 2. Renderização

- Iterar `filtered` em vez de `entries` na `<TableBody>`.
- Empty state contextual: se `entries.length > 0 && filtered.length === 0`, mostrar `EmptyState` com título "Nenhum resultado para os filtros aplicados" e botão "Limpar filtros". Caso contrário, manter empty state atual ("Nenhum evento registrado").
- Pequeno indicador acima da tabela: `<p className="text-xs text-muted-foreground">{filtered.length} de {entries.length} registros</p>` quando filtros ativos.

#### 3. Acessibilidade

Cada campo recebe `<Label htmlFor=…>` associado. `DatePicker` já tem `aria-label` próprio.

### Não muda

- `useSecurityAuditLog` (hook permanece dumb, retorna 100 mais recentes).
- Schema, RLS, RPCs.
- `RateLimitHitsTab` (filtros são exclusivos da auditoria de segurança nesta iteração).
- Modal de detalhes existente.

### Validação

1. Abrir Configurações → Auditoria como admin.
2. Confirmar 4 entradas existentes (do teste anterior) aparecem.
3. Testar cada filtro isoladamente:
   - Ação = "Papel concedido" → 1 resultado.
   - Email do ator com texto inexistente → 0 resultados + empty state contextual.
   - Período de hoje → todos 4 (ou os de hoje).
   - Target UUID parcial `acf8a83f` → 3 resultados (Ana foi alvo de role_granted/revoked + profile_updated).
4. Combinar 2 filtros → interseção correta.
5. Botão "Limpar filtros" zera tudo e some.

