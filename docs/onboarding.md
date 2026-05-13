# Guia de Onboarding para Desenvolvedores

Bem-vindo ao RH360! Este guia ajudará você a configurar seu ambiente e entender os padrões do projeto.

## 1. Setup Tecnológico
O projeto utiliza:
- **Runtime**: Bun (recomendado) ou Node.js.
- **Frontend**: React 18 (Vite) + Tailwind CSS + shadcn/ui.
- **Backend**: Supabase (Postgres, Auth, Edge Functions).
- **Estado**: TanStack Query v5 + React Hook Form + Zod.

## 2. Primeiros Passos
1. Clone o repositório.
2. Instale dependências: `bun install`.
3. Inicie o ambiente de desenvolvimento: `bun dev`.
4. Rode os testes para garantir integridade: `bun test`.

## 3. Padrões de Código
- **Tipagem**: Use TypeScript rigoroso. O projeto utiliza `tsconfig.strict.json` como baseline de excelência.
- **Componentes**: Siga o padrão **Feature-Based**. Novos componentes de UI devem ser adicionados a `src/components/ui/`.
- **Commits**: O projeto usa Husky e `lint-staged`. Seu código será formatado e validado automaticamente no commit.

## 4. Documentação Importante
- [Arquitetura do Sistema](./architecture.md)
- [ADRs (Architectural Decision Records)](./adr/)
- [Dicionário de RPCs](./rpcs.md)
- [Runbook de Restore](./runbook-restore.md)

## 5. Fluxo de Trabalho
1. Crie uma branch para sua task.
2. Implemente a lógica em hooks (`src/hooks/`) e UI em components (`src/components/`).
3. Adicione testes unitários/integração se a task envolver lógica de negócio.
4. Verifique a acessibilidade (a11y) usando a barra de ferramentas de dev.
