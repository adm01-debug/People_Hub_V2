# Plano de execução em 200 etapas: People Hub V2 (RH360)

| | |
|---|---|
| Sistema | People Hub V2 (RH360), repositório `adm01-debug/People_Hub_V2`, branch base `main` |
| Fonte do escopo | Auditoria de estado de 16/08/2026: `ESTADO_ATUAL.md` e `docs/estado/01` a `12`, mais o roteiro de Engajamento em `.lovable/plan.md` e as pendências declaradas em `docs/agentes/` e documentos soltos |
| HEAD auditado | `14ef1b9` (16/08/2026) |
| HEAD de hoje | `3314c61` (31/12/2026). De um para o outro mudaram 290 arquivos; cada item foi reconferido no código de hoje |
| Data do plano | 31/12/2026 |
| Itens extraídos da fonte | 549, além de 390 que a auditoria já dava como concluídos |
| Itens em aberto | 400 (384 com etapa de execução, 16 só com decisão do dono) |
| Itens excluídos | 149 (84 resolvidos na main depois da auditoria, 60 sem ação, 5 conferidos pelo planejador) |
| Etapas | 200, em 8 ondas, mais preparação e fechamento |
| Decisões do dono | 47 |
| Etapas de risco R3 | 64 (pedem aprovação humana registrada) |

**Não existe no repositório uma auditoria com o nome "planejado × não executado".** A fonte mais completa do que foi planejado e não entregue é a auditoria de estado acima, que já passou por três verificações adversariais (anexos 10, 11 e 12). O plano nasce só dela.

**O que não foi possível verificar:** o banco de produção nunca foi lido (nem pela auditoria, nem por este plano, por falta de acesso). Tudo que depende dele começa pelas leituras E003, E004 e E005. Não se sabe como as funções de servidor são publicadas. Conferido em 31/12/2026: checks da `main` verdes e produção do Vercel publicada no HEAD de hoje.

O plano está dividido em arquivos de até 20 KB por limite do conector de escrita: este índice, [DECISOES.md](DECISOES.md), a pasta [etapas/](etapas/), [matriz_rastreabilidade.md](matriz_rastreabilidade.md), [EXCLUIDOS.md](EXCLUIDOS.md), [CONCLUIDOS_NA_AUDITORIA.md](CONCLUIDOS_NA_AUDITORIA.md) e o rastreador [plano_200_etapas.csv](plano_200_etapas.csv).

## 1. Resumo para o dono

1. **Preparação (E001 a E005):** três leituras no banco de produção dizem se as telas de Clima e de Auditoria estão quebradas hoje ou se o banco diverge do repositório. Depende de você liberar acesso só de leitura (D01).
2. **Onda 1:** fecha um resíduo de migração que voltou ao repositório (D02, detalhe enviado em privado), devolve as permissões do banco, conserta o cadastro de objetivos para 2027 e faz o ponto avisar quando a batida falha.
3. **Onda 2:** tira das telas o que não é verdade (selos, metas fixas) e o erro que hoje aparece como zero ou lista vazia.
4. **Onda 3:** religa lembretes, alertas, webhooks e a API pública. Depende de você criar o segredo dos agendamentos (D03).
5. **Onda 4:** liga ou remove o que foi construído e não ligado (tradução, cancelamento de ausência, código sem uso).
6. **Onda 5:** faz o CI reprovar de verdade, testa permissão, reduz vulnerabilidades e endurece a publicação.
7. **Onda 6:** completa o roteiro de Engajamento (pilares, pergunta obrigatória, pré-visualização, tendência por fator).
8. **Onda 7:** cobre com testes os módulos de RH sem nenhum teste e entrega o registro do espelho de ponto, se você quiser (D33).
9. **Onda 8 e fechamento:** limpa resíduos do banco com sua aprovação, corrige a documentação que afirma o que não existe e mede de novo.
10. **De você:** 47 decisões em [DECISOES.md](DECISOES.md) e 64 etapas que só andam com o seu sim registrado.

