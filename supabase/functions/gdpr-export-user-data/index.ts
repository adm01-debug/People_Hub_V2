import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from "https://esm.sh/@supabase/supabase-js@2"

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

// Tabelas com chave de titularidade direta: [chaveNoExport, tabela, coluna]
// Cobre o art. 18, II da LGPD (acesso aos dados) de forma verificável.
const OWNED_TABLES: Array<[string, string, string]> = [
  ['profiles', 'profiles', 'id'],
  ['user_roles', 'user_roles', 'user_id'],
  ['objectives', 'objectives', 'owner_id'],
  ['feedbacks_received', 'feedbacks', 'to_id'],
  ['feedbacks_sent', 'feedbacks', 'from_id'],
  ['evaluations_received', 'evaluations', 'evaluee_id'],
  ['evaluations_given', 'evaluations', 'evaluator_id'],
  ['one_on_ones_as_report', 'one_on_ones', 'report_id'],
  ['one_on_ones_as_manager', 'one_on_ones', 'manager_id'],
  ['pdi_plans', 'pdi_plans', 'employee_id'],
  ['survey_responses', 'survey_responses', 'user_id'],
  ['training_enrollments', 'training_enrollments', 'user_id'],
  ['training_reviews', 'training_reviews', 'user_id'],
  ['notifications', 'notifications', 'user_id'],
]

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_ANON_KEY') ?? '',
      { global: { headers: { Authorization: req.headers.get('Authorization')! } } }
    )

    const {
      data: { user },
    } = await supabaseClient.auth.getUser()

    if (!user) throw new Error('Not authenticated')

    // A leitura passa pelas policies de RLS do próprio titular.
    const entries = await Promise.all(
      OWNED_TABLES.map(async ([key, table, column]) => {
        const { data, error } = await supabaseClient
          .from(table)
          .select('*')
          .eq(column, user.id)
        return [key, error ? { error: error.message } : (data ?? [])] as const
      })
    )

    const exportData = {
      user: {
        id: user.id,
        email: user.email,
        metadata: user.user_metadata,
      },
      data: Object.fromEntries(entries),
      exported_at: new Date().toISOString(),
    }

    // Registro de auditoria do exercício do direito (não bloqueia a exportação).
    const { error: auditError } = await supabaseClient.rpc('log_security_event', {
      _action: 'gdpr_export_user_data',
      _target_table: 'profiles',
      _target_id: user.id,
      _target_user_id: user.id,
      _old_data: null,
      _new_data: null,
    })
    if (auditError) console.warn('[GDPR] Falha ao registrar auditoria de exportação:', auditError.message)

    return new Response(
      JSON.stringify(exportData),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200,
      }
    )
  } catch (error) {
    return new Response(JSON.stringify({ error: error.message }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 400,
    })
  }
})
