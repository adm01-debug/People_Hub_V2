import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from "https://esm.sh/@supabase/supabase-js@2"

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');

    if (!supabaseUrl || !serviceRoleKey) {
      throw new Error('Configuração de ambiente incompleta');
    }

    const supabaseClient = createClient(supabaseUrl, serviceRoleKey)

    const authHeader = req.headers.get('Authorization')
    if (!authHeader) {
      throw new Error('Missing Authorization header');
    }

    const userClient = createClient(
      supabaseUrl,
      Deno.env.get('SUPABASE_ANON_KEY') ?? '',
      { global: { headers: { Authorization: authHeader } } }
    )
    
    const { data: { user }, error: authError } = await userClient.auth.getUser()
    if (authError || !user) throw new Error('Not authenticated')

    console.log(`[GDPR] Iniciando deleção para usuário: ${user.id}`)

    // 1. Auditoria antes da remoção (o registro sobrevive porque actor_id não é FK).
    const { error: auditError } = await supabaseClient.rpc('log_security_event', {
      _action: 'gdpr_delete_user',
      _target_table: 'profiles',
      _target_id: user.id,
      _target_user_id: user.id,
      _old_data: { email: user.email },
      _new_data: null,
    })
    if (auditError) console.warn(`[GDPR] Falha ao registrar auditoria de exclusão: ${auditError.message}`)

    // 2. Deletar do Auth (dispara cascata nas tabelas que usam ON DELETE CASCADE)
    const { error: deleteError } = await supabaseClient.auth.admin.deleteUser(user.id)
    if (deleteError) {
      console.error(`[GDPR] Erro ao deletar usuário ${user.id}:`, deleteError);
      throw deleteError;
    }

    console.log(`[GDPR] Usuário ${user.id} deletado com sucesso`);

    return new Response(
      JSON.stringify({ message: 'User data deleted successfully' }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200,
      }
    )
  } catch (error) {
    console.error('[GDPR] Delete Error:', error)
    return new Response(JSON.stringify({ error: error.message }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 400,
    })
  }
})

