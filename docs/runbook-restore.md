# Runbook: Recuperação de Dados (Restore)

Este documento descreve os procedimentos para restauração de dados no sistema RH360 operando em Lovable Cloud.

## 1. Estado dos Backups
O RH360 utiliza o sistema de backup gerenciado da Lovable Cloud (via Supabase):
- **Backups Diários:** Realizados automaticamente.
- **Retenção:** 7 dias (padrão do plano).
- **Point-in-Time Recovery (PITR):** Disponível se habilitado no painel Lovable Cloud (Connectors > Lovable Cloud).

## 2. Procedimento de Restore
Em caso de corrupção de dados ou deleção acidental crítica:

1. **Identificar o Ponto de Restauração:** Determine a data e hora exata antes do incidente.
2. **Acessar o Painel Lovable Cloud:**
   - Vá para a aba **Connectors** no Lovable.
   - Selecione **Lovable Cloud**.
   - Procure por **Backup & Restore**.
3. **Solicitar Restore:**
   - Escolha o backup diário desejado ou use o PITR para um minuto específico.
   - **AVISO:** O restore substituirá o banco de dados atual. Garanta que o time esteja ciente do downtime.
4. **Validar Integridade:**
   - Após o restore, execute a suíte de testes de regressão: `bun run test`.
   - Verifique a página de **Diagnósticos** em Configurações > Auditoria.

## 3. Simulação de Desastre (DR)
Uma simulação de restore deve ser realizada trimestralmente em um projeto de teste separado para garantir a validade dos procedimentos.