## 2. Decisões pendentes

As 47 decisões estão em [DECISOES.md](DECISOES.md), cada uma com opções, recomendação, etapas bloqueadas e o que acontece sem resposta. As que mais destravam etapas:

| Decisão | Pergunta | Etapas bloqueadas | Recomendação |
|---|---|---|---|
| D03 | Lembretes e alertas automáticos (prazo de treinamento, 1:1, banco de horas, ponto, falha de tarefa) fazem parte do produto e podem ser religados em produção? | 6 | (A). Hoje o código existe e nada dispara, o pior dos dois mundos segundo a própria auditoria. |
| D01 | O agente pode ter acesso só de leitura ao banco de produção do People Hub? | 5 | (A). Nenhuma auditoria conseguiu ler este banco até hoje; é a pergunta que mais destrava etapas. |
| D19 | Do construtor de pesquisas ainda faltam: pergunta obrigatória, pré-visualização, arrastar e soltar, pergunta condicional e biblioteca de perguntas. Quais valem a pena? | 4 | (A). |
| D17 | De quem são a conta que recebe perfil de administrador automaticamente e a conta de teste criada em abril, e os dados de demonstração podem ser apagados? | 3 | (A). O detalhe do item DB-024 foi enviado a você em privado. |
| D11 | Podemos montar um banco descartável de teste dentro do CI para testar regras de acesso e funções do banco? | 3 | (A). |
| D02 | Autoriza tratar como incidente o resíduo de migração que voltou ao repositório depois da auditoria (itens AG-004, BE-020, DB-001)? | 3 | (A), antes de qualquer outra etapa. Detalhe técnico fora deste documento, enviado a você em privado. |

## 3. Regras globais de execução

Valem para todo executor. As restrições do dono (itens 9 a 12) prevalecem sobre o resto do plano.

1. Uma etapa por vez por agente. Antes de começar, marque no CSV `status = em andamento`, com agente e data/hora. Não pegue etapa já marcada.
2. Antes de começar, liste as PRs abertas. Se houver PR aberta tocando os mesmos arquivos, pare e reporte. Nunca escreva em branch de outro agente, nem para ajudar.
3. Branch nova a partir da `main` atualizada: `claude/<tipo>-E<NNN>-<slug>-<AAMMDD-HHMM>` (tipo = fix, feat, chore, infra, docs). Nunca commit na `main`.
4. Diff mínimo: só o que a etapa pede. Achou outro problema? Anote em "Achados fora de escopo" e não corrija.
5. Commits curtos em português com prefixo do tipo. PR com: etapa (`E<NNN>`), IDs da auditoria, o que mudou e o que foi verificado de verdade, com a evidência.
6. Risco R3 (migration, deleção de dado, regra de acesso, segredo, CI, infra, custo, arquitetura): abrir a PR e não mergear nem aplicar sem aprovação humana registrada (quem e quando).
7. Nunca afirme que testou ou validou o que não rodou. Sem verificação: `não verificado, motivo`.
8. Ao concluir: marque os checkboxes, anexe as evidências, atualize o CSV (`concluída`, `bloqueada, motivo` ou `revertida`) e a matriz de rastreabilidade.
9. Escrita no GitHub pelo conector GITHUB - MCP - FOREVER. Merge na `main` publica sozinho em produção no Vercel: depois do merge, confira a publicação e registre o id.
10. Banco: sempre migration nova e idempotente, nunca editar migration antiga. O dono aplica o SQL em produção; valide antes em Postgres descartável. Nunca use a lista das "38 funções" do anexo 10 como lista de remoção.
11. Segredos nunca entram em código, commit, PR ou documento. Este repositório é público: não descreva falha de segurança aberta além do que a auditoria já publica; cite o ID e peça o detalhe ao dono.
12. Etapa que muda comportamento só está concluída com PR mergeada, publicação confirmada e comportamento conferido no ambiente alvo.

Classes de risco: **R0** documentação ou remoção de código sem efeito em produção · **R1** tela ou lógica reversível · **R2** função de servidor, integração ou tarefa agendada · **R3** exige aprovação humana.

