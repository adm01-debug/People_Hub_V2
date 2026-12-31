-- ============================================================================
-- Seed inicial de traduções do namespace "nav" (menu lateral) em pt-BR.
--
-- Por que existe: o módulo de i18n (I18nProvider + `t()`) foi criado em
-- 20260717105218 mas nunca recebeu dados — a tabela `i18n_translations` nasceu
-- vazia, então `t("nav:dashboard")` devolvia a própria chave. O AppSidebar é o
-- primeiro consumidor real; sem este seed o menu quebraria.
--
-- Idempotente: ON CONFLICT (language_code, namespace, key) DO UPDATE garante
-- que reaplicar a migration reescreve o mesmo conteúdo. Textos editados pelo
-- painel admin são sobrescritos apenas se este arquivo mudar.
-- ============================================================================

INSERT INTO public.i18n_translations (language_code, namespace, key, value, description)
VALUES
  ('pt-BR', 'nav', 'dashboard',              'Dashboard',                'Item do menu lateral'),
  ('pt-BR', 'nav', 'plano_carreira',         'Plano de Carreira',        'Item do menu lateral'),
  ('pt-BR', 'nav', 'pdi',                    'PDI',                      'Item do menu lateral'),
  ('pt-BR', 'nav', 'avaliacao',              'Avaliação de Desempenho',  'Item do menu lateral'),
  ('pt-BR', 'nav', 'sucessao',               'Sucessão e Talentos',      'Item do menu lateral'),
  ('pt-BR', 'nav', 'metas',                  'Metas e OKRs',             'Item do menu lateral'),
  ('pt-BR', 'nav', 'one_on_one',             '1:1',                      'Item do menu lateral'),
  ('pt-BR', 'nav', 'reconhecimento',         'Reconhecimento',           'Item do menu lateral'),
  ('pt-BR', 'nav', 'feedback',               'Feedback',                 'Item do menu lateral'),
  ('pt-BR', 'nav', 'clima',                  'Pesquisa de Clima',        'Item do menu lateral'),
  ('pt-BR', 'nav', 'treinamentos',           'Treinamentos',             'Item do menu lateral'),
  ('pt-BR', 'nav', 'ponto',                  'Ponto Eletrônico',         'Item do menu lateral'),
  ('pt-BR', 'nav', 'agenda',                 'Agenda',                   'Item do menu lateral'),
  ('pt-BR', 'nav', 'ausencias',              'Ausências',                'Item do menu lateral'),
  ('pt-BR', 'nav', 'meu_perfil',             'Meu Perfil',               'Item do menu lateral'),
  ('pt-BR', 'nav', 'analytics',              'People Analytics',         'Item do menu lateral'),
  ('pt-BR', 'nav', 'relatorios',             'Relatórios',               'Item do menu lateral'),
  ('pt-BR', 'nav', 'multiplique_se',         'Multiplique-se',           'Item externo do menu lateral'),
  ('pt-BR', 'nav', 'favoritos',              'Favoritos',                'Item do rodapé do menu lateral'),
  ('pt-BR', 'nav', 'status_sistema',         'Status do Sistema',        'Item do rodapé do menu lateral'),
  ('pt-BR', 'nav', 'configuracoes',          'Configurações',            'Item do rodapé do menu lateral'),

  ('pt-BR', 'nav', 'desc_dashboard',         'Visão geral',              'Descrição do item do menu lateral'),
  ('pt-BR', 'nav', 'desc_plano_carreira',    'Cargos e salários',        'Descrição do item do menu lateral'),
  ('pt-BR', 'nav', 'desc_pdi',               'Plano de desenvolvimento', 'Descrição do item do menu lateral'),
  ('pt-BR', 'nav', 'desc_avaliacao',         'Ciclos e avaliações',      'Descrição do item do menu lateral'),
  ('pt-BR', 'nav', 'desc_sucessao',          'Cargos-chave e talent pools', 'Descrição do item do menu lateral'),
  ('pt-BR', 'nav', 'desc_metas',             'Objetivos e resultados',   'Descrição do item do menu lateral'),
  ('pt-BR', 'nav', 'desc_one_on_one',        'Reuniões individuais',     'Descrição do item do menu lateral'),
  ('pt-BR', 'nav', 'desc_reconhecimento',    'Elogios e valores',        'Descrição do item do menu lateral'),
  ('pt-BR', 'nav', 'desc_feedback',          'Feedback contínuo',        'Descrição do item do menu lateral'),
  ('pt-BR', 'nav', 'desc_clima',             'Engajamento',              'Descrição do item do menu lateral'),
  ('pt-BR', 'nav', 'desc_treinamentos',      'Cursos e trilhas',         'Descrição do item do menu lateral'),
  ('pt-BR', 'nav', 'desc_ponto',             'Registro de jornada',      'Descrição do item do menu lateral'),
  ('pt-BR', 'nav', 'desc_agenda',            'Treinamentos + 1:1',       'Descrição do item do menu lateral'),
  ('pt-BR', 'nav', 'desc_ausencias',         'Solicitações e aprovações','Descrição do item do menu lateral'),
  ('pt-BR', 'nav', 'desc_meu_perfil',        'Dados pessoais e documentos', 'Descrição do item do menu lateral'),
  ('pt-BR', 'nav', 'desc_analytics',         'Indicadores consolidados', 'Descrição do item do menu lateral'),
  ('pt-BR', 'nav', 'desc_relatorios',        'Treinamentos & PDI',       'Descrição do item do menu lateral'),
  ('pt-BR', 'nav', 'desc_multiplique_se',    'Treinamentos Externos',    'Descrição do item externo do menu lateral'),

  ('pt-BR', 'nav', 'nav_principal',          'Navegação principal',      'Rótulo acessível da navegação'),
  ('pt-BR', 'nav', 'role_admin',             'Administrador',            'Rótulo do papel do usuário'),
  ('pt-BR', 'nav', 'role_gestor',            'Gestor',                   'Rótulo do papel do usuário'),
  ('pt-BR', 'nav', 'role_colaborador',       'Colaborador',              'Rótulo do papel do usuário'),
  ('pt-BR', 'nav', 'sair',                   'Sair',                     'Ação de logout')
ON CONFLICT (language_code, namespace, key) DO UPDATE
  SET value = EXCLUDED.value,
      description = EXCLUDED.description,
      updated_at = now();
