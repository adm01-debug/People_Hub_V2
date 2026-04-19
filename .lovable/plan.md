
Atualização do Postgres é uma operação de plataforma do Supabase, não algo executável via SQL/migrations. Não tenho ferramenta para fazer upgrade do engine pelo Lovable — precisa ser feito pelo usuário no painel do Supabase.

## O que fazer (manual, no painel do Supabase)

1. Abrir o backend do projeto (botão abaixo).
2. Ir em **Settings → Infrastructure** (ou **Database → Infrastructure**).
3. Localizar a seção **Postgres version** com o aviso de upgrade disponível.
4. Clicar em **Upgrade project** e seguir o assistente:
   - Supabase faz snapshot automático antes.
   - Downtime curto (~2–5 min em projetos pequenos).
   - Recomendado fora de horário de pico.
5. Aguardar conclusão; o status volta a "healthy".
6. Rodar o linter de novo para confirmar que o warning de versão sumiu.

## Por que não automatizo
- Upgrade de major/minor do Postgres é gerenciado pelo Supabase (envolve restart do cluster, migração de dados, validação de extensões). Não há SQL/migration que faça isso.
- Nenhuma alteração de código da aplicação é necessária — o schema, RLS, funções e edge functions continuam idênticas após o upgrade.

## Pós-upgrade (eu posso fazer depois, se quiser)
- Rodar `supabase--linter` para confirmar zero warnings de versão.
- Verificar se todas as extensões usadas seguem suportadas.
- Smoke test rápido das páginas principais (Dashboard, /clima, /feedback).

<lov-actions>
<lov-open-backend>Abrir backend para fazer upgrade</lov-open-backend>
</lov-actions>
