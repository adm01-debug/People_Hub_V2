
User wants automatic seed data (feedbacks + OKRs) for their first account, using their own user_id. Best approach: a database trigger on first profile creation OR an edge function/RPC called from the client after signup. Trigger is cleanest — fires automatically, no client changes needed.

But: trigger needs to detect "first account". Simplest rule: when the new profile is the **only** profile (count = 1), seed data. Or: seed for every new user (more useful for testing). User said "assim que eu criar minha primeira conta" → only the first account.

Approach: extend `handle_new_user` (or add a new trigger) to:
1. Check if this is the first profile → if yes, seed.
2. Insert 3-4 example feedbacks (self-to-self since no other users exist) — actually problematic. Need at least 2 users for meaningful feedback. Alternative: create 2 fake "demo" profiles too, OR seed feedbacks where from_id=to_id=user (self-feedback as examples).

Better: seed 2 demo profiles (Ana Demo, Carlos Demo) + roles, then seed feedbacks between them and the user, and OKRs owned by the user.

# Plano — Seed automático ao criar a primeira conta

## Comportamento
Quando o **primeiro usuário** se cadastrar, o banco automaticamente popula:
- 2 perfis demo (Ana Silva, Carlos Mendes) com role colaborador
- 4 feedbacks de exemplo (mistura praise/constructive entre o usuário e os demos)
- 2 objetivos OKR do usuário com 2-3 key results cada (já com progresso parcial)

Para o 2º usuário em diante: nada é seedado (comportamento normal).

## Implementação

### Migration: nova função + trigger
```sql
CREATE FUNCTION seed_first_user_data() RETURNS trigger
-- só executa se count(profiles) = 1 (este é o primeiro)
-- insere 2 profiles demo via auth.users? NÃO — não dá pra criar auth users via SQL trigger
```

**Ajuste:** como não podemos criar `auth.users` via trigger, vamos criar os 2 demos como **profiles standalone** (sem auth user correspondente). Isso funciona porque `profiles.id` não tem FK para `auth.users` no schema atual — verifico que é o caso (sim, `profiles.id` é uuid sem FK declarada).

### O que o trigger faz (após `handle_new_user`)
1. Se `(SELECT count(*) FROM profiles) = 1` (acabou de inserir o 1º):
   - Insert 2 profiles demo com UUIDs gerados (Ana, Carlos)
   - Insert 4 feedbacks usando esses IDs + o do user
   - Insert 2 objectives (owner_id = novo user) + 5 key_results no total

### Trigger
`AFTER INSERT ON profiles FOR EACH ROW EXECUTE seed_first_user_data()`

## Observação
Como já existe a conta `teste.qa@empresa.com` criada anteriormente (1 profile no banco), você é o "primeiro usuário" atual. O seed vai disparar para ela retroativamente? **Não** — trigger só age em inserts futuros. Para popular a conta atual também, executo um `INSERT` único após criar o trigger, usando o user_id dela.

## Ordem
1. Migração: criar função + trigger
2. Insert manual: aplicar o seed para a conta `teste.qa@empresa.com` que já existe
3. Você verifica em `/feedback` e `/metas` que os dados aparecem
