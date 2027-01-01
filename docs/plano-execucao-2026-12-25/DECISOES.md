# Decisões pendentes do dono (D01 a D47)

> Parte do [plano de 200 etapas](PLANO_200_ETAPAS.md) do People Hub V2. Cada decisão destrava as etapas listadas. Responda pelo número e pela letra (ex.: "D07 A"). Sem resposta, vale a linha "Se não houver resposta".

## D01. O agente pode ter acesso só de leitura ao banco de produção do People Hub?

- **Itens afetados:** EA-074, AG-001, AG-012, DB-009, LB-002, EA-006, EA-092, VB-003, PR-026, HK-026, EA-016, EA-075, DB-008, BE-058, VM-020, BE-057, BE-059, AG-024, VM-013, DB-025, AG-009, DB-021, DB-022, DB-026, VB-001, DB-017
- **Opções:** (A) Sim: usuário somente leitura e o segredo de conexão no GitHub. Sem custo; abre as três leituras da Preparação e o retrato automático do banco. (B) Não: toda correção de banco segue às cegas, validada só em banco descartável; cerca de 60 etapas ficam sem conferência em produção.
- **Recomendação:** (A). Nenhuma auditoria conseguiu ler este banco até hoje; é a pergunta que mais destrava etapas.
- **Etapas bloqueadas:** E002, E003, E004, E005, E141
- **Se não houver resposta:** Executar só o que não toca o banco (telas, testes, documentos) e deixar as migrations preparadas em PR sem aplicar.

## D02. Autoriza tratar como incidente o resíduo de migração que voltou ao repositório depois da auditoria (itens AG-004, BE-020, DB-001)?

- **Itens afetados:** AG-004, BE-020, DB-001, AG-030
- **Opções:** (A) Sim, agora: você confere no painel, despublica, troca as credenciais de servidor e o agente remove o resíduo do repositório. Custo: cerca de 1 hora sua; risco de parada curta durante a troca. (B) Adiar: o risco continua aberto num repositório público.
- **Recomendação:** (A), antes de qualquer outra etapa. Detalhe técnico fora deste documento, enviado a você em privado.
- **Etapas bloqueadas:** E007, E008, E009
- **Se não houver resposta:** Nada é removido nem trocado; o item fica no topo de todo relatório até a resposta.

## D03. Lembretes e alertas automáticos (prazo de treinamento, 1:1, banco de horas, ponto, falha de tarefa) fazem parte do produto e podem ser religados em produção?

- **Itens afetados:** BE-059, DB-012, LC-006, EA-007, EA-008, EA-067, BE-001, VB-004, AG-005, EA-009, BE-011, VM-007, EA-010, BE-012, VM-008, EA-012, BE-017, VM-009, EA-011, EA-093, EA-075, DB-020
- **Opções:** (A) Sim: você cria o segredo dos agendamentos no cofre do banco e aprova a aplicação do lote. Colaboradores e gestores passam a receber os avisos. (B) Não: as funções de aviso são removidas e os documentos corrigidos; o sistema fica sem nenhum aviso automático.
- **Recomendação:** (A). Hoje o código existe e nada dispara, o pior dos dois mundos segundo a própria auditoria.
- **Etapas bloqueadas:** E065, E066, E067, E068, E073, E074
- **Se não houver resposta:** As migrations ficam prontas em PR, sem aplicar; nenhum aviso automático é entregue.

## D04. O alerta que avisa os administradores sobre muitas ações sensíveis em pouco tempo deve existir?

- **Itens afetados:** EA-011, BE-014
- **Opções:** (A) Sim: agendar a verificação periódica (sem custo novo). (B) Não: remover a função e a menção nos documentos.
- **Recomendação:** (A). A função já está corrigida e é barata de ligar.
- **Etapas bloqueadas:** E069
- **Se não houver resposta:** Fica como está (sem agendamento) e a etapa permanece bloqueada.

## D05. O sistema deve mandar e-mail (lembretes, convites), além das notificações internas?

- **Itens afetados:** EA-013, BE-019, VM-010
- **Opções:** (A) Agora não: remover a função de e-mail que ninguém chama e corrigir os documentos. Sem custo. (B) Sim: escolher quais eventos geram e-mail; exige nova especificação e tem custo do provedor de envio.
- **Recomendação:** (A). Volta-se ao assunto quando houver um evento definido.
- **Etapas bloqueadas:** E077
- **Se não houver resposta:** Não remover nada; a função permanece sem uso e o item fica aberto.

