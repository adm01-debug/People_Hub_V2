

## QA manual — fluxo completo de pesquisa de clima

Validar criação de perguntas, ativação e resposta de uma pesquisa rascunho no preview.

### Roteiro

1. `navigate_to_sandbox` em `/clima`.
2. Aba **Pesquisas** → localizar a pesquisa rascunho recém-criada.
3. Clicar em **"Editar perguntas"** → `QuestionEditor` abre.
4. Adicionar 3 perguntas cobrindo os tipos disponíveis:
   - eNPS (0-10): "Em uma escala de 0 a 10, quanto você recomendaria a empresa?"
   - Escala (1-5): "Você se sente reconhecido pelo seu trabalho?"
   - Texto livre: "O que poderia melhorar no seu dia a dia?"
5. Fechar o editor → confirmar que o card mostra contagem de perguntas atualizada e a data de encerramento sem shift de fuso (validação cruzada da correção anterior).
6. Clicar em **"Ativar"** → status muda para `active`, badge atualiza.
7. Clicar em **"Responder"** → `SurveyResponseDialog` abre com as 3 perguntas.
8. Preencher: eNPS=9, escala=4, texto="Mais reconhecimento público".
9. Enviar → toast de sucesso, dialog fecha.
10. Verificar:
    - Aba **Visão Geral**: card eNPS atualiza, gráfico de pizza reflete 1 promotor.
    - Aba **Pesquisas**: botão "Responder" desaparece (já respondida) ou fica desabilitado conforme `hasAnswered`.
    - Aba **Comentários** (se admin): texto livre aparece sem identificação do usuário (anônima) ou com (não-anônima), conforme flag da pesquisa.

### Critérios de sucesso

- Perguntas persistem (realtime atualiza sem refresh).
- Ativação muda status visivelmente.
- Resposta grava sem erro RLS (payload respeita `is_anonymous`).
- Métricas (eNPS, satisfação, taxa de resposta) recalculam via RPC após insert.
- Data de encerramento exibe o dia correto (regressão da correção de fuso).

### Plano B

- Se não houver pesquisa rascunho, criar uma rápida via "Nova Pesquisa" com `end_date = +30 dias`.
- Se preview exigir login, parar e pedir credenciais.
- Se a conta de teste não for admin, "Editar perguntas" e "Ativar" não aparecem — reportar bloqueio e pedir conta admin.

### Limpeza

Encerrar a pesquisa pelo botão "Encerrar" (status `closed`) após validação para não poluir o ambiente. Não excluir — mantém histórico no `enpsHistory`.

### Não escopo

- Não testar fluxo anônimo vs identificado simultaneamente (uma pesquisa por vez).
- Não validar exportação de comentários.
- Não rodar suíte automatizada.

