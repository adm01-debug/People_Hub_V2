# Vercel e deploy — referência para agentes

Ler quando for confirmar um deploy, mexer em env vars do Vercel, domínio ou entender o que vai a produção.

| O que | Valor |
|---|---|
| Projeto | `people-hub-v2` (`prj_SPhunt07xaRv0zu7vfvTPrSVShWG`) |
| Team | `juca1` (`team_QyN41X0q8hrqhW80AwokbFLv`) |
| Framework / Node | Vite · Node `24.x` (não há `vercel.json` no repo: build é o padrão do framework, `npm`/`bun` conforme detecção) |
| Domínios | `people-hub-v2.vercel.app` · `people-hub-v2-juca1.vercel.app` · `people-hub-v2-git-main-juca1.vercel.app` (é também o `homepage` do repo no GitHub) |
| Proteção | **SSO ligado** (`ssoProtection: all_except_custom_domains`) — abrir a URL sem estar logado na Vercel dá tela de login, não é bug do app |
| MCP | ferramentas `mcp__Vercel__*` — escrita = ação de produção |

## Deploy

> ⚠️ **VERCEL PAUSADO (por contenção de gastos).** O projeto foi pausado pelo dono em
> dezembro/2026. Enquanto estiver pausado: **não há deploy automático**, merge em `main`
> não publica nada e as URLs públicas não respondem. O código continua sendo entregue e
> validado localmente (build + CI); a verificação em produção fica **pendente** até a
> reativação (`unpause_project`), que é decisão do dono. Ao retomar, o primeiro passo é
> redeployar a `main` e conferir `state: READY` + `meta.githubCommitSha`.


- **Front:** deploy automático pela integração Git. Push/merge em `main` = **deploy de produção**.
  Evidência (2026-11-08): os três últimos deploys `target: production` são exatamente os merges da `main` —
  `dpl_F9uFfhgpC4QMiDqVeqp139vZoAeS` (SHA `6b3fe9a`, "Merge pull request #22"),
  `dpl_HLr7rUJn5Cn6e39NjmaZN7SaGPd2` (`00296f3`, #19), `dpl_4ZGJKB8uE2GS4ywFjC9S56nroXio` (`d009065`, #18).
- **Confirme o deploy depois do merge** (`mcp__Vercel__list_deployments` com `projectId` e
  `target=production`): `state: READY` + `meta.githubCommitSha` igual ao commit do merge. "Mergeei, deve ter
  subido" não é confirmação.
- **Edge functions não saem pelo Vercel nem por workflow** — ver `docs/agentes/lovable.md`.
- Rollback: `mcp__Vercel__request_rollback` sobre um deploy `isRollbackCandidate: true` — é ação de produção,
  avise o dono.

## Env vars

- O build **não lê `VITE_*` do Vercel**: não existe nenhuma var `VITE_*` no projeto. A URL e a chave
  publicável do Supabase vêm do **`.env` versionado no repo**. Trocar de projeto Supabase = mudar o `.env`
  (e isso é mudança de produção).
- Vars `VITE_*` vão para o bundle e são **públicas** — nunca segredo com esse prefixo.
- **Pendência de segurança (confirmada em 2026-11-08):** a env de **produção** do projeto tem segredos de
  servidor gravados pela integração Supabase (`configurationId: icfg_l6F3AhnOcvXqyj1eMSD7Jpxb`):
  `POSTGRES_URL`, `POSTGRES_PRISMA_URL`, `POSTGRES_URL_NON_POOLING`, `POSTGRES_USER`, `POSTGRES_PASSWORD`,
  `POSTGRES_HOST`, `POSTGRES_DATABASE`, `SUPABASE_JWT_SECRET`, `SUPABASE_SERVICE_ROLE_KEY`,
  `SUPABASE_SECRET_KEY`, além de `SUPABASE_*`/`NEXT_PUBLIC_SUPABASE_*`. **Este projeto é um front estático,
  sem serverless**: nenhuma dessas variáveis é lida pelo build (nenhuma tem prefixo `VITE_`), então elas são
  superfície de risco sem uso. Remover/rotacionar = ação destrutiva no perímetro → **só com o dono**.
- Nunca adicione chave de servidor (Supabase service role, Postgres, provedor de IA, Resend) ao Vercel deste
  projeto: segredo de back-end mora nos secrets das edge functions.