## 4. Mapa de ondas

| Fase | Objetivo | Etapas | Arquivos | R3 |
|---|---|---|---|---|
| Preparação | Saber em que pé estão a main, as PRs abertas e o banco de produção antes de mexer em qualquer coisa. | E001 a E005 (5) | [00-preparacao](etapas/00-preparacao.md) | 4 |
| Onda 1 | Fechar o que expõe o sistema e o que já quebra para o colaborador: acesso indevido, permissões do banco e telas que falham sem avisar. | E006 a E032 (27) | [01-onda-1-a](etapas/01-onda-1-a.md), [01-onda-1-b](etapas/01-onda-1-b.md), [01-onda-1-c](etapas/01-onda-1-c.md), [01-onda-1-d](etapas/01-onda-1-d.md) | 17 |
| Onda 2 | Tirar das telas a informação que não é verdadeira e o erro que hoje aparece como lista vazia ou zero. | E033 a E064 (32) | [02-onda-2-a](etapas/02-onda-2-a.md), [02-onda-2-b](etapas/02-onda-2-b.md), [02-onda-2-c](etapas/02-onda-2-c.md), [02-onda-2-d](etapas/02-onda-2-d.md) | 1 |
| Onda 3 | Religar o que deveria rodar sozinho: lembretes, alertas, webhooks, API pública e avisos do pulso. | E065 a E092 (28) | [03-onda-3-a](etapas/03-onda-3-a.md), [03-onda-3-b](etapas/03-onda-3-b.md), [03-onda-3-c](etapas/03-onda-3-c.md), [03-onda-3-d](etapas/03-onda-3-d.md) | 16 |
| Onda 4 | Decidir cada peça construída e não ligada: ligar as baratas, remover as sem uso. | E093 a E115 (23) | [04-onda-4-a](etapas/04-onda-4-a.md), [04-onda-4-b](etapas/04-onda-4-b.md), [04-onda-4-c](etapas/04-onda-4-c.md) | 0 |
| Onda 5 | Fazer os testes automáticos reprovarem de verdade, testar permissão, reduzir vulnerabilidades e endurecer a publicação. | E116 a E145 (30) | [05-onda-5-a](etapas/05-onda-5-a.md), [05-onda-5-b](etapas/05-onda-5-b.md), [05-onda-5-c](etapas/05-onda-5-c.md), [05-onda-5-d](etapas/05-onda-5-d.md) | 15 |
| Onda 6 | Completar o que falta do roteiro de Engajamento (Clima) já parcialmente entregue. | E146 a E159 (14) | [06-onda-6-a](etapas/06-onda-6-a.md), [06-onda-6-b](etapas/06-onda-6-b.md) | 5 |
| Onda 7 | Cobrir com testes os módulos de RH que hoje não têm nenhum e entregar o que depende de decisão do dono. | E160 a E176 (17) | [07-onda-7-a](etapas/07-onda-7-a.md), [07-onda-7-b](etapas/07-onda-7-b.md) | 1 |
| Onda 8 | Limpar resíduos do banco com aprovação e corrigir a documentação que afirma o que não existe. | E177 a E190 (14) | [08-onda-8-a](etapas/08-onda-8-a.md), [08-onda-8-b](etapas/08-onda-8-b.md) | 5 |
| Fechamento | Corrigir os documentos de estado, reconciliar o inventário e medir de novo só o que foi tocado. | E191 a E200 (10) | [09-fechamento-a](etapas/09-fechamento-a.md), [09-fechamento-b](etapas/09-fechamento-b.md) | 0 |

Cada onda só começa quando as dependências das ondas anteriores fecharam e termina numa etapa de verificação em produção. Dentro da onda, cada etapa declara com quais pode rodar em paralelo (não tocam os mesmos arquivos) e com quais é sequencial.

## 5. Dependências por onda

Setas dentro da onda. Dependência de etapa de outra onda aparece no campo "Onda / ordem" da própria etapa.