## D06. Algum sistema externo precisa ser avisado por webhook quando algo muda no People Hub? Quais eventos?

- **Itens afetados:** EA-014, EA-069, VM-011
- **Opções:** (A) Aprovar a fila como proposta na PR #81 (cadastro de colaborador) e acrescentar eventos depois, um a um. (B) Não há integração prevista: fechar a PR #81 e esconder a aba de webhooks.
- **Recomendação:** (A), se houver ao menos um sistema consumidor; senão (B).
- **Etapas bloqueadas:** E075, E076
- **Se não houver resposta:** A PR #81 fica aberta sem merge e as etapas de webhook bloqueadas.

## D07. O People Hub precisa funcionar em outro idioma além do português?

- **Itens afetados:** EA-061, UI-010, HK-014, LC-019
- **Opções:** (A) Não: remover a camada de tradução sem uso (menos duas consultas a cada carregamento) e fechar a PR #87. (B) Sim: aprovar a PR #87 (só o menu) e planejar a tradução das demais telas, que é trabalho grande.
- **Recomendação:** (A).
- **Etapas bloqueadas:** E101
- **Se não houver resposta:** Não mexer; a PR #87 fica aberta e o item segue como órfão.

## D08. O colaborador deve poder desligar tipos de notificação nas Configurações?

- **Itens afetados:** UI-011
- **Opções:** (A) Agora não: os botões atuais, que não gravam nada, ficam desabilitados com aviso. (B) Sim: criar o armazenamento das preferências e fazer cada envio respeitá-las (banco e funções; esforço médio).
- **Recomendação:** (A) agora; (B) só depois de a Onda 3 religar os avisos.
- **Etapas bloqueadas:** E056
- **Se não houver resposta:** Executar (A): tira da tela uma promessa que não é cumprida.

## D09. O segundo fator de login (MFA) deve ser obrigatório para quais papéis, e qual a regra mínima de senha?

- **Itens afetados:** UI-012, LC-012
- **Opções:** (A) Exigir o código de quem ativou e tornar obrigatório para administradores e RH. (B) Manter opcional para todos, só pedindo o código de quem ativou.
- **Recomendação:** (A). Administradores veem dado pessoal e salarial de todos.
- **Etapas bloqueadas:** E024
- **Se não houver resposta:** Executar só o mínimo: pedir o código de quem já ativou e permitir desativar.

## D10. O arquivo de ambiente com o endereço do banco de produção continua versionado no repositório?

- **Itens afetados:** EA-053, LB-001, BE-023, AG-003, EA-089
- **Opções:** (A) Manter, enquanto o Lovable publicar lendo esse arquivo; só o teste deixa de usar produção. (B) Mover as três configurações para as variáveis do provedor de publicação e tirar o arquivo do repositório; muda a forma de publicar.
- **Recomendação:** (A) agora. O conteúdo são nomes públicos por construção; (B) só com confirmação de como o Lovable recebe as variáveis.
- **Etapas bloqueadas:** E128
- **Se não houver resposta:** Executar (A).

## D11. Podemos montar um banco descartável de teste dentro do CI para testar regras de acesso e funções do banco?

- **Itens afetados:** AG-002, TS-013, TS-038, EA-077
- **Opções:** (A) Sim, Postgres descartável no próprio CI: sem projeto novo, sem custo, alguns minutos a mais por execução. (B) Projeto Supabase separado de teste: mais fiel, com custo mensal e segredos novos.
- **Recomendação:** (A).
- **Etapas bloqueadas:** E130, E131, E132
- **Se não houver resposta:** Os testes de permissão ficam só documentados como lacuna; as etapas correspondentes permanecem bloqueadas.

## D12. A meta de 70% de cobertura de testes é regra que barra entrega ou intenção?

- **Itens afetados:** EA-041, BE-045, AG-038
- **Opções:** (A) Regra: medir a cobertura de hoje e travar o CI nesse piso (não deixa cair). (B) Intenção: marcar a meta como aspiracional no documento.
- **Recomendação:** (A) com o piso medido, não com 70% de saída.
- **Etapas bloqueadas:** E122
- **Se não houver resposta:** Executar (B): só corrige o documento.

