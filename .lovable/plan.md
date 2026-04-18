
User wants seed data. This is a data insert task — not schema. I'll use INSERT statements via the insert tool. But I need real user IDs to attach feedbacks/PDIs/objectives to. Let me check what users exist.

Actually I can't query in plan mode — but I'll plan to query auth.users first, then seed. If no users, seed only global data (competencies, cycle, trainings, surveys) and leave user-scoped data (feedbacks, PDI, objectives) for after first signup.

# Plano — Popular banco com dados de exemplo

## O que vou inserir

**Sempre (dados globais)**
- **10 competências** padrão: Comunicação, Trabalho em Equipe, Orientação a Resultados, Liderança, Inovação, Adaptabilidade, Pensamento Analítico, Foco no Cliente, Gestão de Tempo, Aprendizado Contínuo (com categorias: Soft Skills / Liderança / Execução)
- **1 ciclo ativo** "Avaliação Q1 2026" (status `active`, datas atuais)
- **1 ciclo concluído** "Avaliação Q4 2025" para histórico
- **8 treinamentos** variados (cursos, trilhas, workshops) com títulos reais, durações, ratings e descrições — ex: "Liderança Situacional", "Comunicação Não-Violenta", "OKRs na Prática", "Feedback Eficaz", etc.
- **1 pesquisa de clima ativa** "Pulse Check Janeiro 2026" com 5 perguntas (eNPS + satisfação + escala 1-5)

**Condicional (se houver usuários cadastrados)**
- **Feedbacks** entre usuários existentes (mistura de tipos: praise/constructive/suggestion, públicos e privados)
- **Reactions** em alguns feedbacks
- **1 objetivo de empresa** + 3 KRs de exemplo
- **1 PDI** com 4 ações (2 concluídas, 2 pendentes) para o primeiro usuário
- **Inscrições em treinamentos** (uma concluída, outra em andamento)

## Como vou executar
1. Primeiro consulto `auth.users` e `profiles` para descobrir IDs disponíveis
2. Insiro os dados globais (competências, ciclos, treinamentos, pesquisa + perguntas)
3. Se houver ≥1 usuário: insiro feedbacks, objetivo+KRs, PDI+ações, inscrições usando esses IDs reais
4. Se houver ≥2 usuários: feedbacks entre eles ficam mais ricos

## Resultado esperado
Ao aprovar, todas as telas (Avaliação, Treinamentos, Clima, Feedback, Metas, PDI) deixam de aparecer vazias e mostram conteúdo realista para você navegar. Em seguida sigo com a Etapa 4 do plano "10/10".
