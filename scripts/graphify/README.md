# scripts/graphify — grafo de código (graphify)

## O que faz

`setup.sh` instala o binário `graphify` (via `uv` ou `pipx`), instala os hooks de rebuild em `.husky/`
(`post-commit`, `post-checkout` — ambos no `.gitignore`, porque carregam o caminho do Python da máquina) e
gera o grafo em `graphify-out/`.

## Como rodar

```bash
bun install                      # instala o husky (prepare)
bash scripts/graphify/setup.sh   # instala o graphify e gera o grafo
```

Atualizar depois de mexer no código: `graphify update .` (só AST, sem custo de API).

## Uso

Com `graphify-out/graph.json` presente, pergunte ao grafo **antes** de buscar por texto:

```bash
graphify query "onde o ponto calcula banco de horas"
graphify path "AppRouter" "useAuth"
graphify explain "notificações"
```

`graphify-out/GRAPH_REPORT.md` só para revisão ampla; a linha "Built from commit" diz de que commit o grafo
é — se divergir de `git rev-parse --short HEAD`, rode `graphify update .`.

## Secrets

Nenhum. O que não deve entrar no grafo fica em `.graphifyignore`.

## Em sessão de nuvem

`.claude/hooks/session-start.sh` faz o mesmo em segundo plano (mesma versão lida daqui; override por
`GRAPHIFY_VERSION`). Log em `graphify-out/.session-start.log`.
