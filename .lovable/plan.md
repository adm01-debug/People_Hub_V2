
User wants me to create a test account and verify that Avaliação, Treinamentos, and Clima pages show populated data. This is a testing task that requires:
1. Browser automation to create account & navigate
2. Possibly seeding data if missing
3. Reading DB to confirm what's there

Let me first check what data exists in the DB and what the pages render, then plan the verification.

In plan mode I can only read. I'll lay out the verification + any needed seeding as a plan.

Key concerns:
- A new account (colaborador role) won't have evaluations assigned to them — those need admin to create or seed
- Treinamentos page is currently mock (not connected to `trainings` table yet)
- Clima page is currently mock (not connected to `climate_surveys` yet)

So just creating an account won't show real data on Treinamentos/Clima — those modules aren't connected yet (Etapas 8 & 9 of the master plan). Need to be honest about that.

# Plano — Verificar dados nas telas Avaliação, Treinamentos e Clima

## Situação atual (verificada nos arquivos)

| Tela | Status de conexão ao banco |
|---|---|
| **Avaliação** | ✅ Conectada (Etapa 4) — usa `useEvaluations` |
| **Treinamentos** | ❌ Mock — ainda não conectada (Etapa 9 pendente) |
| **Clima** | ❌ Mock — ainda não conectada (Etapa 8 pendente) |

Criar conta nova só fará sentido para Avaliação. Treinamentos/Clima vão exibir os mesmos dados fake hardcoded nos arquivos `.tsx`, independente de login.

## O que vou fazer

### 1. Verificar o seed atual (read-only no banco)
- Quantos perfis seed existem (`profiles`)
- Quantos ciclos/competências/avaliações já estão criados
- Quantos trainings/climate_surveys já existem

### 2. Criar conta de teste via UI
- Navegar para `/auth`
- Cadastrar `teste.qa@empresa.com` / senha temporária
- Login automático após signup (auto-confirm está ligado no projeto)

### 3. Verificar tela Avaliação
- Como conta nova (sem avaliações atribuídas pelo admin), a tela deve mostrar:
  - Lista de ciclos visível (RLS permite a todos)
  - Tabs "Recebidas/Enviadas/Auto" vazias para o novo usuário
- Para validar com dados, fazer login com um usuário **seed que tem avaliações** (vou identificar via SQL) e abrir o formulário

### 4. Verificar Treinamentos e Clima
- Confirmar que renderizam os dados mock (cards de cursos, métricas eNPS, etc.)
- Sinalizar claramente: **estes dados são placeholders** — virão do banco nas Etapas 8 e 9

### 5. Relatório final
- Screenshots de cada tela
- Lista do que está real vs mock
- Recomendação: avançar para Etapa 8 (Clima) e 9 (Treinamentos) para conectar os 2 últimos módulos pendentes

## Observação importante
Se você quiser **dados reais visíveis** em Treinamentos e Clima agora, precisamos primeiro conectar esses módulos ao banco (Etapas 8 e 9). Posso fazer isso na sequência se aprovar.
