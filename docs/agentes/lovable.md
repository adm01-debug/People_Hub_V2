# Lovable (Cloud + editor) — referência para agentes

Ler quando mexer em `src/integrations/`, auth social, schema do Supabase, edge functions ou quando um
arquivo que você mudou "voltar" sozinho.

| O que | Valor |
|---|---|
| Plataforma | Lovable (editor por prompt) + **Lovable Cloud** (Supabase gerenciado) |
| Projeto Lovable | **id desconhecido** — `README.md` traz o placeholder `lovable.dev/projects/REPLACE_WITH_PROJECT_ID`; peça a URL real ao dono antes de citar link |
| Banco | Supabase `smcbyapunlwwukpoixrj` (ver `docs/agentes/banco.md`) |
| Auth social | `@lovable.dev/cloud-auth-js` via `src/integrations/lovable/index.ts` (Google/Apple/Microsoft) |
| Plugin de build | `lovable-tagger` em `vite.config.ts`, só em `mode === "development"` |
| Plano de produto | `.lovable/plan.md` (escrito pelo Lovable; hipótese, não contrato) |

## O editor escreve direto na `main`

Commits como `7f97743` e `e2e0532` ("Visual edit in Lovable") entram na `main` sem PR. Consequências:

- **Nunca commite na `main`**: você concorre com o editor e com o Dependabot. Branch própria + PR, sempre.
- Antes de começar, `git fetch origin main` e confira o HEAD: a `main` pode ter andado desde o clone da
  sessão.
- Se um arquivo seu reaparecer alterado sem PR, provavelmente foi edição no Lovable — não "corrija" por
  cima sem avisar o dono: ele pode estar trabalhando pelo editor no mesmo fluxo.

## Arquivos gerados — fonte é o Lovable, não o repo

| Arquivo | Gerado por | Como mudar |
|---|---|---|
| `src/integrations/supabase/types.ts` | geração de tipos do Supabase | mude o schema (migration) e peça a regeração; conferir na PR |
| `src/integrations/supabase/client.ts` | Lovable | configuração do projeto, não o arquivo |
| `src/integrations/lovable/index.ts` | Lovable | configuração de auth no painel |
| `.lovable/plan.md` | Lovable | documento de produto |

Editar esses arquivos à mão é churn garantido: a próxima geração sobrescreve.

## Deploy

- **Front:** a publicação de produção efetiva é o **Vercel**, no push da `main`
  (`docs/agentes/vercel-deploy.md`). ⚠️ **O projeto está PAUSADO no Vercel por contenção de gastos**
  (decisão do dono): push na `main` não publica enquanto a pausa durar. Implementar e mergear continua valendo;
  só não há deploy verificável até a reativação. O botão Share → Publish do Lovable publica no domínio do
  Lovable; não confunda os dois ao confirmar deploy.
- **Edge functions:** não há workflow de deploy no repo — `.github/workflows/` tem **6 arquivos**
  (`ci`, `a11y`, `regressions`, `contexto`, `ratchets`, `types-sync`) e **nenhum deles faz deploy**; também
  não há script de deploy em `scripts/`. O caminho usado hoje é o do Lovable/Supabase CLI —
  **NÃO VERIFICADO** nesta sessão por falta de acesso ao painel. Antes de prometer que uma edge function
  subiu, confirme no painel do Supabase (versão/atualização da função) ou com o dono.
- **Secrets de edge function** (`SUPABASE_SERVICE_ROLE_KEY`, chaves de IA, `RESEND_API_KEY`,
  `TRAINING_SECONDARY_OFFSETS`, `x-cron-secret`) ficam no painel do Supabase/Lovable. Nunca em código,
  commit, `.env` ou no Vercel.