### Preparação

```mermaid
graph LR
  E001-->E002; E002-->E003; E002-->E004; E002-->E005
```

### Onda 1

```mermaid
graph LR
  E007-->E008; E007-->E009; E012-->E015; E013-->E015; E014-->E015; E015-->E016
  E017-->E018; E025-->E026; E027-->E028; E017-->E031; E019-->E031; E021-->E031
  E011-->E031; E015-->E032; E031-->E032; E006-->E032; E025-->E032; E018-->E032
  E024-->E032; E028-->E032; E008-->E032; E009-->E032
  E010; E020; E022; E023; E029; E030
```

### Onda 2

```mermaid
graph LR
  E038-->E039; E036-->E044; E047-->E048; E050-->E051; E058-->E060; E059-->E060
  E033-->E064; E034-->E064; E035-->E064; E036-->E064; E037-->E064; E042-->E064
  E057-->E064; E062-->E064
  E040; E041; E043; E045; E046; E049; E052; E053; E054; E055
  E056; E061; E063
```

### Onda 3

```mermaid
graph LR
  E065-->E074; E066-->E074; E067-->E074; E068-->E074; E069-->E074; E071-->E074
  E072-->E074; E073-->E074; E075-->E076; E065-->E076; E080-->E081; E075-->E090
  E082-->E091; E084-->E091; E081-->E091; E074-->E092; E076-->E092; E079-->E092
  E091-->E092; E078-->E092
  E070; E077; E083; E085; E086; E087; E088; E089
```

### Onda 4

```mermaid
graph LR
  E094-->E095; E110-->E111; E101-->E114; E093-->E115; E095-->E115; E101-->E115
  E100-->E115; E103-->E115; E111-->E115
  E096; E097; E098; E099; E102; E104; E105; E106; E107; E108
  E109; E112; E113
```

### Onda 5

```mermaid
graph LR
  E116-->E117; E117-->E118; E117-->E119; E121-->E122; E123-->E124; E124-->E125
  E116-->E126; E117-->E130; E130-->E131; E130-->E132; E133-->E134; E118-->E135
  E138-->E139; E142-->E144; E116-->E145; E118-->E145; E122-->E145; E124-->E145
  E131-->E145; E134-->E145; E138-->E145; E144-->E145
  E120; E127; E128; E129; E136; E137; E140; E141; E143
```

### Onda 6

```mermaid
graph LR
  E147-->E150; E151-->E152; E146-->E158; E147-->E158; E150-->E158; E151-->E158
  E158-->E159; E149-->E159; E152-->E159; E153-->E159
  E148; E154; E155; E156; E157
```

### Onda 7

```mermaid
graph LR
  E160-->E173; E161-->E173; E162-->E173; E163-->E173; E164-->E173; E165-->E173
  E166-->E173; E167-->E173; E168-->E173; E169-->E173; E170-->E173; E174-->E175
  E173-->E176; E171-->E176; E172-->E176; E175-->E176
```

### Onda 8

```mermaid
graph LR
  E185-->E189; E186-->E189; E187-->E189; E189-->E190; E177-->E190; E178-->E190
  E182-->E190
  E179; E180; E181; E183; E184; E188
```

### Fechamento

```mermaid
graph LR
  E191-->E197; E192-->E197; E194-->E197; E195-->E197; E197-->E198; E197-->E199
  E199-->E200; E198-->E200
  E193; E196
```

## 6. As 200 etapas

Cada etapa segue o mesmo formato: rastreio, ordem, objetivo de negócio, tipo, risco, decisão, contexto, escopo, arquivos, checklist binário, evidência, rollback.

