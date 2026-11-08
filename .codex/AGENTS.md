# Codex CLI neste repositorio

Suplemento ao `AGENTS.md` da raiz (fonte das regras) com o baseline local do Codex.

## Skill do repo

- Skill para o Codex: `.agents/skills/people-hub-v2/SKILL.md`
- Skill equivalente para o Claude Code: `.claude/skills/people-hub-v2/SKILL.md`
- Credenciais e MCPs privados ficam em `~/.codex/config.toml`, nunca neste repo.

## Baseline de MCP

Trate `.codex/config.toml` como o baseline seguro para trabalho neste repositorio: GitHub, Context7, Exa,
Memory, Playwright e Sequential Thinking.

## Multi-agente

- Explorer: levantamento de evidencia, somente leitura
- Reviewer: correcao, seguranca e regressao
- Docs researcher: verificacao de API e release notes

## Leitura obrigatoria antes de agir

1. `AGENTS.md` (raiz) — regras de postura, Git, banco, servicos e comunicacao
2. `docs/agentes/mapa-repo.md` — onde fica cada coisa, antes de buscar por texto
3. O arquivo de `docs/agentes/` do tema que voce vai tocar (banco, github-ci, vercel-deploy, lovable,
   regras-dominio)