## D13. PR com vulnerabilidade crítica ou alta em dependência de produção deve ser barrada?

- **Itens afetados:** EA-042, BE-046
- **Opções:** (A) Sim, depois de zerar as atuais; até lá, verificação semanal só informativa. (B) Não barrar; manter só o relatório semanal.
- **Recomendação:** (A).
- **Etapas bloqueadas:** E125
- **Se não houver resposta:** Executar a verificação informativa, sem barrar.

## D14. O GitHub deve impedir merge na main quando os testes automáticos falham?

- **Itens afetados:** AG-015
- **Opções:** (A) Sim: tornar obrigatórios os checks que já estão estáveis. Sem custo; às vezes atrasa um merge. (B) Não: continua possível mergear com teste vermelho.
- **Recomendação:** (A).
- **Etapas bloqueadas:** E126
- **Se não houver resposta:** Fica como está.

## D15. O repositório do People Hub deve ser público ou privado?

- **Itens afetados:** AG-013
- **Opções:** (A) Privado: esconde histórico e estrutura de um sistema de RH. Verificar o efeito no limite de minutos de CI da conta. (B) Público, como está: exige que nada sensível entre no histórico, o que já falhou uma vez.
- **Recomendação:** (A), depois da etapa de troca de credenciais. Três guias internos já afirmam que ele é privado.
- **Etapas bloqueadas:** E127
- **Se não houver resposta:** Fica público; os guias são corrigidos para dizer isso.

## D16. Guardar currículos de candidatos e documentos da empresa faz parte do produto?

- **Itens afetados:** EA-046, VB-001, LC-010, LC-035
- **Opções:** (A) Não: remover as regras de armazenamento que protegem espaços que nenhuma tela usa. (B) Sim: manter as regras e planejar as telas de envio (especificação nova).
- **Recomendação:** (A).
- **Etapas bloqueadas:** E185
- **Se não houver resposta:** Não remover; o item fica aberto.

## D17. De quem são a conta que recebe perfil de administrador automaticamente e a conta de teste criada em abril, e os dados de demonstração podem ser apagados?

- **Itens afetados:** DB-024, EA-059, DB-018, DB-017
- **Opções:** (A) Confirmar o dono de cada conta, trocar a senha ou desativar a de teste, e apagar os dados de demonstração se existirem em produção. (B) Manter as contas como estão e só documentar.
- **Recomendação:** (A). O detalhe do item DB-024 foi enviado a você em privado.
- **Etapas bloqueadas:** E010, E011, E016
- **Se não houver resposta:** Nada é alterado; as três etapas ficam bloqueadas e destacadas no relatório.

## D18. Todo colaborador logado pode ler listas inteiras como patrimônio, extrato de pontos e resultados agregados de engajamento? As vagas publicadas ficam visíveis sem login?

- **Itens afetados:** DB-004, DB-006, DB-007
- **Opções:** (A) Restringir: cada um vê o seu, gestor vê o time, RH vê tudo; vagas só com login. (B) Manter aberto, como está.
- **Recomendação:** (A) nas tabelas que você apontar; catálogos sem dado pessoal ficam abertos.
- **Etapas bloqueadas:** E021, E187
- **Se não houver resposta:** Nada muda; os itens ficam registrados como risco aceito pendente.

## D19. Do construtor de pesquisas ainda faltam: pergunta obrigatória, pré-visualização, arrastar e soltar, pergunta condicional e biblioteca de perguntas. Quais valem a pena?

- **Itens afetados:** RM-013, RM-011, RM-009, RM-010, RM-012, RM-014, RM-017, CN-015
- **Opções:** (A) Fazer agora as duas baratas (obrigatória e pré-visualização) e adiar as outras três. (B) Fazer as cinco (três delas exigem mudança de banco e são esforço grande).
- **Recomendação:** (A).
- **Etapas bloqueadas:** E151, E152, E153, E195
- **Se não houver resposta:** Nenhuma das cinco é construída; o estado fica registrado no roteiro.

## D20. Quais são os 10 pilares e fatores de Clima da Promo Brindes?

- **Itens afetados:** RM-003, RM-002
- **Opções:** (A) Aprovar a lista padrão que o agente propõe, com ajustes seus. (B) Enviar a lista própria da empresa.
- **Recomendação:** (A), para a aba Pilares deixar de ficar vazia.
- **Etapas bloqueadas:** E147
- **Se não houver resposta:** Sem carga: Pilares, fator na pergunta e planos por fator continuam vazios.

