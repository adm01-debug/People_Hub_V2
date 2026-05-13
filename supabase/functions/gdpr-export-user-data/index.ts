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
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_ANON_KEY') ?? '',
      { global: { headers: { Authorization: req.headers.get('Authorization')! } } }
    )

    const {
      data: { user },
    } = await supabaseClient.auth.getUser()

    if (!user) throw new Error('Not authenticated')

    // Coletar todos os dados do usuário em diferentes tabelas
    const [profile, objectives, feedbacks, evaluations] = await Promise.all([
      supabaseClient.from('profiles').select('*').eq('id', user.id).single(),
      supabaseClient.from('objectives').select('*, key_results(*)').eq('owner_id', user.id),
      supabaseClient.from('feedbacks').select('*').or(`sender_id.eq.${user.id},receiver_id.eq.${user.id}`),
      supabaseClient.from('evaluations').select('*').eq('employee_id', user.id)
    ])

    const exportData = {
      user: {
        id: user.id,
        email: user.email,
        metadata: user.user_metadata,
      },
      profile: profile.data,
      objectives: objectives.data,
      feedbacks: feedbacks.data,
      evaluations: evaluations.data,
      exported_at: new Date().toISOString(),
    }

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
