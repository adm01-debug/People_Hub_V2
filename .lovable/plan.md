
User wants to: (1) promote `teste.qa@empresa.com` to admin role, (2) create sample evaluations so the test account sees data in /avaliacao tabs.

Need to check: cycle status enum, evaluation tabs structure to know what to seed.

Looking at `useEvaluations`: filters by `evaluator_id.eq.${user.id},evaluee_id.eq.${user.id}` — so we need evaluations where teste.qa is evaluator OR evaluee. Tabs likely: A Receber (where I'm evaluator, status pending/in_progress), Sobre Mim (where I'm evaluee), Histórico.

Need active cycle + evaluations covering: self, peer (Ana → teste.qa), manager (teste.qa → Carlos), one already submitted to populate "Histórico/Sobre Mim".

# Plano — Promover admin + Seed de Avaliações

## 1. Promover usuário a admin
Insert via tool:
```sql
INSERT INTO user_roles (user_id, role)
SELECT id, 'admin'::app_role FROM profiles WHERE email = 'teste.qa@empresa.com'
ON CONFLICT (user_id, role) DO NOTHING;
```

## 2. Garantir competências base
Inserir 5 competências (Comunicação, Liderança, Execução, Colaboração, Inovação) se ainda não existirem.

## 3. Criar ciclo ativo
1 ciclo "Avaliação Q1 2026" com `status='active'`, datas atuais.

## 4. Seed de avaliações para teste.qa
Com Ana e Carlos demo já existentes:
- **Autoavaliação** (teste.qa → teste.qa) — status `pending`
- **Avaliação como gestor** (teste.qa → Carlos) — status `pending`
- **Avaliação como gestor** (teste.qa → Ana) — status `in_progress` com 2 ratings parciais
- **Par avaliando teste.qa** (Ana → teste.qa) — status `submitted` com 5 ratings + overall_score + comentário (popula "Sobre Mim")
- **Par avaliando teste.qa** (Carlos → teste.qa) — status `submitted` com 5 ratings + overall_score (mais dados de histórico)

## 5. Validação
- `/avaliacao` mostra ciclo ativo
- Aparecem 3 avaliações pendentes/em andamento para responder
- Seção "Sobre mim" mostra 2 avaliações submetidas com nota geral
- Botão de admin (criar ciclo, gerenciar competências) fica visível após próximo refresh do perfil

## 6. Reload do perfil
Avisar usuário para recarregar a página (ou fazer logout/login) para que `useAuth` puxe o novo role admin.

## Arquivos
- Apenas inserts via tool (sem código novo)

## Próximas etapas
10 Dashboard real → 11 Notificações → 12 Polish → 13 Segurança final.