## D21. Comparar o clima por tempo de casa é necessário? Exige cadastrar a data de admissão de cada pessoa.

- **Itens afetados:** RM-010, RM-012, RM-014, RM-017, CN-015
- **Opções:** (A) Não agora. (B) Sim: campo novo no perfil, tela de cadastro e nova dimensão na comparação.
- **Recomendação:** (A).
- **Etapas bloqueadas:** E195
- **Se não houver resposta:** Não fazer.

## D22. Gestor pode ler e moderar o canal de opiniões, ou só RH e administradores?

- **Itens afetados:** RM-021
- **Opções:** (A) Só RH e administradores: protege melhor o anonimato em times pequenos. (B) Gestor também lê as opiniões do próprio time.
- **Recomendação:** (A).
- **Etapas bloqueadas:** E017
- **Se não houver resposta:** A correção do papel é feita com (A).

## D23. O resumo mensal de engajamento por IA deve ser gerado sozinho todo mês ou só quando o RH clicar?

- **Itens afetados:** RM-025, CN-012, RM-023
- **Opções:** (A) Só no clique: sem custo recorrente. (B) Automático mensal: custo de IA por geração, todo mês, por time.
- **Recomendação:** (A).
- **Etapas bloqueadas:** E083
- **Se não houver resposta:** Executar (A).

## D24. O indicador de risco de desengajamento deve considerar pedidos de demissão e desligamentos?

- **Itens afetados:** RM-026
- **Opções:** (A) Não: manter a fórmula e corrigir o texto que promete mais do que calcula. (B) Sim: exige registrar desligamentos no sistema.
- **Recomendação:** (A).
- **Etapas bloqueadas:** E154
- **Resposta:** (A) aplicada por default em 2027-01-01, sem resposta do dono (ver "Se n?o houver resposta"). Executada na E154, PR #188.
- **Se não houver resposta:** Executar (A).

## D25. Qual paleta e tipografia usar no refino visual de Clima e People Analytics?

- **Itens afetados:** RM-033, RM-031, RM-032, CN-013
- **Opções:** (A) Manter a atual e só levar ao People Analytics o padrão já entregue em Clima. (B) Escolher nova paleta entre opções que o agente apresenta.
- **Recomendação:** (A).
- **Etapas bloqueadas:** E156
- **Se não houver resposta:** A etapa de People Analytics fica bloqueada.

## D26. O plano de Engajamento guardado no Lovable ainda é a referência do produto?

- **Itens afetados:** RM-036, CN-007, EA-096, RM-034, CN-008, CN-009
- **Opções:** (A) Não: o estado real passa a ser o documento de estado do repositório. (B) Sim: você pede a atualização do plano pelo Lovable.
- **Recomendação:** (A).
- **Etapas bloqueadas:** E183
- **Se não houver resposta:** Registrar o estado real no repositório, sem tocar no plano do Lovable.

## D27. A tela de demonstração usada para testar leitor de tela deve continuar aberta a qualquer usuário logado?

- **Itens afetados:** PR-010, UI-021
- **Opções:** (A) Não: disponível só em ambiente de desenvolvimento. (B) Manter, restrita a administradores.
- **Recomendação:** (A).
- **Etapas bloqueadas:** E029
- **Se não houver resposta:** Executar (A).

## D28. O administrador deve poder reenviar na hora os alertas de prazo de treinamento?

- **Itens afetados:** PR-022, BE-016
- **Opções:** (A) Sim: manter o botão, com confirmação, e consertar a função que hoje recusa o pedido. (B) Não: tirar o botão.
- **Recomendação:** (A).
- **Etapas bloqueadas:** E063, E078
- **Se não houver resposta:** O botão ganha confirmação; a função continua recusando até a decisão.

## D29. O colaborador deve poder cancelar sozinho um pedido de ausência ainda não aprovado?

- **Itens afetados:** HK-016
- **Opções:** (A) Sim: a regra já existe no banco, falta a tela. (B) Não: remover a regra sem uso.
- **Recomendação:** (A).
- **Etapas bloqueadas:** E100
- **Se não houver resposta:** Fica como está.

## D30. O certificado de treinamento precisa de link permanente e de página pública de verificação?