| Arquivo | Etapas |
|---|---|
| [etapas/00-preparacao.md](etapas/00-preparacao.md) | E001 a E005 |
| [etapas/01-onda-1-a.md](etapas/01-onda-1-a.md) | E006 a E012 |
| [etapas/01-onda-1-b.md](etapas/01-onda-1-b.md) | E013 a E018 |
| [etapas/01-onda-1-c.md](etapas/01-onda-1-c.md) | E019 a E025 |
| [etapas/01-onda-1-d.md](etapas/01-onda-1-d.md) | E026 a E032 |
| [etapas/02-onda-2-a.md](etapas/02-onda-2-a.md) | E033 a E040 |
| [etapas/02-onda-2-b.md](etapas/02-onda-2-b.md) | E041 a E048 |
| [etapas/02-onda-2-c.md](etapas/02-onda-2-c.md) | E049 a E056 |
| [etapas/02-onda-2-d.md](etapas/02-onda-2-d.md) | E057 a E064 |
| [etapas/03-onda-3-a.md](etapas/03-onda-3-a.md) | E065 a E071 |
| [etapas/03-onda-3-b.md](etapas/03-onda-3-b.md) | E072 a E078 |
| [etapas/03-onda-3-c.md](etapas/03-onda-3-c.md) | E079 a E085 |
| [etapas/03-onda-3-d.md](etapas/03-onda-3-d.md) | E086 a E092 |
| [etapas/04-onda-4-a.md](etapas/04-onda-4-a.md) | E093 a E100 |
| [etapas/04-onda-4-b.md](etapas/04-onda-4-b.md) | E101 a E108 |
| [etapas/04-onda-4-c.md](etapas/04-onda-4-c.md) | E109 a E115 |
| [etapas/05-onda-5-a.md](etapas/05-onda-5-a.md) | E116 a E123 |
| [etapas/05-onda-5-b.md](etapas/05-onda-5-b.md) | E124 a E130 |
| [etapas/05-onda-5-c.md](etapas/05-onda-5-c.md) | E131 a E138 |
| [etapas/05-onda-5-d.md](etapas/05-onda-5-d.md) | E139 a E145 |
| [etapas/06-onda-6-a.md](etapas/06-onda-6-a.md) | E146 a E152 |
| [etapas/06-onda-6-b.md](etapas/06-onda-6-b.md) | E153 a E159 |
| [etapas/07-onda-7-a.md](etapas/07-onda-7-a.md) | E160 a E168 |
| [etapas/07-onda-7-b.md](etapas/07-onda-7-b.md) | E169 a E176 |
| [etapas/08-onda-8-a.md](etapas/08-onda-8-a.md) | E177 a E183 |
| [etapas/08-onda-8-b.md](etapas/08-onda-8-b.md) | E184 a E190 |
| [etapas/09-fechamento-a.md](etapas/09-fechamento-a.md) | E191 a E195 |
| [etapas/09-fechamento-b.md](etapas/09-fechamento-b.md) | E196 a E200 |

## 7. Matriz de rastreabilidade e excluídos

- [matriz_rastreabilidade.md](matriz_rastreabilidade.md): os 400 IDs em aberto, cada um com as etapas que o resolvem.
- [EXCLUIDOS.md](EXCLUIDOS.md): 84 resolvidos na main depois da auditoria, 60 sem ação e 5 conferidos pelo planejador.
- [CONCLUIDOS_NA_AUDITORIA.md](CONCLUIDOS_NA_AUDITORIA.md): os 390 itens que a auditoria já dava como concluídos.

## 8. Arquivos da fonte lidos por inteiro

