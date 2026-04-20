
Read-only mode — preciso de browser tools para teste manual. Plano curto:

## Teste manual /notificacoes

1. `navigate_to_sandbox` em `/` (1280×800). Se cair em `/auth`, parar e pedir login.
2. `read_console_logs` baseline.
3. `observe` sino de notificações no header → `act` click.
4. `screenshot` popover aberto. Verificar render sem ErrorBoundary.
5. `act` click em "Ver todas" → confirma navegação para `/notificacoes`.
6. `screenshot` da página completa.
7. Testar filtros sequencialmente:
   - Tab "Feedback" → screenshot
   - Tab "1:1" → screenshot
   - Tab "Avaliação" → screenshot
   - Tab "Outras" → screenshot
   - Tab "Todas" → voltar
   - Toggle "Apenas não lidas" on/off
   - Digitar "teste" no campo busca → screenshot
8. `read_console_logs` final, filtrar por "error" e por "Algo deu errado".
9. Reportar tabela: passo | resultado (✅/❌) | observação. Se aparecer "Algo deu errado" ou erro de console, listar stack e sugerir fix (sem aplicar — modo plano; se aprovado, mudo para default mode pra corrigir).

Sem ações destrutivas. Não vou marcar notificações como lidas (pode alterar dados reais do usuário) — apenas leitura/navegação/filtros.