- **Itens afetados:** CN-003, HK-020
- **Opções:** (A) Não: basta gerar o PDF na hora; o rótulo deixa de dizer 'verificação'. (B) Sim: página pública e registro (banco e rota nova, esforço grande).
- **Recomendação:** (A).
- **Etapas bloqueadas:** E054
- **Se não houver resposta:** Executar (A).

## D31. A empresa precisa de escala de avaliação diferente de 1 a 5?

- **Itens afetados:** CN-004
- **Opções:** (A) Não: esconder a configuração de escala, que hoje é gravada e ignorada. (B) Sim: adaptar formulário e relatórios à escala configurada (esforço médio).
- **Recomendação:** (A).
- **Etapas bloqueadas:** E055
- **Se não houver resposta:** Executar (A).

## D32. Existe regra para os pontos de reconhecimento (quanto cada pessoa pode dar)?

- **Itens afetados:** RM-010, RM-012, RM-014, RM-017, CN-015
- **Opções:** (A) Não: nada muda. (B) Sim: informar a regra para virar configuração validada no banco.
- **Recomendação:** (A).
- **Etapas bloqueadas:** E195
- **Se não houver resposta:** Nada muda.

## D33. O espelho de ponto assinado precisa ficar registrado no sistema (quem emitiu, quando, de qual período)?

- **Itens afetados:** AP-030
- **Opções:** (A) Sim: dá lastro para conferência posterior; exige tabela nova e regra de acesso. (B) Não: o arquivo emitido continua sendo a única prova.
- **Recomendação:** (A), depois das Ondas 1 a 5.
- **Etapas bloqueadas:** E174, E175
- **Se não houver resposta:** As duas etapas do espelho ficam bloqueadas.

## D34. A análise de IA do ponto deve ter período selecionável e histórico guardado?

- **Itens afetados:** AP-025, AP-024
- **Opções:** (A) Não: só reaproveitar a última análise durante a sessão. (B) Sim: seletor de período e histórico por colaborador (banco).
- **Recomendação:** (A).
- **Etapas bloqueadas:** E089
- **Se não houver resposta:** Executar (A).

## D35. Indicadores de telas administrativas calculados no navegador (médias, p95, limiares fixos) precisam ir para o banco?

- **Itens afetados:** AP-002, AP-003, AP-017, AP-038, AP-033, VM-017, TS-029, LB-017, AP-006, AP-008, AP-012
- **Opções:** (A) Não: aceitar como estão e registrar a decisão. (B) Sim: criar consultas agregadas no banco (várias migrations).
- **Recomendação:** (A). São telas de administrador, com recorte filtrado na própria tela.
- **Etapas bloqueadas:** E194
- **Se não houver resposta:** Registrar como aceito.

## D36. Controle de turnos e escalas e onboarding de novos colaboradores fazem parte do que o sistema deve entregar?

- **Itens afetados:** EA-079, VM-015, VM-016, DB-022, AP-002, AP-003, AP-017, AP-038, AP-033, VM-017, TS-029, LB-017, AP-006, AP-008, AP-012
- **Opções:** (A) Não agora: remover a função de turnos sem uso e registrar o onboarding como módulo não entregue (as tabelas ficam). (B) Sim: especificar as telas (trabalho novo).
- **Recomendação:** (A).
- **Etapas bloqueadas:** E186, E194
- **Se não houver resposta:** Nada é removido.

## D37. O sistema continua hospedado no Vercel? A proteção contra embutir o site em outra página e a política de segurança precisam ser configuradas no host.

- **Itens afetados:** LC-003, EA-063, LB-019, LC-017
- **Opções:** (A) Sim: acrescentar o arquivo de cabeçalhos do host. (B) Vai mudar de host: adiar até a mudança.
- **Recomendação:** (A).
- **Etapas bloqueadas:** E138, E139
- **Se não houver resposta:** Fica como está.

## D38. Por qual endereço os colaboradores acessam o People Hub, e autoriza remover do Vercel as credenciais de servidor que o site não usa?

- **Itens afetados:** AG-004, AG-030, AG-029
- **Opções:** (A) Domínio próprio da empresa e remoção das credenciais sem uso. (B) Manter as URLs atuais do Vercel.
- **Recomendação:** (A).
- **Etapas bloqueadas:** E009, E142
- **Se não houver resposta:** Nada muda; o item de credenciais fica junto do incidente D02.

