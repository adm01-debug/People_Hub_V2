# Dicionário de Funções SQL (RPCs)

Este documento lista as funções customizadas no banco de dados (public schema) e suas finalidades.

## Auditoria e Segurança
- `get_security_audit_log`: Retorna registros da tabela `security_audit_log` com filtros avançados e suporte a paginação.
- `has_role`: Verifica se um usuário possui um papel específico (admin, gestor, colaborador). `SECURITY DEFINER`.

## Notificações
- `notify_user`: Envia uma notificação para um usuário, respeitando rate limits e deduplicação. `SECURITY DEFINER`.

## Pesquisas de Clima
- `get_survey_text_responses`: Retorna respostas de texto de pesquisas de clima, anonimizadas ou não conforme a política.
- `analyze_survey_sentiment`: (Edge Function Hook) Processa sentimentos em respostas.

## Manutenção
- `cleanup_old_data`: Remove registros órfãos ou expirados de tabelas de log e cache.
- `get_diagnostics_summary`: Retorna métricas de saúde do sistema para a aba de Auditoria.

*(Nota: Esta lista deve ser atualizada sempre que uma nova migração com `CREATE OR REPLACE FUNCTION` for adicionada.)*
