
COMMENT ON POLICY "Admins view responses" ON public.survey_responses IS
  'Admins veem todas as respostas (inclusive anônimas com user_id NULL). Anonimato preservado pois user_id é NULL em surveys is_anonymous=true. Risco residual de inferência por contexto em campos text_value é aceito (mitigação processual).';

COMMENT ON POLICY "Users view own non-anon responses" ON public.survey_responses IS
  'Usuários veem apenas suas próprias respostas não-anônimas. user_id=auth.uid() nunca casa com NULL, garantindo que respostas anônimas nunca sejam atribuíveis ao autor via SELECT.';

COMMENT ON POLICY "Insert own response" ON public.survey_responses IS
  'INSERT permite user_id=NULL apenas em surveys anônimas, e user_id=auth.uid() apenas em não-anônimas. Survey precisa estar status=active.';

COMMENT ON POLICY "View own notifications" ON public.notifications IS
  'Cada usuário vê apenas suas próprias notificações.';

COMMENT ON POLICY "Insert notifications" ON public.notifications IS
  'INSERT direto restrito a self/admin/manager-do-destinatário. Caminho oficial do app é a RPC notify_user (SECURITY DEFINER) que aplica validação adicional de tipo, tamanho e relação autor↔destinatário.';

COMMENT ON POLICY "Update own notifications" ON public.notifications IS
  'Usuário só pode marcar como lida/atualizar suas próprias notificações.';

COMMENT ON POLICY "Authenticated can view profiles" ON public.profiles IS
  'SELECT aberto para autenticados é decisão de produto (HR app interno): autocomplete de destinatários, org chart, autoria de feedback e menções dependem disso. Email é considerado dado corporativo interno neste contexto.';