## D39. Quer acompanhar disponibilidade e tempo de resposta como meta formal?

- **Itens afetados:** AG-037, BE-047, LC-005, EA-052
- **Opções:** (A) Não agora: marcar as metas como não medidas no documento. (B) Sim: escolher a ferramenta de monitoramento (custo novo).
- **Recomendação:** (A).
- **Etapas bloqueadas:** E179
- **Se não houver resposta:** Executar (A).

## D40. Pode confirmar no painel se há backup diário e recuperação por horário, e quer um teste real de recuperação?

- **Itens afetados:** AG-043, AG-045, AG-044
- **Opções:** (A) Confirmar o backup agora e fazer o teste de recuperação num banco de teste depois. (B) Só confirmar o backup e retirar a exigência de simulação do runbook.
- **Recomendação:** (A).
- **Etapas bloqueadas:** E143
- **Se não houver resposta:** O runbook passa a dizer 'não conferido'.

## D41. Quem na Promo Brindes valida as regras de negócio do RH (papéis, banco de horas, prazos)?

- **Itens afetados:** AG-048
- **Opções:** (A) Indicar uma pessoa: o agente rascunha a partir do código e ela valida. (B) Ninguém agora: o documento de regras fica vazio.
- **Recomendação:** (A).
- **Etapas bloqueadas:** E184
- **Se não houver resposta:** O rascunho é feito e fica marcado como não validado.

## D42. Qual é o endereço do projeto no Lovable para o README?

- **Itens afetados:** EA-043, BE-042, AG-022, AG-033, AG-034, BE-044
- **Opções:** (A) Informar o link. (B) O projeto não é mais editado pelo Lovable: tirar os três trechos.
- **Recomendação:** Depende do uso real; se o Lovable ainda edita, (A).
- **Etapas bloqueadas:** E180
- **Se não houver resposta:** Os trechos com o marcador genérico são removidos.

## D43. Vale acrescentar ao CI uma checagem de contraste de cor em navegador real?

- **Itens afetados:** AP-002, AP-003, AP-017, AP-038, AP-033, VM-017, TS-029, LB-017, AP-006, AP-008, AP-012
- **Opções:** (A) Não agora: registrar a limitação. (B) Sim: job novo e dependência nova, CI mais lento.
- **Recomendação:** (A).
- **Etapas bloqueadas:** E194
- **Se não houver resposta:** Registrar a limitação.

## D44. Os testes das funções de servidor podem rodar no CI sem a chave mestra do banco?

- **Itens afetados:** EA-027, BE-006, TS-031, AG-019
- **Opções:** (A) Sim: rodar só os que não precisam de segredo. (B) Criar projeto de teste com segredo próprio para rodar todos.
- **Recomendação:** (A).
- **Etapas bloqueadas:** E118
- **Se não houver resposta:** Executar (A).

## D45. A manutenção semanal de estatísticas do banco, que a documentação anuncia e nunca foi agendada, deve existir?

- **Itens afetados:** BE-008, EA-039, VM-013, AP-005
- **Opções:** (A) Sim: agendar (sem custo). (B) Não: corrigir o documento e o cartão que a monitora.
- **Recomendação:** (A).
- **Etapas bloqueadas:** E072
- **Se não houver resposta:** Só o documento é corrigido.

## D46. Quer um verificador de código morto (exports e arquivos sem uso) no CI?

- **Itens afetados:** AP-002, AP-003, AP-017, AP-038, AP-033, VM-017, TS-029, LB-017, AP-006, AP-008, AP-012
- **Opções:** (A) Não agora: a limpeza manual deste plano basta. (B) Sim: ferramenta nova no pipeline.
- **Recomendação:** (A).
- **Etapas bloqueadas:** E194
- **Se não houver resposta:** Não fazer.

## D47. O histórico de mudanças (CHANGELOG) deve ser mantido à mão ou o histórico oficial são as PRs?

- **Itens afetados:** EA-043, BE-042, AG-022, AG-033, AG-034, BE-044
- **Opções:** (A) As PRs são o histórico; o arquivo passa a dizer isso. (B) Manter à mão, com corte de versão.
- **Recomendação:** (A).
- **Etapas bloqueadas:** E180
- **Se não houver resposta:** Executar (A).