| Arquivo | Bytes | Linhas |
|---|---|---|
| `ESTADO_ATUAL.md` | 33210 | 470 |
| `.lovable/plan.md` | 7388 | 69 |
| `docs/agentes/banco.md` | 7418 | 99 |
| `docs/agentes/contexto-ia.md` | 6245 | 101 |
| `docs/agentes/github-ci.md` | 8382 | 108 |
| `docs/agentes/lovable.md` | 3210 | 50 |
| `docs/agentes/mapa-repo.md` | 6346 | 77 |
| `docs/agentes/regras-dominio.md` | 6237 | 86 |
| `docs/agentes/vercel-deploy.md` | 3539 | 49 |
| `AGENTS.md` | 11142 | 135 |
| `README.md` | 6645 | 171 |
| `CHANGELOG.md` | 3662 | 69 |
| `docs/architecture.md` | 4187 | 64 |
| `docs/rpcs.md` | 1101 | 20 |
| `docs/slo.md` | 1616 | 37 |
| `docs/onboarding.md` | 1506 | 33 |
| `docs/runbook-restore.md` | 1405 | 27 |
| `docs/a11y-assertive-announces.md` | 6302 | 158 |
| `docs/qa-cmdk-sync-two-tabs.md` | 6261 | 146 |
| `docs/repro-radar-axes.md` | 3229 | 59 |
| `docs/adr/0001-feature-based-layout.md` | 1045 | 19 |
| `docs/adr/0002-tanstack-query-as-data-layer.md` | 891 | 18 |
| `docs/adr/0003-supabase-rpc-vs-direct-query.md` | 1097 | 21 |
| `docs/contexto/regras/manual/README.md` | 228 | 3 |
| `docs/contexto/regras/manual/TEMPLATE-regras-de-negocio.md` | 1085 | 27 |
| `reports/protected-routes-report.md` | 2028 | 39 |
| `reports/stderr-warnings-report.md` | 994 | 26 |
| `docs/estado/01-paginas-e-rotas.md` | 22859 | 144 |
| `docs/estado/05-ui-layout-e-infra-front.md` | 31783 | 479 |
| `docs/estado/02-hooks-e-logica.md` | 48167 | 442 |
| `docs/estado/06-lib-integracoes-e-config.md` | 33462 | 423 |
| `docs/estado/03-auditoria-ponto-relatorios.md` | 37119 | 293 |
| `docs/estado/04-componentes-de-negocio.md` | 35382 | 280 |
| `docs/estado/07-banco-de-dados-declarado.md` | 52209 | 589 |
| `docs/estado/11-verificacao-banco.md` | 8068 | 177 |
| `docs/estado/08-backend-ci-e-documentacao.md` | 37841 | 347 |
| `docs/estado/10-verificacao-codigo-morto.md` | 33346 | 682 |
| `docs/estado/09-testes.md` | 33217 | 547 |
| `docs/estado/12-lacunas-e-contradicoes.md` | 34947 | 246 |

## 9. Autoverificação do planejador

Rodada por script sobre os arquivos publicados (31/12/2026).

- [x] Li 100% dos arquivos da fonte (lista e tamanhos na seção 8)
- [x] Toda referência a arquivo ou linha veio da auditoria ou foi confirmada na main de hoje; o resto está marcado `⚠ confirmar`
- [x] Contagem de etapas = 200, numeração contínua
- [x] CSV com 200 linhas e mesmas etapas
- [x] Toda etapa tem ao menos um ID de origem
- [x] Todo ID citado existe no inventário e está em aberto
- [x] Zero ID em aberto fora da matriz (com etapa ou só decisão)
- [x] Todo ID excluído aparece no apêndice com motivo
- [x] Dependências sem ciclo; nenhuma etapa depende de etapa posterior
- [x] Etapas marcadas como paralelas não tocam os mesmos arquivos
- [x] Toda etapa R3 tem aprovação humana no checklist e rollback descrito (64 etapas R3)
- [x] Nenhum checklist subjetivo
- [x] Nenhuma etapa genérica
- [x] Toda etapa tem os 13 campos do formato e checklist
- [x] Toda etapa atualiza o inventário ou registra resultado
- [x] Cada decisão tem recomendação e lista de etapas bloqueadas (47 decisões)
- [x] Toda decisão citada em etapa existe e toda decisão é usada
- [x] Nenhum item abandonado (⬛) religado sem decisão do dono ou PR já aberta
- [x] Sem segredo, e-mail, identificador de projeto, nome do utilitário sensível nem travessão longo

## 10. Achados fora de escopo

Seção dos executores. Registre aqui, com data e etapa, o que encontrar fora do escopo. Não corrija.

| Data | Etapa | Achado | Onde |
|---|---|---|---|
| | | | |
