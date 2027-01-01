export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      ai_insights: {
        Row: {
          created_at: string
          created_by: string | null
          department_id: string | null
          expires_at: string
          id: string
          kind: string
          manager_id: string | null
          model: string | null
          payload: Json
          period_end: string
          period_start: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          department_id?: string | null
          expires_at?: string
          id?: string
          kind: string
          manager_id?: string | null
          model?: string | null
          payload?: Json
          period_end: string
          period_start: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          department_id?: string | null
          expires_at?: string
          id?: string
          kind?: string
          manager_id?: string | null
          model?: string | null
          payload?: Json
          period_end?: string
          period_start?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "ai_insights_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ai_insights_department_id_fkey"
            columns: ["department_id"]
            isOneToOne: false
            referencedRelation: "departments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ai_insights_manager_id_fkey"
            columns: ["manager_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      opinion_channel_messages: {
        Row: {
          body: string
          category: string | null
          converted_plan_id: string | null
          created_at: string
          id: string
          status: Database["public"]["Enums"]["opinion_message_status"]
          updated_at: string
        }
        Insert: {
          body: string
          category?: string | null
          converted_plan_id?: string | null
          created_at?: string
          id?: string
          status?: Database["public"]["Enums"]["opinion_message_status"]
          updated_at?: string
        }
        Update: {
          body?: string
          category?: string | null
          converted_plan_id?: string | null
          created_at?: string
          id?: string
          status?: Database["public"]["Enums"]["opinion_message_status"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "opinion_channel_messages_converted_plan_id_fkey"
            columns: ["converted_plan_id"]
            isOneToOne: false
            referencedRelation: "action_plans"
            referencedColumns: ["id"]
          },
        ]
      }
      opinion_channel_replies: {
        Row: {
          author_id: string | null
          body: string
          created_at: string
          id: string
          message_id: string
        }
        Insert: {
          author_id?: string | null
          body: string
          created_at?: string
          id?: string
          message_id: string
        }
        Update: {
          author_id?: string | null
          body?: string
          created_at?: string
          id?: string
          message_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "opinion_channel_replies_message_id_fkey"
            columns: ["message_id"]
            isOneToOne: false
            referencedRelation: "opinion_channel_messages"
            referencedColumns: ["id"]
          },
        ]
      }
      opinion_channel_authors: {
        Row: {
          author_id: string
          created_at: string
          message_id: string
        }
        Insert: {
          author_id: string
          created_at?: string
          message_id: string
        }
        Update: {
          author_id?: string
          created_at?: string
          message_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "opinion_channel_authors_message_id_fkey"
            columns: ["message_id"]
            isOneToOne: true
            referencedRelation: "opinion_channel_messages"
            referencedColumns: ["message_id"]
          },
        ]
      }
      action_plan_tasks: {
        Row: {
          assignee_id: string | null
          completed: boolean
          completed_at: string | null
          created_at: string
          description: string | null
          due_date: string | null
          id: string
          plan_id: string
          position: number
          priority: Database["public"]["Enums"]["action_plan_priority"]
          status: Database["public"]["Enums"]["action_plan_status"]
          title: string
          updated_at: string
        }
        Insert: {
          assignee_id?: string | null
          completed?: boolean
          completed_at?: string | null
          created_at?: string
          description?: string | null
          due_date?: string | null
          id?: string
          plan_id: string
          position?: number
          priority?: Database["public"]["Enums"]["action_plan_priority"]
          status?: Database["public"]["Enums"]["action_plan_status"]
          title: string
          updated_at?: string
        }
        Update: {
          assignee_id?: string | null
          completed?: boolean
          completed_at?: string | null
          created_at?: string
          description?: string | null
          due_date?: string | null
          id?: string
          plan_id?: string
          position?: number
          priority?: Database["public"]["Enums"]["action_plan_priority"]
          status?: Database["public"]["Enums"]["action_plan_status"]
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "action_plan_tasks_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "action_plans"
            referencedColumns: ["id"]
          },
        ]
      }
      action_plans: {
        Row: {
          created_at: string
          created_by: string | null
          department_id: string | null
          description: string | null
          due_date: string | null
          factor_id: string | null
          id: string
          owner_id: string | null
          priority: Database["public"]["Enums"]["action_plan_priority"]
          progress: number
          start_date: string | null
          status: Database["public"]["Enums"]["action_plan_status"]
          survey_id: string | null
          title: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          department_id?: string | null
          description?: string | null
          due_date?: string | null
          factor_id?: string | null
          id?: string
          owner_id?: string | null
          priority?: Database["public"]["Enums"]["action_plan_priority"]
          progress?: number
          start_date?: string | null
          status?: Database["public"]["Enums"]["action_plan_status"]
          survey_id?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          department_id?: string | null
          description?: string | null
          due_date?: string | null
          factor_id?: string | null
          id?: string
          owner_id?: string | null
          priority?: Database["public"]["Enums"]["action_plan_priority"]
          progress?: number
          start_date?: string | null
          status?: Database["public"]["Enums"]["action_plan_status"]
          survey_id?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "action_plans_department_id_fkey"
            columns: ["department_id"]
            isOneToOne: false
            referencedRelation: "departments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "action_plans_factor_id_fkey"
            columns: ["factor_id"]
            isOneToOne: false
            referencedRelation: "engagement_factors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "action_plans_survey_id_fkey"
            columns: ["survey_id"]
            isOneToOne: false
            referencedRelation: "climate_surveys"
            referencedColumns: ["id"]
          },
        ]
      }
      absences: {
        Row: {
          created_at: string
          end_date: string
          id: string
          leave_type_id: string | null
          notes: string | null
          reason: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          start_date: string
          status: string
          type: string
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          end_date: string
          id?: string
          leave_type_id?: string | null
          notes?: string | null
          reason?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          start_date: string
          status?: string
          type: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          end_date?: string
          id?: string
          leave_type_id?: string | null
          notes?: string | null
          reason?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          start_date?: string
          status?: string
          type?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "absences_leave_type_id_fkey"
            columns: ["leave_type_id"]
            isOneToOne: false
            referencedRelation: "leave_types"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "absences_user_id_profiles_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "absences_user_id_profiles_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "absences_user_id_profiles_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "v_ativos_por_colaborador"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "absences_user_id_profiles_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "v_ausencias_por_colaborador"
            referencedColumns: ["colaborador_id"]
          },
        ]
      }
      api_audit_log: {
        Row: {
          created_at: string
          duration_ms: number | null
          endpoint: string
          id: string
          ip_address: string | null
          method: string
          request_id: string | null
          status_code: number | null
          token_id: string | null
          user_agent: string | null
        }
        Insert: {
          created_at?: string
          duration_ms?: number | null
          endpoint: string
          id?: string
          ip_address?: string | null
          method: string
          request_id?: string | null
          status_code?: number | null
          token_id?: string | null
          user_agent?: string | null
        }
        Update: {
          created_at?: string
          duration_ms?: number | null
          endpoint?: string
          id?: string
          ip_address?: string | null
          method?: string
          request_id?: string | null
          status_code?: number | null
          token_id?: string | null
          user_agent?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "api_audit_log_token_id_fkey"
            columns: ["token_id"]
            isOneToOne: false
            referencedRelation: "api_tokens"
            referencedColumns: ["id"]
          },
        ]
      }
      api_tokens: {
        Row: {
          created_at: string
          created_by: string
          expires_at: string | null
          id: string
          is_active: boolean
          last_used_at: string | null
          name: string
          revoked_at: string | null
          revoked_by: string | null
          scopes: string[]
          token_hash: string
          token_prefix: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          created_by: string
          expires_at?: string | null
          id?: string
          is_active?: boolean
          last_used_at?: string | null
          name: string
          revoked_at?: string | null
          revoked_by?: string | null
          scopes?: string[]
          token_hash: string
          token_prefix: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string
          expires_at?: string | null
          id?: string
          is_active?: boolean
          last_used_at?: string | null
          name?: string
          revoked_at?: string | null
          revoked_by?: string | null
          scopes?: string[]
          token_hash?: string
          token_prefix?: string
          updated_at?: string
        }
        Relationships: []
      }
      asset_assignments: {
        Row: {
          asset_id: string
          assigned_at: string
          assigned_by: string | null
          condition_at_assignment: string | null
          condition_at_return: string | null
          created_at: string
          id: string
          notes: string | null
          responsibility_signed: boolean
          returned_at: string | null
          signed_at: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          asset_id: string
          assigned_at?: string
          assigned_by?: string | null
          condition_at_assignment?: string | null
          condition_at_return?: string | null
          created_at?: string
          id?: string
          notes?: string | null
          responsibility_signed?: boolean
          returned_at?: string | null
          signed_at?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          asset_id?: string
          assigned_at?: string
          assigned_by?: string | null
          condition_at_assignment?: string | null
          condition_at_return?: string | null
          created_at?: string
          id?: string
          notes?: string | null
          responsibility_signed?: boolean
          returned_at?: string | null
          signed_at?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "asset_assignments_asset_id_fkey"
            columns: ["asset_id"]
            isOneToOne: false
            referencedRelation: "assets"
            referencedColumns: ["id"]
          },
        ]
      }
      assets: {
        Row: {
          asset_tag: string
          brand: string | null
          category: string
          created_at: string
          id: string
          location_id: string | null
          model: string | null
          name: string
          notes: string | null
          purchase_date: string | null
          purchase_price: number | null
          serial_number: string | null
          status: string
          updated_at: string
          warranty_until: string | null
        }
        Insert: {
          asset_tag: string
          brand?: string | null
          category: string
          created_at?: string
          id?: string
          location_id?: string | null
          model?: string | null
          name: string
          notes?: string | null
          purchase_date?: string | null
          purchase_price?: number | null
          serial_number?: string | null
          status?: string
          updated_at?: string
          warranty_until?: string | null
        }
        Update: {
          asset_tag?: string
          brand?: string | null
          category?: string
          created_at?: string
          id?: string
          location_id?: string | null
          model?: string | null
          name?: string
          notes?: string | null
          purchase_date?: string | null
          purchase_price?: number | null
          serial_number?: string | null
          status?: string
          updated_at?: string
          warranty_until?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "assets_location_id_fkey"
            columns: ["location_id"]
            isOneToOne: false
            referencedRelation: "locations"
            referencedColumns: ["id"]
          },
        ]
      }
      benefits: {
        Row: {
          created_at: string | null
          id: string
          monthly_cost_employee: number | null
          monthly_usage_value: number | null
          name: string
          policy_number: string | null
          provider: string | null
          status: string | null
          user_id: string
        }
        Insert: {
          created_at?: string | null
          id?: string
          monthly_cost_employee?: number | null
          monthly_usage_value?: number | null
          name: string
          policy_number?: string | null
          provider?: string | null
          status?: string | null
          user_id: string
        }
        Update: {
          created_at?: string | null
          id?: string
          monthly_cost_employee?: number | null
          monthly_usage_value?: number | null
          name?: string
          policy_number?: string | null
          provider?: string | null
          status?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "benefits_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "benefits_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "benefits_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "v_ativos_por_colaborador"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "benefits_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "v_ausencias_por_colaborador"
            referencedColumns: ["colaborador_id"]
          },
        ]
      }
      calibration_items: {
        Row: {
          calibrated_perf_box: number | null
          calibrated_pot_box: number | null
          calibrated_score: number | null
          created_at: string
          decided_at: string | null
          decided_by: string | null
          evaluee_id: string
          id: string
          original_perf_box: number | null
          original_pot_box: number | null
          original_score: number | null
          rationale: string | null
          session_id: string
          status: string
          updated_at: string
        }
        Insert: {
          calibrated_perf_box?: number | null
          calibrated_pot_box?: number | null
          calibrated_score?: number | null
          created_at?: string
          decided_at?: string | null
          decided_by?: string | null
          evaluee_id: string
          id?: string
          original_perf_box?: number | null
          original_pot_box?: number | null
          original_score?: number | null
          rationale?: string | null
          session_id: string
          status?: string
          updated_at?: string
        }
        Update: {
          calibrated_perf_box?: number | null
          calibrated_pot_box?: number | null
          calibrated_score?: number | null
          created_at?: string
          decided_at?: string | null
          decided_by?: string | null
          evaluee_id?: string
          id?: string
          original_perf_box?: number | null
          original_pot_box?: number | null
          original_score?: number | null
          rationale?: string | null
          session_id?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "calibration_items_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "calibration_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      calibration_participants: {
        Row: {
          created_at: string
          id: string
          role: string
          session_id: string
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          role?: string
          session_id: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: string
          session_id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "calibration_participants_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "calibration_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      calibration_sessions: {
        Row: {
          closed_at: string | null
          created_at: string
          created_by: string | null
          cycle_id: string
          department: string | null
          description: string | null
          facilitator_id: string
          id: string
          name: string
          notes: string | null
          scheduled_at: string | null
          status: string
          updated_at: string
        }
        Insert: {
          closed_at?: string | null
          created_at?: string
          created_by?: string | null
          cycle_id: string
          department?: string | null
          description?: string | null
          facilitator_id: string
          id?: string
          name: string
          notes?: string | null
          scheduled_at?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          closed_at?: string | null
          created_at?: string
          created_by?: string | null
          cycle_id?: string
          department?: string | null
          description?: string | null
          facilitator_id?: string
          id?: string
          name?: string
          notes?: string | null
          scheduled_at?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "calibration_sessions_cycle_id_fkey"
            columns: ["cycle_id"]
            isOneToOne: false
            referencedRelation: "evaluation_cycles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "calibration_sessions_cycle_id_fkey"
            columns: ["cycle_id"]
            isOneToOne: false
            referencedRelation: "v_avaliacoes_por_ciclo"
            referencedColumns: ["cycle_id"]
          },
        ]
      }
      candidate_applications: {
        Row: {
          applied_at: string
          candidate_id: string
          created_at: string
          id: string
          moved_at: string
          moved_by: string | null
          notes: string | null
          rating: number | null
          rejection_reason: string | null
          stage: string
          updated_at: string
          vacancy_id: string
        }
        Insert: {
          applied_at?: string
          candidate_id: string
          created_at?: string
          id?: string
          moved_at?: string
          moved_by?: string | null
          notes?: string | null
          rating?: number | null
          rejection_reason?: string | null
          stage?: string
          updated_at?: string
          vacancy_id: string
        }
        Update: {
          applied_at?: string
          candidate_id?: string
          created_at?: string
          id?: string
          moved_at?: string
          moved_by?: string | null
          notes?: string | null
          rating?: number | null
          rejection_reason?: string | null
          stage?: string
          updated_at?: string
          vacancy_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "candidate_applications_candidate_id_fkey"
            columns: ["candidate_id"]
            isOneToOne: false
            referencedRelation: "candidates"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "candidate_applications_vacancy_id_fkey"
            columns: ["vacancy_id"]
            isOneToOne: false
            referencedRelation: "v_recrutamento_pipeline"
            referencedColumns: ["vacancy_id"]
          },
          {
            foreignKeyName: "candidate_applications_vacancy_id_fkey"
            columns: ["vacancy_id"]
            isOneToOne: false
            referencedRelation: "vacancies"
            referencedColumns: ["id"]
          },
        ]
      }
      candidates: {
        Row: {
          cover_letter: string | null
          created_at: string
          current_position: string | null
          email: string
          full_name: string
          id: string
          linkedin_url: string | null
          location: string | null
          notes: string | null
          phone: string | null
          resume_url: string | null
          source: string | null
          tags: string[]
          updated_at: string
          user_id: string | null
          years_experience: number | null
        }
        Insert: {
          cover_letter?: string | null
          created_at?: string
          current_position?: string | null
          email: string
          full_name: string
          id?: string
          linkedin_url?: string | null
          location?: string | null
          notes?: string | null
          phone?: string | null
          resume_url?: string | null
          source?: string | null
          tags?: string[]
          updated_at?: string
          user_id?: string | null
          years_experience?: number | null
        }
        Update: {
          cover_letter?: string | null
          created_at?: string
          current_position?: string | null
          email?: string
          full_name?: string
          id?: string
          linkedin_url?: string | null
          location?: string | null
          notes?: string | null
          phone?: string | null
          resume_url?: string | null
          source?: string | null
          tags?: string[]
          updated_at?: string
          user_id?: string | null
          years_experience?: number | null
        }
        Relationships: []
      }
      career_paths: {
        Row: {
          created_at: string | null
          department: string | null
          description: string | null
          id: string
          name: string
        }
        Insert: {
          created_at?: string | null
          department?: string | null
          description?: string | null
          id?: string
          name: string
        }
        Update: {
          created_at?: string | null
          department?: string | null
          description?: string | null
          id?: string
          name?: string
        }
        Relationships: []
      }
      career_steps: {
        Row: {
          created_at: string | null
          evolution_tips: string | null
          id: string
          level_name: string
          order_index: number
          path_id: string
          requirements: Json | null
          salary_range_max: number | null
          salary_range_min: number | null
        }
        Insert: {
          created_at?: string | null
          evolution_tips?: string | null
          id?: string
          level_name: string
          order_index: number
          path_id: string
          requirements?: Json | null
          salary_range_max?: number | null
          salary_range_min?: number | null
        }
        Update: {
          created_at?: string | null
          evolution_tips?: string | null
          id?: string
          level_name?: string
          order_index?: number
          path_id?: string
          requirements?: Json | null
          salary_range_max?: number | null
          salary_range_min?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "career_steps_path_id_fkey"
            columns: ["path_id"]
            isOneToOne: false
            referencedRelation: "career_paths"
            referencedColumns: ["id"]
          },
        ]
      }
      cleanup_explain_log: {
        Row: {
          actual_time_ms: number | null
          created_at: string
          cutoff_used: string
          id: string
          index_scan_used: boolean
          plan_json: Json
          plan_text: string
          shared_buffers_hit: number | null
          shared_buffers_read: number | null
          target_table: string
          total_cost: number | null
          triggered_by: string | null
        }
        Insert: {
          actual_time_ms?: number | null
          created_at?: string
          cutoff_used: string
          id?: string
          index_scan_used?: boolean
          plan_json: Json
          plan_text: string
          shared_buffers_hit?: number | null
          shared_buffers_read?: number | null
          target_table: string
          total_cost?: number | null
          triggered_by?: string | null
        }
        Update: {
          actual_time_ms?: number | null
          created_at?: string
          cutoff_used?: string
          id?: string
          index_scan_used?: boolean
          plan_json?: Json
          plan_text?: string
          shared_buffers_hit?: number | null
          shared_buffers_read?: number | null
          target_table?: string
          total_cost?: number | null
          triggered_by?: string | null
        }
        Relationships: []
      }
      cleanup_run_log: {
        Row: {
          batches_run: number
          created_at: string
          deleted_rows: number
          duration_ms: number
          id: string
          notes: string | null
          table_name: string
          triggered_by: string | null
        }
        Insert: {
          batches_run?: number
          created_at?: string
          deleted_rows?: number
          duration_ms?: number
          id?: string
          notes?: string | null
          table_name: string
          triggered_by?: string | null
        }
        Update: {
          batches_run?: number
          created_at?: string
          deleted_rows?: number
          duration_ms?: number
          id?: string
          notes?: string | null
          table_name?: string
          triggered_by?: string | null
        }
        Relationships: []
      }
      climate_surveys: {
        Row: {
          auto_recur: boolean
          created_at: string
          created_by: string | null
          description: string | null
          end_date: string
          id: string
          is_anonymous: boolean
          last_generated_at: string | null
          name: string
          occurrence_number: number
          parent_survey_id: string | null
          recurrence: string
          sample_percent: number
          start_date: string
          status: Database["public"]["Enums"]["survey_status"]
          survey_kind: string
          updated_at: string
        }
        Insert: {
          auto_recur?: boolean
          created_at?: string
          created_by?: string | null
          description?: string | null
          end_date: string
          id?: string
          is_anonymous?: boolean
          last_generated_at?: string | null
          name: string
          occurrence_number?: number
          parent_survey_id?: string | null
          recurrence?: string
          sample_percent?: number
          start_date: string
          status?: Database["public"]["Enums"]["survey_status"]
          survey_kind?: string
          updated_at?: string
        }
        Update: {
          auto_recur?: boolean
          created_at?: string
          created_by?: string | null
          description?: string | null
          end_date?: string
          id?: string
          is_anonymous?: boolean
          last_generated_at?: string | null
          name?: string
          occurrence_number?: number
          parent_survey_id?: string | null
          recurrence?: string
          sample_percent?: number
          start_date?: string
          status?: Database["public"]["Enums"]["survey_status"]
          survey_kind?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "climate_surveys_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "climate_surveys_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "climate_surveys_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "v_ativos_por_colaborador"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "climate_surveys_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "v_ausencias_por_colaborador"
            referencedColumns: ["colaborador_id"]
          },
          {
            foreignKeyName: "climate_surveys_parent_survey_id_fkey"
            columns: ["parent_survey_id"]
            isOneToOne: false
            referencedRelation: "climate_surveys"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "climate_surveys_parent_survey_id_fkey"
            columns: ["parent_survey_id"]
            isOneToOne: false
            referencedRelation: "v_clima_por_pesquisa"
            referencedColumns: ["survey_id"]
          },
        ]
      }
      company_values: {
        Row: {
          color: string
          created_at: string
          created_by: string | null
          description: string | null
          icon: string
          id: string
          is_active: boolean
          name: string
          updated_at: string
        }
        Insert: {
          color?: string
          created_at?: string
          created_by?: string | null
          description?: string | null
          icon?: string
          id?: string
          is_active?: boolean
          name: string
          updated_at?: string
        }
        Update: {
          color?: string
          created_at?: string
          created_by?: string | null
          description?: string | null
          icon?: string
          id?: string
          is_active?: boolean
          name?: string
          updated_at?: string
        }
        Relationships: []
      }
      compensation_alert_log: {
        Row: {
          balance_min: number
          created_at: string
          id: string
          notes: string | null
          notified: boolean
          over_cap_min: number
          severity: string
          under_cap_min: number
          user_id: string
        }
        Insert: {
          balance_min: number
          created_at?: string
          id?: string
          notes?: string | null
          notified?: boolean
          over_cap_min?: number
          severity: string
          under_cap_min?: number
          user_id: string
        }
        Update: {
          balance_min?: number
          created_at?: string
          id?: string
          notes?: string | null
          notified?: boolean
          over_cap_min?: number
          severity?: string
          under_cap_min?: number
          user_id?: string
        }
        Relationships: []
      }
      competencies: {
        Row: {
          category: string | null
          created_at: string
          description: string | null
          id: string
          is_active: boolean
          name: string
          position: number
        }
        Insert: {
          category?: string | null
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean
          name: string
          position?: number
        }
        Update: {
          category?: string | null
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean
          name?: string
          position?: number
        }
        Relationships: []
      }
      cycle_competencies: {
        Row: {
          competency_id: string
          created_at: string
          cycle_id: string
          id: string
          position: number
          updated_at: string
          weight: number
        }
        Insert: {
          competency_id: string
          created_at?: string
          cycle_id: string
          id?: string
          position?: number
          updated_at?: string
          weight?: number
        }
        Update: {
          competency_id?: string
          created_at?: string
          cycle_id?: string
          id?: string
          position?: number
          updated_at?: string
          weight?: number
        }
        Relationships: [
          {
            foreignKeyName: "cycle_competencies_competency_id_fkey"
            columns: ["competency_id"]
            isOneToOne: false
            referencedRelation: "competencies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cycle_competencies_cycle_id_fkey"
            columns: ["cycle_id"]
            isOneToOne: false
            referencedRelation: "evaluation_cycles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cycle_competencies_cycle_id_fkey"
            columns: ["cycle_id"]
            isOneToOne: false
            referencedRelation: "v_avaliacoes_por_ciclo"
            referencedColumns: ["cycle_id"]
          },
        ]
      }
      departments: {
        Row: {
          created_at: string
          description: string | null
          id: string
          is_active: boolean
          manager_id: string | null
          name: string
          parent_id: string | null
          updated_at: string
        }
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean
          manager_id?: string | null
          name: string
          parent_id?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean
          manager_id?: string | null
          name?: string
          parent_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "departments_manager_id_fkey"
            columns: ["manager_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "departments_manager_id_fkey"
            columns: ["manager_id"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "departments_manager_id_fkey"
            columns: ["manager_id"]
            isOneToOne: false
            referencedRelation: "v_ativos_por_colaborador"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "departments_manager_id_fkey"
            columns: ["manager_id"]
            isOneToOne: false
            referencedRelation: "v_ausencias_por_colaborador"
            referencedColumns: ["colaborador_id"]
          },
          {
            foreignKeyName: "departments_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "departments"
            referencedColumns: ["id"]
          },
        ]
      }
      disciplinary_records: {
        Row: {
          created_at: string | null
          date: string
          id: string
          reason: string | null
          severity: string | null
          type: string
          user_id: string
        }
        Insert: {
          created_at?: string | null
          date: string
          id?: string
          reason?: string | null
          severity?: string | null
          type: string
          user_id: string
        }
        Update: {
          created_at?: string | null
          date?: string
          id?: string
          reason?: string | null
          severity?: string | null
          type?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "disciplinary_records_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "disciplinary_records_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "disciplinary_records_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "v_ativos_por_colaborador"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "disciplinary_records_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "v_ausencias_por_colaborador"
            referencedColumns: ["colaborador_id"]
          },
        ]
      }
      document_acknowledgments: {
        Row: {
          acknowledged_at: string
          document_id: string
          id: string
          ip_address: string | null
          user_id: string
          version_at_ack: string
        }
        Insert: {
          acknowledged_at?: string
          document_id: string
          id?: string
          ip_address?: string | null
          user_id: string
          version_at_ack: string
        }
        Update: {
          acknowledged_at?: string
          document_id?: string
          id?: string
          ip_address?: string | null
          user_id?: string
          version_at_ack?: string
        }
        Relationships: [
          {
            foreignKeyName: "document_acknowledgments_document_id_fkey"
            columns: ["document_id"]
            isOneToOne: false
            referencedRelation: "organization_documents"
            referencedColumns: ["id"]
          },
        ]
      }
      email_configurations: {
        Row: {
          created_at: string
          description: string | null
          is_secret: boolean
          key: string
          updated_at: string
          updated_by: string | null
          value: string
        }
        Insert: {
          created_at?: string
          description?: string | null
          is_secret?: boolean
          key: string
          updated_at?: string
          updated_by?: string | null
          value: string
        }
        Update: {
          created_at?: string
          description?: string | null
          is_secret?: boolean
          key?: string
          updated_at?: string
          updated_by?: string | null
          value?: string
        }
        Relationships: []
      }
      email_templates: {
        Row: {
          body_html: string
          body_text: string | null
          code: string
          created_at: string
          description: string | null
          id: string
          is_active: boolean
          locale: string
          subject: string
          updated_at: string
          updated_by: string | null
          variables: Json
        }
        Insert: {
          body_html: string
          body_text?: string | null
          code: string
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean
          locale?: string
          subject: string
          updated_at?: string
          updated_by?: string | null
          variables?: Json
        }
        Update: {
          body_html?: string
          body_text?: string | null
          code?: string
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean
          locale?: string
          subject?: string
          updated_at?: string
          updated_by?: string | null
          variables?: Json
        }
        Relationships: [
          {
            foreignKeyName: "email_templates_locale_fkey"
            columns: ["locale"]
            isOneToOne: false
            referencedRelation: "i18n_languages"
            referencedColumns: ["code"]
          },
        ]
      }
      employee_addresses: {
        Row: {
          address_type: string
          city: string
          complement: string | null
          country: string
          created_at: string
          id: string
          is_primary: boolean
          neighborhood: string | null
          number: string | null
          postal_code: string | null
          state: string | null
          street: string
          updated_at: string
          user_id: string
        }
        Insert: {
          address_type?: string
          city: string
          complement?: string | null
          country?: string
          created_at?: string
          id?: string
          is_primary?: boolean
          neighborhood?: string | null
          number?: string | null
          postal_code?: string | null
          state?: string | null
          street: string
          updated_at?: string
          user_id: string
        }
        Update: {
          address_type?: string
          city?: string
          complement?: string | null
          country?: string
          created_at?: string
          id?: string
          is_primary?: boolean
          neighborhood?: string | null
          number?: string | null
          postal_code?: string | null
          state?: string | null
          street?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "employee_addresses_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "employee_addresses_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "employee_addresses_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "v_ativos_por_colaborador"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "employee_addresses_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "v_ausencias_por_colaborador"
            referencedColumns: ["colaborador_id"]
          },
        ]
      }
      employee_dependents: {
        Row: {
          birth_date: string | null
          cpf: string | null
          created_at: string
          full_name: string
          id: string
          notes: string | null
          relationship: string
          updated_at: string
          user_id: string
        }
        Insert: {
          birth_date?: string | null
          cpf?: string | null
          created_at?: string
          full_name: string
          id?: string
          notes?: string | null
          relationship: string
          updated_at?: string
          user_id: string
        }
        Update: {
          birth_date?: string | null
          cpf?: string | null
          created_at?: string
          full_name?: string
          id?: string
          notes?: string | null
          relationship?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "employee_dependents_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "employee_dependents_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "employee_dependents_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "v_ativos_por_colaborador"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "employee_dependents_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "v_ausencias_por_colaborador"
            referencedColumns: ["colaborador_id"]
          },
        ]
      }
      employee_documents: {
        Row: {
          created_at: string
          doc_number: string
          doc_type: string
          expiry_date: string | null
          file_path: string | null
          id: string
          issue_date: string | null
          issuing_authority: string | null
          notes: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          doc_number: string
          doc_type: string
          expiry_date?: string | null
          file_path?: string | null
          id?: string
          issue_date?: string | null
          issuing_authority?: string | null
          notes?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          doc_number?: string
          doc_type?: string
          expiry_date?: string | null
          file_path?: string | null
          id?: string
          issue_date?: string | null
          issuing_authority?: string | null
          notes?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "employee_documents_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "employee_documents_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "employee_documents_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "v_ativos_por_colaborador"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "employee_documents_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "v_ausencias_por_colaborador"
            referencedColumns: ["colaborador_id"]
          },
        ]
      }
      employee_education: {
        Row: {
          course: string
          created_at: string
          degree_level: string
          end_year: number | null
          id: string
          institution: string
          is_completed: boolean
          start_year: number | null
          updated_at: string
          user_id: string
        }
        Insert: {
          course: string
          created_at?: string
          degree_level: string
          end_year?: number | null
          id?: string
          institution: string
          is_completed?: boolean
          start_year?: number | null
          updated_at?: string
          user_id: string
        }
        Update: {
          course?: string
          created_at?: string
          degree_level?: string
          end_year?: number | null
          id?: string
          institution?: string
          is_completed?: boolean
          start_year?: number | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "employee_education_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "employee_education_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "employee_education_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "v_ativos_por_colaborador"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "employee_education_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "v_ausencias_por_colaborador"
            referencedColumns: ["colaborador_id"]
          },
        ]
      }
      employee_emergency_contacts: {
        Row: {
          address: string | null
          created_at: string
          email: string | null
          full_name: string
          id: string
          is_primary: boolean
          phone_primary: string
          phone_secondary: string | null
          relationship: string
          updated_at: string
          user_id: string
        }
        Insert: {
          address?: string | null
          created_at?: string
          email?: string | null
          full_name: string
          id?: string
          is_primary?: boolean
          phone_primary: string
          phone_secondary?: string | null
          relationship: string
          updated_at?: string
          user_id: string
        }
        Update: {
          address?: string | null
          created_at?: string
          email?: string | null
          full_name?: string
          id?: string
          is_primary?: boolean
          phone_primary?: string
          phone_secondary?: string | null
          relationship?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "employee_emergency_contacts_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "employee_emergency_contacts_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "employee_emergency_contacts_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "v_ativos_por_colaborador"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "employee_emergency_contacts_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "v_ausencias_por_colaborador"
            referencedColumns: ["colaborador_id"]
          },
        ]
      }
      employee_languages: {
        Row: {
          created_at: string
          id: string
          is_native: boolean
          language_id: string
          reading_level: string
          speaking_level: string
          updated_at: string
          user_id: string
          writing_level: string
        }
        Insert: {
          created_at?: string
          id?: string
          is_native?: boolean
          language_id: string
          reading_level: string
          speaking_level: string
          updated_at?: string
          user_id: string
          writing_level: string
        }
        Update: {
          created_at?: string
          id?: string
          is_native?: boolean
          language_id?: string
          reading_level?: string
          speaking_level?: string
          updated_at?: string
          user_id?: string
          writing_level?: string
        }
        Relationships: [
          {
            foreignKeyName: "employee_languages_language_id_fkey"
            columns: ["language_id"]
            isOneToOne: false
            referencedRelation: "languages_catalog"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "employee_languages_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "employee_languages_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "employee_languages_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "v_ativos_por_colaborador"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "employee_languages_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "v_ausencias_por_colaborador"
            referencedColumns: ["colaborador_id"]
          },
        ]
      }
      employee_onboarding: {
        Row: {
          assigned_by: string | null
          buddy_id: string | null
          checklist_id: string
          completed_at: string | null
          created_at: string
          id: string
          notes: string | null
          process_type: string
          start_date: string
          status: string
          target_end_date: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          assigned_by?: string | null
          buddy_id?: string | null
          checklist_id: string
          completed_at?: string | null
          created_at?: string
          id?: string
          notes?: string | null
          process_type?: string
          start_date: string
          status?: string
          target_end_date?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          assigned_by?: string | null
          buddy_id?: string | null
          checklist_id?: string
          completed_at?: string | null
          created_at?: string
          id?: string
          notes?: string | null
          process_type?: string
          start_date?: string
          status?: string
          target_end_date?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "employee_onboarding_checklist_id_fkey"
            columns: ["checklist_id"]
            isOneToOne: false
            referencedRelation: "onboarding_checklists"
            referencedColumns: ["id"]
          },
        ]
      }
      employee_onboarding_tasks: {
        Row: {
          assigned_to: string | null
          attachments: Json
          completed_at: string | null
          completed_by: string | null
          created_at: string
          due_date: string | null
          employee_onboarding_id: string
          id: string
          notes: string | null
          status: string
          task_id: string
          updated_at: string
        }
        Insert: {
          assigned_to?: string | null
          attachments?: Json
          completed_at?: string | null
          completed_by?: string | null
          created_at?: string
          due_date?: string | null
          employee_onboarding_id: string
          id?: string
          notes?: string | null
          status?: string
          task_id: string
          updated_at?: string
        }
        Update: {
          assigned_to?: string | null
          attachments?: Json
          completed_at?: string | null
          completed_by?: string | null
          created_at?: string
          due_date?: string | null
          employee_onboarding_id?: string
          id?: string
          notes?: string | null
          status?: string
          task_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "employee_onboarding_tasks_employee_onboarding_id_fkey"
            columns: ["employee_onboarding_id"]
            isOneToOne: false
            referencedRelation: "employee_onboarding"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "employee_onboarding_tasks_employee_onboarding_id_fkey"
            columns: ["employee_onboarding_id"]
            isOneToOne: false
            referencedRelation: "v_onboarding_progresso"
            referencedColumns: ["onboarding_id"]
          },
          {
            foreignKeyName: "employee_onboarding_tasks_task_id_fkey"
            columns: ["task_id"]
            isOneToOne: false
            referencedRelation: "onboarding_tasks"
            referencedColumns: ["id"]
          },
        ]
      }
      employee_skills: {
        Row: {
          created_at: string
          id: string
          proficiency_level: number
          skill_id: string
          updated_at: string
          user_id: string
          years_of_experience: number | null
        }
        Insert: {
          created_at?: string
          id?: string
          proficiency_level?: number
          skill_id: string
          updated_at?: string
          user_id: string
          years_of_experience?: number | null
        }
        Update: {
          created_at?: string
          id?: string
          proficiency_level?: number
          skill_id?: string
          updated_at?: string
          user_id?: string
          years_of_experience?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "employee_skills_skill_id_fkey"
            columns: ["skill_id"]
            isOneToOne: false
            referencedRelation: "skills_catalog"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "employee_skills_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "employee_skills_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "employee_skills_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "v_ativos_por_colaborador"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "employee_skills_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "v_ausencias_por_colaborador"
            referencedColumns: ["colaborador_id"]
          },
        ]
      }
      employee_work_experience: {
        Row: {
          company: string
          created_at: string
          description: string | null
          end_date: string | null
          id: string
          is_current: boolean
          job_title: string
          start_date: string
          updated_at: string
          user_id: string
        }
        Insert: {
          company: string
          created_at?: string
          description?: string | null
          end_date?: string | null
          id?: string
          is_current?: boolean
          job_title: string
          start_date: string
          updated_at?: string
          user_id: string
        }
        Update: {
          company?: string
          created_at?: string
          description?: string | null
          end_date?: string | null
          id?: string
          is_current?: boolean
          job_title?: string
          start_date?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "employee_work_experience_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "employee_work_experience_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "employee_work_experience_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "v_ativos_por_colaborador"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "employee_work_experience_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "v_ausencias_por_colaborador"
            referencedColumns: ["colaborador_id"]
          },
        ]
      }
      employee_work_shifts: {
        Row: {
          assigned_by: string | null
          created_at: string
          effective_from: string
          effective_to: string | null
          id: string
          notes: string | null
          shift_id: string
          updated_at: string
          user_id: string
        }
        Insert: {
          assigned_by?: string | null
          created_at?: string
          effective_from?: string
          effective_to?: string | null
          id?: string
          notes?: string | null
          shift_id: string
          updated_at?: string
          user_id: string
        }
        Update: {
          assigned_by?: string | null
          created_at?: string
          effective_from?: string
          effective_to?: string | null
          id?: string
          notes?: string | null
          shift_id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "employee_work_shifts_shift_id_fkey"
            columns: ["shift_id"]
            isOneToOne: false
            referencedRelation: "work_shifts"
            referencedColumns: ["id"]
          },
        ]
      }
      employment_statuses: {
        Row: {
          created_at: string
          description: string | null
          id: string
          is_active: boolean
          name: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean
          name: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean
          name?: string
          updated_at?: string
        }
        Relationships: []
      }
      engagement_factors: {
        Row: {
          code: string
          created_at: string
          description: string | null
          id: string
          is_active: boolean
          name: string
          pillar_id: string
          position: number
          updated_at: string
        }
        Insert: {
          code: string
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean
          name: string
          pillar_id: string
          position?: number
          updated_at?: string
        }
        Update: {
          code?: string
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean
          name?: string
          pillar_id?: string
          position?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "engagement_factors_pillar_id_fkey"
            columns: ["pillar_id"]
            isOneToOne: false
            referencedRelation: "engagement_pillars"
            referencedColumns: ["id"]
          },
        ]
      }
      engagement_pillars: {
        Row: {
          code: string
          color: string | null
          created_at: string
          description: string | null
          id: string
          is_active: boolean
          name: string
          position: number
          updated_at: string
        }
        Insert: {
          code: string
          color?: string | null
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean
          name: string
          position?: number
          updated_at?: string
        }
        Update: {
          code?: string
          color?: string | null
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean
          name?: string
          position?: number
          updated_at?: string
        }
        Relationships: []
      }
      evaluation_cycles: {
        Row: {
          anonymous_peer: boolean
          anonymous_subordinate: boolean
          created_at: string
          created_by: string | null
          cycle_kind: string
          description: string | null
          end_date: string
          id: string
          max_peers: number
          name: string
          scale_max: number
          scale_min: number
          start_date: string
          status: Database["public"]["Enums"]["cycle_status"]
          submission_deadline: string | null
          updated_at: string
          weight_manager: number
          weight_peer: number
          weight_self: number
          weight_subordinate: number
        }
        Insert: {
          anonymous_peer?: boolean
          anonymous_subordinate?: boolean
          created_at?: string
          created_by?: string | null
          cycle_kind?: string
          description?: string | null
          end_date: string
          id?: string
          max_peers?: number
          name: string
          scale_max?: number
          scale_min?: number
          start_date: string
          status?: Database["public"]["Enums"]["cycle_status"]
          submission_deadline?: string | null
          updated_at?: string
          weight_manager?: number
          weight_peer?: number
          weight_self?: number
          weight_subordinate?: number
        }
        Update: {
          anonymous_peer?: boolean
          anonymous_subordinate?: boolean
          created_at?: string
          created_by?: string | null
          cycle_kind?: string
          description?: string | null
          end_date?: string
          id?: string
          max_peers?: number
          name?: string
          scale_max?: number
          scale_min?: number
          start_date?: string
          status?: Database["public"]["Enums"]["cycle_status"]
          submission_deadline?: string | null
          updated_at?: string
          weight_manager?: number
          weight_peer?: number
          weight_self?: number
          weight_subordinate?: number
        }
        Relationships: [
          {
            foreignKeyName: "evaluation_cycles_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "evaluation_cycles_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "evaluation_cycles_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "v_ativos_por_colaborador"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "evaluation_cycles_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "v_ausencias_por_colaborador"
            referencedColumns: ["colaborador_id"]
          },
        ]
      }
      evaluation_ratings: {
        Row: {
          comment: string | null
          competency_id: string
          created_at: string
          evaluation_id: string
          id: string
          rating: number
        }
        Insert: {
          comment?: string | null
          competency_id: string
          created_at?: string
          evaluation_id: string
          id?: string
          rating: number
        }
        Update: {
          comment?: string | null
          competency_id?: string
          created_at?: string
          evaluation_id?: string
          id?: string
          rating?: number
        }
        Relationships: [
          {
            foreignKeyName: "evaluation_ratings_competency_id_fkey"
            columns: ["competency_id"]
            isOneToOne: false
            referencedRelation: "competencies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "evaluation_ratings_evaluation_id_fkey"
            columns: ["evaluation_id"]
            isOneToOne: false
            referencedRelation: "evaluations"
            referencedColumns: ["id"]
          },
        ]
      }
      evaluations: {
        Row: {
          created_at: string
          cycle_id: string
          evaluator_id: string
          evaluee_id: string
          general_comment: string | null
          id: string
          is_anonymous: boolean
          overall_score: number | null
          status: Database["public"]["Enums"]["evaluation_status"]
          submitted_at: string | null
          type: Database["public"]["Enums"]["evaluation_type"]
          updated_at: string
          version: number
        }
        Insert: {
          created_at?: string
          cycle_id: string
          evaluator_id: string
          evaluee_id: string
          general_comment?: string | null
          id?: string
          is_anonymous?: boolean
          overall_score?: number | null
          status?: Database["public"]["Enums"]["evaluation_status"]
          submitted_at?: string | null
          type: Database["public"]["Enums"]["evaluation_type"]
          updated_at?: string
          version?: number
        }
        Update: {
          created_at?: string
          cycle_id?: string
          evaluator_id?: string
          evaluee_id?: string
          general_comment?: string | null
          id?: string
          is_anonymous?: boolean
          overall_score?: number | null
          status?: Database["public"]["Enums"]["evaluation_status"]
          submitted_at?: string | null
          type?: Database["public"]["Enums"]["evaluation_type"]
          updated_at?: string
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "evaluations_cycle_id_fkey"
            columns: ["cycle_id"]
            isOneToOne: false
            referencedRelation: "evaluation_cycles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "evaluations_cycle_id_fkey"
            columns: ["cycle_id"]
            isOneToOne: false
            referencedRelation: "v_avaliacoes_por_ciclo"
            referencedColumns: ["cycle_id"]
          },
          {
            foreignKeyName: "evaluations_evaluator_id_fkey"
            columns: ["evaluator_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "evaluations_evaluator_id_fkey"
            columns: ["evaluator_id"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "evaluations_evaluator_id_fkey"
            columns: ["evaluator_id"]
            isOneToOne: false
            referencedRelation: "v_ativos_por_colaborador"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "evaluations_evaluator_id_fkey"
            columns: ["evaluator_id"]
            isOneToOne: false
            referencedRelation: "v_ausencias_por_colaborador"
            referencedColumns: ["colaborador_id"]
          },
          {
            foreignKeyName: "evaluations_evaluee_id_fkey"
            columns: ["evaluee_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "evaluations_evaluee_id_fkey"
            columns: ["evaluee_id"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "evaluations_evaluee_id_fkey"
            columns: ["evaluee_id"]
            isOneToOne: false
            referencedRelation: "v_ativos_por_colaborador"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "evaluations_evaluee_id_fkey"
            columns: ["evaluee_id"]
            isOneToOne: false
            referencedRelation: "v_ausencias_por_colaborador"
            referencedColumns: ["colaborador_id"]
          },
        ]
      }
      feature_flags: {
        Row: {
          created_at: string
          description: string | null
          enabled: boolean
          id: string
          key: string
          rollout_percentage: number
          updated_at: string
        }
        Insert: {
          created_at?: string
          description?: string | null
          enabled?: boolean
          id?: string
          key: string
          rollout_percentage?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          enabled?: boolean
          id?: string
          key?: string
          rollout_percentage?: number
          updated_at?: string
        }
        Relationships: []
      }
      feedback_reactions: {
        Row: {
          created_at: string
          emoji: string
          feedback_id: string
          id: string
          user_id: string
        }
        Insert: {
          created_at?: string
          emoji: string
          feedback_id: string
          id?: string
          user_id: string
        }
        Update: {
          created_at?: string
          emoji?: string
          feedback_id?: string
          id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "feedback_reactions_feedback_id_fkey"
            columns: ["feedback_id"]
            isOneToOne: false
            referencedRelation: "feedbacks"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "feedback_reactions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "feedback_reactions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "feedback_reactions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "v_ativos_por_colaborador"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "feedback_reactions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "v_ausencias_por_colaborador"
            referencedColumns: ["colaborador_id"]
          },
        ]
      }
      feedbacks: {
        Row: {
          created_at: string
          from_id: string
          id: string
          is_public: boolean
          message: string
          to_id: string
          type: Database["public"]["Enums"]["feedback_type"]
        }
        Insert: {
          created_at?: string
          from_id: string
          id?: string
          is_public?: boolean
          message: string
          to_id: string
          type: Database["public"]["Enums"]["feedback_type"]
        }
        Update: {
          created_at?: string
          from_id?: string
          id?: string
          is_public?: boolean
          message?: string
          to_id?: string
          type?: Database["public"]["Enums"]["feedback_type"]
        }
        Relationships: [
          {
            foreignKeyName: "feedbacks_from_id_fkey"
            columns: ["from_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "feedbacks_from_id_fkey"
            columns: ["from_id"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "feedbacks_from_id_fkey"
            columns: ["from_id"]
            isOneToOne: false
            referencedRelation: "v_ativos_por_colaborador"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "feedbacks_from_id_fkey"
            columns: ["from_id"]
            isOneToOne: false
            referencedRelation: "v_ausencias_por_colaborador"
            referencedColumns: ["colaborador_id"]
          },
          {
            foreignKeyName: "feedbacks_to_id_fkey"
            columns: ["to_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "feedbacks_to_id_fkey"
            columns: ["to_id"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "feedbacks_to_id_fkey"
            columns: ["to_id"]
            isOneToOne: false
            referencedRelation: "v_ativos_por_colaborador"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "feedbacks_to_id_fkey"
            columns: ["to_id"]
            isOneToOne: false
            referencedRelation: "v_ausencias_por_colaborador"
            referencedColumns: ["colaborador_id"]
          },
        ]
      }
      holidays: {
        Row: {
          created_at: string
          created_by: string | null
          date: string
          id: string
          is_working_day: boolean
          name: string
          scope: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          date: string
          id?: string
          is_working_day?: boolean
          name: string
          scope?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          date?: string
          id?: string
          is_working_day?: boolean
          name?: string
          scope?: string
          updated_at?: string
        }
        Relationships: []
      }
      i18n_languages: {
        Row: {
          code: string
          created_at: string
          is_active: boolean
          is_default: boolean
          name: string
          native_name: string
          updated_at: string
        }
        Insert: {
          code: string
          created_at?: string
          is_active?: boolean
          is_default?: boolean
          name: string
          native_name: string
          updated_at?: string
        }
        Update: {
          code?: string
          created_at?: string
          is_active?: boolean
          is_default?: boolean
          name?: string
          native_name?: string
          updated_at?: string
        }
        Relationships: []
      }
      i18n_translations: {
        Row: {
          created_at: string
          description: string | null
          id: string
          key: string
          language_code: string
          namespace: string
          updated_at: string
          updated_by: string | null
          value: string
        }
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          key: string
          language_code: string
          namespace?: string
          updated_at?: string
          updated_by?: string | null
          value: string
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          key?: string
          language_code?: string
          namespace?: string
          updated_at?: string
          updated_by?: string | null
          value?: string
        }
        Relationships: [
          {
            foreignKeyName: "i18n_translations_language_code_fkey"
            columns: ["language_code"]
            isOneToOne: false
            referencedRelation: "i18n_languages"
            referencedColumns: ["code"]
          },
        ]
      }
      interview_feedback: {
        Row: {
          concerns: string | null
          created_at: string
          cultural_score: number | null
          id: string
          interview_id: string
          interviewer_id: string
          notes: string | null
          recommendation: string
          strengths: string | null
          technical_score: number | null
          updated_at: string
        }
        Insert: {
          concerns?: string | null
          created_at?: string
          cultural_score?: number | null
          id?: string
          interview_id: string
          interviewer_id: string
          notes?: string | null
          recommendation: string
          strengths?: string | null
          technical_score?: number | null
          updated_at?: string
        }
        Update: {
          concerns?: string | null
          created_at?: string
          cultural_score?: number | null
          id?: string
          interview_id?: string
          interviewer_id?: string
          notes?: string | null
          recommendation?: string
          strengths?: string | null
          technical_score?: number | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "interview_feedback_interview_id_fkey"
            columns: ["interview_id"]
            isOneToOne: false
            referencedRelation: "interviews"
            referencedColumns: ["id"]
          },
        ]
      }
      interviews: {
        Row: {
          application_id: string
          created_at: string
          created_by: string | null
          duration_minutes: number
          id: string
          interviewers: string[]
          location_or_url: string | null
          mode: string
          notes: string | null
          round_number: number
          scheduled_at: string
          status: string
          updated_at: string
        }
        Insert: {
          application_id: string
          created_at?: string
          created_by?: string | null
          duration_minutes?: number
          id?: string
          interviewers?: string[]
          location_or_url?: string | null
          mode?: string
          notes?: string | null
          round_number?: number
          scheduled_at: string
          status?: string
          updated_at?: string
        }
        Update: {
          application_id?: string
          created_at?: string
          created_by?: string | null
          duration_minutes?: number
          id?: string
          interviewers?: string[]
          location_or_url?: string | null
          mode?: string
          notes?: string | null
          round_number?: number
          scheduled_at?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "interviews_application_id_fkey"
            columns: ["application_id"]
            isOneToOne: false
            referencedRelation: "candidate_applications"
            referencedColumns: ["id"]
          },
        ]
      }
      job_titles: {
        Row: {
          created_at: string
          description: string | null
          id: string
          is_active: boolean
          name: string
          seniority_level: number | null
          updated_at: string
        }
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean
          name: string
          seniority_level?: number | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean
          name?: string
          seniority_level?: number | null
          updated_at?: string
        }
        Relationships: []
      }
      key_result_updates: {
        Row: {
          comment: string | null
          created_at: string
          id: string
          key_result_id: string
          new_value: number
          previous_value: number
          user_id: string
        }
        Insert: {
          comment?: string | null
          created_at?: string
          id?: string
          key_result_id: string
          new_value: number
          previous_value: number
          user_id: string
        }
        Update: {
          comment?: string | null
          created_at?: string
          id?: string
          key_result_id?: string
          new_value?: number
          previous_value?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "key_result_updates_key_result_id_fkey"
            columns: ["key_result_id"]
            isOneToOne: false
            referencedRelation: "key_results"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "key_result_updates_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "key_result_updates_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "key_result_updates_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "v_ativos_por_colaborador"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "key_result_updates_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "v_ausencias_por_colaborador"
            referencedColumns: ["colaborador_id"]
          },
        ]
      }
      key_results: {
        Row: {
          created_at: string
          current_value: number
          id: string
          metric: string | null
          objective_id: string
          progress: number
          start_value: number
          target_value: number
          title: string
          updated_at: string
          version: number
        }
        Insert: {
          created_at?: string
          current_value?: number
          id?: string
          metric?: string | null
          objective_id: string
          progress?: number
          start_value?: number
          target_value: number
          title: string
          updated_at?: string
          version?: number
        }
        Update: {
          created_at?: string
          current_value?: number
          id?: string
          metric?: string | null
          objective_id?: string
          progress?: number
          start_value?: number
          target_value?: number
          title?: string
          updated_at?: string
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "key_results_objective_id_fkey"
            columns: ["objective_id"]
            isOneToOne: false
            referencedRelation: "objectives"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "key_results_objective_id_fkey"
            columns: ["objective_id"]
            isOneToOne: false
            referencedRelation: "v_okr_progresso"
            referencedColumns: ["objetivo_id"]
          },
        ]
      }
      languages_catalog: {
        Row: {
          code: string
          created_at: string
          id: string
          is_active: boolean
          name: string
          updated_at: string
        }
        Insert: {
          code: string
          created_at?: string
          id?: string
          is_active?: boolean
          name: string
          updated_at?: string
        }
        Update: {
          code?: string
          created_at?: string
          id?: string
          is_active?: boolean
          name?: string
          updated_at?: string
        }
        Relationships: []
      }
      learning_badges: {
        Row: {
          awarded_at: string
          badge_key: string
          icon: string | null
          id: string
          label: string
          user_id: string
        }
        Insert: {
          awarded_at?: string
          badge_key: string
          icon?: string | null
          id?: string
          label: string
          user_id: string
        }
        Update: {
          awarded_at?: string
          badge_key?: string
          icon?: string | null
          id?: string
          label?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "learning_badges_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "learning_badges_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "learning_badges_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "v_ativos_por_colaborador"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "learning_badges_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "v_ausencias_por_colaborador"
            referencedColumns: ["colaborador_id"]
          },
        ]
      }
      learning_path_enrollments: {
        Row: {
          completed_at: string | null
          created_at: string
          enrolled_at: string
          id: string
          path_id: string
          progress: number
          status: string
          updated_at: string
          user_id: string
        }
        Insert: {
          completed_at?: string | null
          created_at?: string
          enrolled_at?: string
          id?: string
          path_id: string
          progress?: number
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          completed_at?: string | null
          created_at?: string
          enrolled_at?: string
          id?: string
          path_id?: string
          progress?: number
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "learning_path_enrollments_path_id_fkey"
            columns: ["path_id"]
            isOneToOne: false
            referencedRelation: "learning_paths"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "learning_path_enrollments_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "learning_path_enrollments_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "learning_path_enrollments_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "v_ativos_por_colaborador"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "learning_path_enrollments_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "v_ausencias_por_colaborador"
            referencedColumns: ["colaborador_id"]
          },
        ]
      }
      learning_path_items: {
        Row: {
          created_at: string
          id: string
          is_required: boolean
          path_id: string
          position: number
          training_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          is_required?: boolean
          path_id: string
          position?: number
          training_id: string
        }
        Update: {
          created_at?: string
          id?: string
          is_required?: boolean
          path_id?: string
          position?: number
          training_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "learning_path_items_path_id_fkey"
            columns: ["path_id"]
            isOneToOne: false
            referencedRelation: "learning_paths"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "learning_path_items_training_id_fkey"
            columns: ["training_id"]
            isOneToOne: false
            referencedRelation: "trainings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "learning_path_items_training_id_fkey"
            columns: ["training_id"]
            isOneToOne: false
            referencedRelation: "v_treinamentos_por_status"
            referencedColumns: ["treinamento_id"]
          },
        ]
      }
      learning_paths: {
        Row: {
          category: string | null
          cover_url: string | null
          created_at: string
          created_by: string | null
          description: string | null
          id: string
          is_published: boolean
          points_reward: number
          title: string
          updated_at: string
        }
        Insert: {
          category?: string | null
          cover_url?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          is_published?: boolean
          points_reward?: number
          title: string
          updated_at?: string
        }
        Update: {
          category?: string | null
          cover_url?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          is_published?: boolean
          points_reward?: number
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      learning_points_log: {
        Row: {
          created_at: string
          id: string
          points: number
          reason: string
          source_id: string | null
          source_type: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          points: number
          reason: string
          source_id?: string | null
          source_type: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          points?: number
          reason?: string
          source_id?: string | null
          source_type?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "learning_points_log_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "learning_points_log_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "learning_points_log_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "v_ativos_por_colaborador"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "learning_points_log_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "v_ausencias_por_colaborador"
            referencedColumns: ["colaborador_id"]
          },
        ]
      }
      leave_approvals: {
        Row: {
          absence_id: string
          approver_id: string | null
          approver_role: string
          comment: string | null
          created_at: string
          decided_at: string | null
          id: string
          level: number
          status: string
          updated_at: string
        }
        Insert: {
          absence_id: string
          approver_id?: string | null
          approver_role: string
          comment?: string | null
          created_at?: string
          decided_at?: string | null
          id?: string
          level: number
          status?: string
          updated_at?: string
        }
        Update: {
          absence_id?: string
          approver_id?: string | null
          approver_role?: string
          comment?: string | null
          created_at?: string
          decided_at?: string | null
          id?: string
          level?: number
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "leave_approvals_absence_id_fkey"
            columns: ["absence_id"]
            isOneToOne: false
            referencedRelation: "absences"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "leave_approvals_absence_id_fkey"
            columns: ["absence_id"]
            isOneToOne: false
            referencedRelation: "v_ausencias_calendar"
            referencedColumns: ["absence_id"]
          },
        ]
      }
      leave_entitlements: {
        Row: {
          carried_over_days: number
          created_at: string
          created_by: string | null
          entitled_days: number
          id: string
          leave_type_id: string
          notes: string | null
          period_year: number
          updated_at: string
          user_id: string
        }
        Insert: {
          carried_over_days?: number
          created_at?: string
          created_by?: string | null
          entitled_days?: number
          id?: string
          leave_type_id: string
          notes?: string | null
          period_year: number
          updated_at?: string
          user_id: string
        }
        Update: {
          carried_over_days?: number
          created_at?: string
          created_by?: string | null
          entitled_days?: number
          id?: string
          leave_type_id?: string
          notes?: string | null
          period_year?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "leave_entitlements_leave_type_id_fkey"
            columns: ["leave_type_id"]
            isOneToOne: false
            referencedRelation: "leave_types"
            referencedColumns: ["id"]
          },
        ]
      }
      leave_request_comments: {
        Row: {
          absence_id: string
          author_id: string
          comment: string
          created_at: string
          id: string
          updated_at: string
        }
        Insert: {
          absence_id: string
          author_id: string
          comment: string
          created_at?: string
          id?: string
          updated_at?: string
        }
        Update: {
          absence_id?: string
          author_id?: string
          comment?: string
          created_at?: string
          id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "leave_request_comments_absence_id_fkey"
            columns: ["absence_id"]
            isOneToOne: false
            referencedRelation: "absences"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "leave_request_comments_absence_id_fkey"
            columns: ["absence_id"]
            isOneToOne: false
            referencedRelation: "v_ausencias_calendar"
            referencedColumns: ["absence_id"]
          },
        ]
      }
      leave_request_days: {
        Row: {
          absence_id: string
          created_at: string
          duration: number
          id: string
          period: string
          updated_at: string
          work_date: string
        }
        Insert: {
          absence_id: string
          created_at?: string
          duration?: number
          id?: string
          period?: string
          updated_at?: string
          work_date: string
        }
        Update: {
          absence_id?: string
          created_at?: string
          duration?: number
          id?: string
          period?: string
          updated_at?: string
          work_date?: string
        }
        Relationships: [
          {
            foreignKeyName: "leave_request_days_absence_id_fkey"
            columns: ["absence_id"]
            isOneToOne: false
            referencedRelation: "absences"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "leave_request_days_absence_id_fkey"
            columns: ["absence_id"]
            isOneToOne: false
            referencedRelation: "v_ausencias_calendar"
            referencedColumns: ["absence_id"]
          },
        ]
      }
      leave_types: {
        Row: {
          code: string
          color: string
          counts_as_worked: boolean
          created_at: string
          default_annual_days: number
          description: string | null
          id: string
          is_active: boolean
          is_paid: boolean
          name: string
          requires_approval: boolean
          requires_attachment: boolean
          updated_at: string
        }
        Insert: {
          code: string
          color?: string
          counts_as_worked?: boolean
          created_at?: string
          default_annual_days?: number
          description?: string | null
          id?: string
          is_active?: boolean
          is_paid?: boolean
          name: string
          requires_approval?: boolean
          requires_attachment?: boolean
          updated_at?: string
        }
        Update: {
          code?: string
          color?: string
          counts_as_worked?: boolean
          created_at?: string
          default_annual_days?: number
          description?: string | null
          id?: string
          is_active?: boolean
          is_paid?: boolean
          name?: string
          requires_approval?: boolean
          requires_attachment?: boolean
          updated_at?: string
        }
        Relationships: []
      }
      locations: {
        Row: {
          address: string | null
          city: string | null
          country: string
          created_at: string
          id: string
          is_active: boolean
          name: string
          phone: string | null
          state: string | null
          updated_at: string
        }
        Insert: {
          address?: string | null
          city?: string | null
          country?: string
          created_at?: string
          id?: string
          is_active?: boolean
          name: string
          phone?: string | null
          state?: string | null
          updated_at?: string
        }
        Update: {
          address?: string | null
          city?: string | null
          country?: string
          created_at?: string
          id?: string
          is_active?: boolean
          name?: string
          phone?: string | null
          state?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      nine_box_configs: {
        Row: {
          created_at: string
          created_by: string | null
          id: string
          is_default: boolean
          name: string
          perf_axis_label: string
          perf_low_max: number
          perf_mid_max: number
          pot_axis_label: string
          pot_low_max: number
          pot_mid_max: number
          quadrant_labels: Json
          updated_at: string
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          id?: string
          is_default?: boolean
          name: string
          perf_axis_label?: string
          perf_low_max?: number
          perf_mid_max?: number
          pot_axis_label?: string
          pot_low_max?: number
          pot_mid_max?: number
          quadrant_labels?: Json
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          id?: string
          is_default?: boolean
          name?: string
          perf_axis_label?: string
          perf_low_max?: number
          perf_mid_max?: number
          pot_axis_label?: string
          pot_low_max?: number
          pot_mid_max?: number
          quadrant_labels?: Json
          updated_at?: string
        }
        Relationships: []
      }
      nine_box_placements: {
        Row: {
          config_id: string | null
          created_at: string
          cycle_id: string
          id: string
          notes: string | null
          perf_box: number
          perf_score: number | null
          placed_by: string | null
          pot_box: number
          pot_score: number | null
          updated_at: string
          user_id: string
        }
        Insert: {
          config_id?: string | null
          created_at?: string
          cycle_id: string
          id?: string
          notes?: string | null
          perf_box: number
          perf_score?: number | null
          placed_by?: string | null
          pot_box: number
          pot_score?: number | null
          updated_at?: string
          user_id: string
        }
        Update: {
          config_id?: string | null
          created_at?: string
          cycle_id?: string
          id?: string
          notes?: string | null
          perf_box?: number
          perf_score?: number | null
          placed_by?: string | null
          pot_box?: number
          pot_score?: number | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "nine_box_placements_config_id_fkey"
            columns: ["config_id"]
            isOneToOne: false
            referencedRelation: "nine_box_configs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "nine_box_placements_cycle_id_fkey"
            columns: ["cycle_id"]
            isOneToOne: false
            referencedRelation: "evaluation_cycles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "nine_box_placements_cycle_id_fkey"
            columns: ["cycle_id"]
            isOneToOne: false
            referencedRelation: "v_avaliacoes_por_ciclo"
            referencedColumns: ["cycle_id"]
          },
        ]
      }
      medical_certificates: {
        Row: {
          anexo_path: string | null
          cid: string | null
          created_at: string
          data_inicial: string
          dias_afastamento: number
          id: string
          idempotency_key: string | null
          medico_crm: string | null
          medico_nome: string | null
          observacao: string | null
          observacao_rh: string | null
          status: string
          tipo: string
          updated_at: string
          user_id: string
          validado_em: string | null
          validador_id: string | null
        }
        Insert: {
          anexo_path?: string | null
          cid?: string | null
          created_at?: string
          data_inicial: string
          dias_afastamento: number
          id?: string
          idempotency_key?: string | null
          medico_crm?: string | null
          medico_nome?: string | null
          observacao?: string | null
          observacao_rh?: string | null
          status?: string
          tipo: string
          updated_at?: string
          user_id: string
          validado_em?: string | null
          validador_id?: string | null
        }
        Update: {
          anexo_path?: string | null
          cid?: string | null
          created_at?: string
          data_inicial?: string
          dias_afastamento?: number
          id?: string
          idempotency_key?: string | null
          medico_crm?: string | null
          medico_nome?: string | null
          observacao?: string | null
          observacao_rh?: string | null
          status?: string
          tipo?: string
          updated_at?: string
          user_id?: string
          validado_em?: string | null
          validador_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "medical_certificates_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "medical_certificates_validador_id_fkey"
            columns: ["validador_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      notification_rate_limit_hits: {
        Row: {
          actor_id: string | null
          created_at: string
          hit_count: number
          id: string
          title: string
          type: string
          user_id: string
          window_start: string
        }
        Insert: {
          actor_id?: string | null
          created_at?: string
          hit_count: number
          id?: string
          title: string
          type: string
          user_id: string
          window_start: string
        }
        Update: {
          actor_id?: string | null
          created_at?: string
          hit_count?: number
          id?: string
          title?: string
          type?: string
          user_id?: string
          window_start?: string
        }
        Relationships: []
      }
      notification_rate_limits: {
        Row: {
          count: number
          user_id: string
          window_start: string
        }
        Insert: {
          count?: number
          user_id: string
          window_start: string
        }
        Update: {
          count?: number
          user_id?: string
          window_start?: string
        }
        Relationships: []
      }
      notifications: {
        Row: {
          created_at: string
          id: string
          link: string | null
          message: string | null
          read: boolean
          title: string
          type: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          link?: string | null
          message?: string | null
          read?: boolean
          title: string
          type: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          link?: string | null
          message?: string | null
          read?: boolean
          title?: string
          type?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notifications_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notifications_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notifications_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "v_ativos_por_colaborador"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "notifications_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "v_ausencias_por_colaborador"
            referencedColumns: ["colaborador_id"]
          },
        ]
      }
      objectives: {
        Row: {
          created_at: string
          description: string | null
          end_date: string | null
          id: string
          owner_id: string
          period: string
          progress: number
          scope: Database["public"]["Enums"]["objective_scope"]
          start_date: string | null
          status: Database["public"]["Enums"]["objective_status"]
          team: string | null
          title: string
          updated_at: string
          version: number
        }
        Insert: {
          created_at?: string
          description?: string | null
          end_date?: string | null
          id?: string
          owner_id: string
          period: string
          progress?: number
          scope?: Database["public"]["Enums"]["objective_scope"]
          start_date?: string | null
          status?: Database["public"]["Enums"]["objective_status"]
          team?: string | null
          title: string
          updated_at?: string
          version?: number
        }
        Update: {
          created_at?: string
          description?: string | null
          end_date?: string | null
          id?: string
          owner_id?: string
          period?: string
          progress?: number
          scope?: Database["public"]["Enums"]["objective_scope"]
          start_date?: string | null
          status?: Database["public"]["Enums"]["objective_status"]
          team?: string | null
          title?: string
          updated_at?: string
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "objectives_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "objectives_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "objectives_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: false
            referencedRelation: "v_ativos_por_colaborador"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "objectives_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: false
            referencedRelation: "v_ausencias_por_colaborador"
            referencedColumns: ["colaborador_id"]
          },
        ]
      }
      onboarding_checklists: {
        Row: {
          created_at: string
          created_by: string | null
          department_id: string | null
          description: string | null
          id: string
          is_active: boolean
          is_default: boolean
          name: string
          process_type: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          department_id?: string | null
          description?: string | null
          id?: string
          is_active?: boolean
          is_default?: boolean
          name: string
          process_type?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          department_id?: string | null
          description?: string | null
          id?: string
          is_active?: boolean
          is_default?: boolean
          name?: string
          process_type?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "onboarding_checklists_department_id_fkey"
            columns: ["department_id"]
            isOneToOne: false
            referencedRelation: "departments"
            referencedColumns: ["id"]
          },
        ]
      }
      onboarding_tasks: {
        Row: {
          category: string
          checklist_id: string
          created_at: string
          description: string | null
          due_days_after_start: number
          id: string
          is_mandatory: boolean
          order_index: number
          responsible_role: string
          title: string
          updated_at: string
        }
        Insert: {
          category?: string
          checklist_id: string
          created_at?: string
          description?: string | null
          due_days_after_start?: number
          id?: string
          is_mandatory?: boolean
          order_index?: number
          responsible_role?: string
          title: string
          updated_at?: string
        }
        Update: {
          category?: string
          checklist_id?: string
          created_at?: string
          description?: string | null
          due_days_after_start?: number
          id?: string
          is_mandatory?: boolean
          order_index?: number
          responsible_role?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "onboarding_tasks_checklist_id_fkey"
            columns: ["checklist_id"]
            isOneToOne: false
            referencedRelation: "onboarding_checklists"
            referencedColumns: ["id"]
          },
        ]
      }
      one_on_one_actions: {
        Row: {
          assignee_id: string | null
          completed: boolean
          created_at: string
          due_date: string | null
          id: string
          meeting_id: string
          title: string
        }
        Insert: {
          assignee_id?: string | null
          completed?: boolean
          created_at?: string
          due_date?: string | null
          id?: string
          meeting_id: string
          title: string
        }
        Update: {
          assignee_id?: string | null
          completed?: boolean
          created_at?: string
          due_date?: string | null
          id?: string
          meeting_id?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "one_on_one_actions_assignee_id_fkey"
            columns: ["assignee_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "one_on_one_actions_assignee_id_fkey"
            columns: ["assignee_id"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "one_on_one_actions_assignee_id_fkey"
            columns: ["assignee_id"]
            isOneToOne: false
            referencedRelation: "v_ativos_por_colaborador"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "one_on_one_actions_assignee_id_fkey"
            columns: ["assignee_id"]
            isOneToOne: false
            referencedRelation: "v_ausencias_por_colaborador"
            referencedColumns: ["colaborador_id"]
          },
          {
            foreignKeyName: "one_on_one_actions_meeting_id_fkey"
            columns: ["meeting_id"]
            isOneToOne: false
            referencedRelation: "one_on_ones"
            referencedColumns: ["id"]
          },
        ]
      }
      one_on_one_topics: {
        Row: {
          created_at: string
          created_by: string
          discussed: boolean
          id: string
          meeting_id: string
          title: string
        }
        Insert: {
          created_at?: string
          created_by: string
          discussed?: boolean
          id?: string
          meeting_id: string
          title: string
        }
        Update: {
          created_at?: string
          created_by?: string
          discussed?: boolean
          id?: string
          meeting_id?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "one_on_one_topics_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "one_on_one_topics_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "one_on_one_topics_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "v_ativos_por_colaborador"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "one_on_one_topics_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "v_ausencias_por_colaborador"
            referencedColumns: ["colaborador_id"]
          },
          {
            foreignKeyName: "one_on_one_topics_meeting_id_fkey"
            columns: ["meeting_id"]
            isOneToOne: false
            referencedRelation: "one_on_ones"
            referencedColumns: ["id"]
          },
        ]
      }
      one_on_ones: {
        Row: {
          confirmed_at: string | null
          created_at: string
          duration_minutes: number
          id: string
          manager_id: string
          notes: string | null
          report_id: string
          scheduled_at: string
          status: Database["public"]["Enums"]["meeting_status"]
          updated_at: string
        }
        Insert: {
          confirmed_at?: string | null
          created_at?: string
          duration_minutes?: number
          id?: string
          manager_id: string
          notes?: string | null
          report_id: string
          scheduled_at: string
          status?: Database["public"]["Enums"]["meeting_status"]
          updated_at?: string
        }
        Update: {
          confirmed_at?: string | null
          created_at?: string
          duration_minutes?: number
          id?: string
          manager_id?: string
          notes?: string | null
          report_id?: string
          scheduled_at?: string
          status?: Database["public"]["Enums"]["meeting_status"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "one_on_ones_manager_id_fkey"
            columns: ["manager_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "one_on_ones_manager_id_fkey"
            columns: ["manager_id"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "one_on_ones_manager_id_fkey"
            columns: ["manager_id"]
            isOneToOne: false
            referencedRelation: "v_ativos_por_colaborador"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "one_on_ones_manager_id_fkey"
            columns: ["manager_id"]
            isOneToOne: false
            referencedRelation: "v_ausencias_por_colaborador"
            referencedColumns: ["colaborador_id"]
          },
          {
            foreignKeyName: "one_on_ones_report_id_fkey"
            columns: ["report_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "one_on_ones_report_id_fkey"
            columns: ["report_id"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "one_on_ones_report_id_fkey"
            columns: ["report_id"]
            isOneToOne: false
            referencedRelation: "v_ativos_por_colaborador"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "one_on_ones_report_id_fkey"
            columns: ["report_id"]
            isOneToOne: false
            referencedRelation: "v_ausencias_por_colaborador"
            referencedColumns: ["colaborador_id"]
          },
        ]
      }
      organization_documents: {
        Row: {
          archived_at: string | null
          audience: string
          category: string
          content: string | null
          created_at: string
          created_by: string | null
          description: string | null
          document_type: string
          external_url: string | null
          file_url: string | null
          id: string
          is_active: boolean
          published_at: string | null
          requires_acknowledgment: boolean
          title: string
          updated_at: string
          version: string
        }
        Insert: {
          archived_at?: string | null
          audience?: string
          category?: string
          content?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          document_type?: string
          external_url?: string | null
          file_url?: string | null
          id?: string
          is_active?: boolean
          published_at?: string | null
          requires_acknowledgment?: boolean
          title: string
          updated_at?: string
          version?: string
        }
        Update: {
          archived_at?: string | null
          audience?: string
          category?: string
          content?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          document_type?: string
          external_url?: string | null
          file_url?: string | null
          id?: string
          is_active?: boolean
          published_at?: string | null
          requires_acknowledgment?: boolean
          title?: string
          updated_at?: string
          version?: string
        }
        Relationships: []
      }
      organization_settings: {
        Row: {
          created_at: string
          description: string | null
          key: string
          updated_at: string
          updated_by: string | null
          value: string
        }
        Insert: {
          created_at?: string
          description?: string | null
          key: string
          updated_at?: string
          updated_by?: string | null
          value?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          key?: string
          updated_at?: string
          updated_by?: string | null
          value?: string
        }
        Relationships: []
      }
      pay_grades: {
        Row: {
          created_at: string
          currency: string
          id: string
          is_active: boolean
          max_salary: number
          min_salary: number
          name: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          currency?: string
          id?: string
          is_active?: boolean
          max_salary: number
          min_salary: number
          name: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          currency?: string
          id?: string
          is_active?: boolean
          max_salary?: number
          min_salary?: number
          name?: string
          updated_at?: string
        }
        Relationships: []
      }
      payroll_records: {
        Row: {
          created_at: string | null
          file_url: string
          gross_salary: number
          id: string
          net_salary: number
          reference_month: string
          status: string | null
          type: string
          user_id: string
        }
        Insert: {
          created_at?: string | null
          file_url: string
          gross_salary: number
          id?: string
          net_salary: number
          reference_month: string
          status?: string | null
          type: string
          user_id: string
        }
        Update: {
          created_at?: string | null
          file_url?: string
          gross_salary?: number
          id?: string
          net_salary?: number
          reference_month?: string
          status?: string | null
          type?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "payroll_records_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payroll_records_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payroll_records_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "v_ativos_por_colaborador"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "payroll_records_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "v_ausencias_por_colaborador"
            referencedColumns: ["colaborador_id"]
          },
        ]
      }
      pdi_actions: {
        Row: {
          action_type: string | null
          completed: boolean
          completed_at: string | null
          created_at: string
          description: string | null
          due_date: string | null
          external_link: string | null
          id: string
          plan_id: string
          priority: string | null
          title: string
          version: number
        }
        Insert: {
          action_type?: string | null
          completed?: boolean
          completed_at?: string | null
          created_at?: string
          description?: string | null
          due_date?: string | null
          external_link?: string | null
          id?: string
          plan_id: string
          priority?: string | null
          title: string
          version?: number
        }
        Update: {
          action_type?: string | null
          completed?: boolean
          completed_at?: string | null
          created_at?: string
          description?: string | null
          due_date?: string | null
          external_link?: string | null
          id?: string
          plan_id?: string
          priority?: string | null
          title?: string
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "pdi_actions_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "pdi_plans"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pdi_actions_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "v_pdi_progresso"
            referencedColumns: ["plan_id"]
          },
        ]
      }
      pdi_plans: {
        Row: {
          created_at: string
          employee_id: string
          end_date: string
          focus_area: string | null
          id: string
          progress: number
          start_date: string
          status: Database["public"]["Enums"]["pdi_status"]
          title: string
          updated_at: string
          version: number
        }
        Insert: {
          created_at?: string
          employee_id: string
          end_date: string
          focus_area?: string | null
          id?: string
          progress?: number
          start_date: string
          status?: Database["public"]["Enums"]["pdi_status"]
          title: string
          updated_at?: string
          version?: number
        }
        Update: {
          created_at?: string
          employee_id?: string
          end_date?: string
          focus_area?: string | null
          id?: string
          progress?: number
          start_date?: string
          status?: Database["public"]["Enums"]["pdi_status"]
          title?: string
          updated_at?: string
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "pdi_plans_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pdi_plans_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pdi_plans_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "v_ativos_por_colaborador"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "pdi_plans_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "v_ausencias_por_colaborador"
            referencedColumns: ["colaborador_id"]
          },
        ]
      }
      profiles: {
        Row: {
          avatar_url: string | null
          created_at: string
          department: string | null
          department_id: string | null
          email: string
          employment_status_id: string | null
          full_name: string
          id: string
          job_title: string | null
          job_title_id: string | null
          location_id: string | null
          manager_id: string | null
          pay_grade_id: string | null
          updated_at: string
        }
        Insert: {
          avatar_url?: string | null
          created_at?: string
          department?: string | null
          department_id?: string | null
          email: string
          employment_status_id?: string | null
          full_name: string
          id: string
          job_title?: string | null
          job_title_id?: string | null
          location_id?: string | null
          manager_id?: string | null
          pay_grade_id?: string | null
          updated_at?: string
        }
        Update: {
          avatar_url?: string | null
          created_at?: string
          department?: string | null
          department_id?: string | null
          email?: string
          employment_status_id?: string | null
          full_name?: string
          id?: string
          job_title?: string | null
          job_title_id?: string | null
          location_id?: string | null
          manager_id?: string | null
          pay_grade_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "profiles_department_id_fkey"
            columns: ["department_id"]
            isOneToOne: false
            referencedRelation: "departments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "profiles_employment_status_id_fkey"
            columns: ["employment_status_id"]
            isOneToOne: false
            referencedRelation: "employment_statuses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "profiles_job_title_id_fkey"
            columns: ["job_title_id"]
            isOneToOne: false
            referencedRelation: "job_titles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "profiles_location_id_fkey"
            columns: ["location_id"]
            isOneToOne: false
            referencedRelation: "locations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "profiles_manager_id_fkey"
            columns: ["manager_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "profiles_manager_id_fkey"
            columns: ["manager_id"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "profiles_manager_id_fkey"
            columns: ["manager_id"]
            isOneToOne: false
            referencedRelation: "v_ativos_por_colaborador"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "profiles_manager_id_fkey"
            columns: ["manager_id"]
            isOneToOne: false
            referencedRelation: "v_ausencias_por_colaborador"
            referencedColumns: ["colaborador_id"]
          },
          {
            foreignKeyName: "profiles_pay_grade_id_fkey"
            columns: ["pay_grade_id"]
            isOneToOne: false
            referencedRelation: "pay_grades"
            referencedColumns: ["id"]
          },
        ]
      }
      recognition_reactions: {
        Row: {
          created_at: string
          emoji: string
          id: string
          recognition_id: string
          user_id: string
        }
        Insert: {
          created_at?: string
          emoji?: string
          id?: string
          recognition_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          emoji?: string
          id?: string
          recognition_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "recognition_reactions_recognition_id_fkey"
            columns: ["recognition_id"]
            isOneToOne: false
            referencedRelation: "recognitions"
            referencedColumns: ["id"]
          },
        ]
      }
      recognitions: {
        Row: {
          created_at: string
          id: string
          message: string
          points: number
          receiver_id: string
          sender_id: string
          updated_at: string
          value_id: string | null
          visibility: string
        }
        Insert: {
          created_at?: string
          id?: string
          message: string
          points?: number
          receiver_id: string
          sender_id: string
          updated_at?: string
          value_id?: string | null
          visibility?: string
        }
        Update: {
          created_at?: string
          id?: string
          message?: string
          points?: number
          receiver_id?: string
          sender_id?: string
          updated_at?: string
          value_id?: string | null
          visibility?: string
        }
        Relationships: [
          {
            foreignKeyName: "recognitions_value_id_fkey"
            columns: ["value_id"]
            isOneToOne: false
            referencedRelation: "company_values"
            referencedColumns: ["id"]
          },
        ]
      }
      report_definitions: {
        Row: {
          allowed_roles: string[]
          category: string
          code: string
          columns_config: Json
          created_at: string
          created_by: string | null
          description: string | null
          id: string
          is_active: boolean
          name: string
          parameters: Json
          query_view: string
          updated_at: string
        }
        Insert: {
          allowed_roles?: string[]
          category?: string
          code: string
          columns_config?: Json
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          is_active?: boolean
          name: string
          parameters?: Json
          query_view: string
          updated_at?: string
        }
        Update: {
          allowed_roles?: string[]
          category?: string
          code?: string
          columns_config?: Json
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          is_active?: boolean
          name?: string
          parameters?: Json
          query_view?: string
          updated_at?: string
        }
        Relationships: []
      }
      report_executions: {
        Row: {
          created_at: string
          definition_id: string
          duration_ms: number | null
          error_message: string | null
          executed_by: string
          id: string
          parameters: Json
          row_count: number | null
          status: string
        }
        Insert: {
          created_at?: string
          definition_id: string
          duration_ms?: number | null
          error_message?: string | null
          executed_by: string
          id?: string
          parameters?: Json
          row_count?: number | null
          status?: string
        }
        Update: {
          created_at?: string
          definition_id?: string
          duration_ms?: number | null
          error_message?: string | null
          executed_by?: string
          id?: string
          parameters?: Json
          row_count?: number | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "report_executions_definition_id_fkey"
            columns: ["definition_id"]
            isOneToOne: false
            referencedRelation: "report_definitions"
            referencedColumns: ["id"]
          },
        ]
      }
      security_alert_last_fired: {
        Row: {
          actor_id: string
          alert_type: string
          fired_at: string
        }
        Insert: {
          actor_id: string
          alert_type: string
          fired_at?: string
        }
        Update: {
          actor_id?: string
          alert_type?: string
          fired_at?: string
        }
        Relationships: []
      }
      security_alert_settings: {
        Row: {
          alert_type: string
          cooldown_minutes: number
          threshold: number
          updated_at: string
          updated_by: string | null
          window_minutes: number
        }
        Insert: {
          alert_type: string
          cooldown_minutes?: number
          threshold: number
          updated_at?: string
          updated_by?: string | null
          window_minutes: number
        }
        Update: {
          alert_type?: string
          cooldown_minutes?: number
          threshold?: number
          updated_at?: string
          updated_by?: string | null
          window_minutes?: number
        }
        Relationships: []
      }
      security_audit_log: {
        Row: {
          action: string
          actor_email: string | null
          actor_id: string | null
          created_at: string
          id: string
          new_data: Json | null
          old_data: Json | null
          target_id: string | null
          target_table: string | null
          target_user_id: string | null
        }
        Insert: {
          action: string
          actor_email?: string | null
          actor_id?: string | null
          created_at?: string
          id?: string
          new_data?: Json | null
          old_data?: Json | null
          target_id?: string | null
          target_table?: string | null
          target_user_id?: string | null
        }
        Update: {
          action?: string
          actor_email?: string | null
          actor_id?: string | null
          created_at?: string
          id?: string
          new_data?: Json | null
          old_data?: Json | null
          target_id?: string | null
          target_table?: string | null
          target_user_id?: string | null
        }
        Relationships: []
      }
      skills_catalog: {
        Row: {
          category: string | null
          created_at: string
          description: string | null
          id: string
          is_active: boolean
          name: string
          updated_at: string
        }
        Insert: {
          category?: string | null
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean
          name: string
          updated_at?: string
        }
        Update: {
          category?: string | null
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean
          name?: string
          updated_at?: string
        }
        Relationships: []
      }
      succession_candidates: {
        Row: {
          created_at: string
          gaps: string | null
          id: string
          impact_of_loss: string
          plan_id: string
          position: number
          readiness: string
          risk_of_loss: string
          strengths: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          gaps?: string | null
          id?: string
          impact_of_loss?: string
          plan_id: string
          position?: number
          readiness?: string
          risk_of_loss?: string
          strengths?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          gaps?: string | null
          id?: string
          impact_of_loss?: string
          plan_id?: string
          position?: number
          readiness?: string
          risk_of_loss?: string
          strengths?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "succession_candidates_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "succession_plans"
            referencedColumns: ["id"]
          },
        ]
      }
      succession_plans: {
        Row: {
          created_at: string
          created_by: string | null
          criticality: string
          department: string | null
          id: string
          incumbent_id: string | null
          incumbent_risk: string
          notes: string | null
          position_title: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          criticality?: string
          department?: string | null
          id?: string
          incumbent_id?: string | null
          incumbent_risk?: string
          notes?: string | null
          position_title: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          criticality?: string
          department?: string | null
          id?: string
          incumbent_id?: string | null
          incumbent_risk?: string
          notes?: string | null
          position_title?: string
          updated_at?: string
        }
        Relationships: []
      }
      survey_participants: {
        Row: {
          created_at: string
          id: string
          survey_id: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          survey_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          survey_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "survey_participants_survey_id_fkey"
            columns: ["survey_id"]
            isOneToOne: false
            referencedRelation: "climate_surveys"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "survey_participants_survey_id_fkey"
            columns: ["survey_id"]
            isOneToOne: false
            referencedRelation: "v_clima_por_pesquisa"
            referencedColumns: ["survey_id"]
          },
        ]
      }
      survey_questions: {
        Row: {
          created_at: string
          dimension: string | null
          factor_id: string | null
          id: string
          options: Json | null
          position: number
          survey_id: string
          text: string
          type: Database["public"]["Enums"]["question_type"]
        }
        Insert: {
          created_at?: string
          dimension?: string | null
          factor_id?: string | null
          id?: string
          options?: Json | null
          position?: number
          survey_id: string
          text: string
          type: Database["public"]["Enums"]["question_type"]
        }
        Update: {
          created_at?: string
          dimension?: string | null
          factor_id?: string | null
          id?: string
          options?: Json | null
          position?: number
          survey_id?: string
          text?: string
          type?: Database["public"]["Enums"]["question_type"]
        }
        Relationships: [
          {
            foreignKeyName: "survey_questions_factor_id_fkey"
            columns: ["factor_id"]
            isOneToOne: false
            referencedRelation: "engagement_factors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "survey_questions_survey_id_fkey"
            columns: ["survey_id"]
            isOneToOne: false
            referencedRelation: "climate_surveys"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "survey_questions_survey_id_fkey"
            columns: ["survey_id"]
            isOneToOne: false
            referencedRelation: "v_clima_por_pesquisa"
            referencedColumns: ["survey_id"]
          },
        ]
      }
      survey_responses: {
        Row: {
          created_at: string
          id: string
          numeric_value: number | null
          options_value: string[] | null
          question_id: string
          survey_id: string
          text_value: string | null
          user_id: string | null
        }
        Insert: {
          created_at?: string
          id?: string
          numeric_value?: number | null
          options_value?: string[] | null
          question_id: string
          survey_id: string
          text_value?: string | null
          user_id?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          numeric_value?: number | null
          options_value?: string[] | null
          question_id?: string
          survey_id?: string
          text_value?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "survey_responses_question_id_fkey"
            columns: ["question_id"]
            isOneToOne: false
            referencedRelation: "survey_questions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "survey_responses_survey_id_fkey"
            columns: ["survey_id"]
            isOneToOne: false
            referencedRelation: "climate_surveys"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "survey_responses_survey_id_fkey"
            columns: ["survey_id"]
            isOneToOne: false
            referencedRelation: "v_clima_por_pesquisa"
            referencedColumns: ["survey_id"]
          },
          {
            foreignKeyName: "survey_responses_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "survey_responses_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "survey_responses_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "v_ativos_por_colaborador"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "survey_responses_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "v_ausencias_por_colaborador"
            referencedColumns: ["colaborador_id"]
          },
        ]
      }
      talent_pool_members: {
        Row: {
          added_by: string | null
          created_at: string
          id: string
          joined_at: string
          notes: string | null
          pool_id: string
          updated_at: string
          user_id: string
        }
        Insert: {
          added_by?: string | null
          created_at?: string
          id?: string
          joined_at?: string
          notes?: string | null
          pool_id: string
          updated_at?: string
          user_id: string
        }
        Update: {
          added_by?: string | null
          created_at?: string
          id?: string
          joined_at?: string
          notes?: string | null
          pool_id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "talent_pool_members_pool_id_fkey"
            columns: ["pool_id"]
            isOneToOne: false
            referencedRelation: "talent_pools"
            referencedColumns: ["id"]
          },
        ]
      }
      talent_pools: {
        Row: {
          color: string
          created_at: string
          created_by: string | null
          criteria: string | null
          description: string | null
          id: string
          name: string
          updated_at: string
        }
        Insert: {
          color?: string
          created_at?: string
          created_by?: string | null
          criteria?: string | null
          description?: string | null
          id?: string
          name: string
          updated_at?: string
        }
        Update: {
          color?: string
          created_at?: string
          created_by?: string | null
          criteria?: string | null
          description?: string | null
          id?: string
          name?: string
          updated_at?: string
        }
        Relationships: []
      }
      time_adjustments: {
        Row: {
          created_at: string
          id: string
          reason: string
          requested_at: string
          requested_type: string
          review_notes: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          status: string
          time_entry_id: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          reason: string
          requested_at: string
          requested_type: string
          review_notes?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          time_entry_id?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          reason?: string
          requested_at?: string
          requested_type?: string
          review_notes?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          time_entry_id?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "time_adjustments_time_entry_id_fkey"
            columns: ["time_entry_id"]
            isOneToOne: false
            referencedRelation: "time_entries"
            referencedColumns: ["id"]
          },
        ]
      }
      time_configurations: {
        Row: {
          allow_overtime: boolean | null
          break_duration: string | null
          compensation_window_days: number
          created_at: string
          end_time: string | null
          geo_fencing_radius_meters: number | null
          id: string
          max_negative_balance_hours: number
          max_positive_balance_hours: number
          office_latitude: number | null
          office_longitude: number | null
          require_location: boolean | null
          require_photo: boolean | null
          start_time: string | null
          updated_at: string
          user_id: string | null
          work_hours_per_day: string
        }
        Insert: {
          allow_overtime?: boolean | null
          break_duration?: string | null
          compensation_window_days?: number
          created_at?: string
          end_time?: string | null
          geo_fencing_radius_meters?: number | null
          id?: string
          max_negative_balance_hours?: number
          max_positive_balance_hours?: number
          office_latitude?: number | null
          office_longitude?: number | null
          require_location?: boolean | null
          require_photo?: boolean | null
          start_time?: string | null
          updated_at?: string
          user_id?: string | null
          work_hours_per_day?: string
        }
        Update: {
          allow_overtime?: boolean | null
          break_duration?: string | null
          compensation_window_days?: number
          created_at?: string
          end_time?: string | null
          geo_fencing_radius_meters?: number | null
          id?: string
          max_negative_balance_hours?: number
          max_positive_balance_hours?: number
          office_latitude?: number | null
          office_longitude?: number | null
          require_location?: boolean | null
          require_photo?: boolean | null
          start_time?: string | null
          updated_at?: string
          user_id?: string | null
          work_hours_per_day?: string
        }
        Relationships: []
      }
      time_entries: {
        Row: {
          created_at: string
          device_info: Json | null
          entry_at: string
          id: string
          location_latitude: number | null
          location_longitude: number | null
          notes: string | null
          photo_url: string | null
          status: string
          type: string
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          device_info?: Json | null
          entry_at?: string
          id?: string
          location_latitude?: number | null
          location_longitude?: number | null
          notes?: string | null
          photo_url?: string | null
          status?: string
          type: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          device_info?: Json | null
          entry_at?: string
          id?: string
          location_latitude?: number | null
          location_longitude?: number | null
          notes?: string | null
          photo_url?: string | null
          status?: string
          type?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      time_records: {
        Row: {
          balance_hours: number | null
          break_end: string | null
          break_start: string | null
          check_in: string | null
          check_out: string | null
          created_at: string | null
          date: string
          id: string
          overtime_hours: number | null
          status: string | null
          total_hours: number | null
          user_id: string
        }
        Insert: {
          balance_hours?: number | null
          break_end?: string | null
          break_start?: string | null
          check_in?: string | null
          check_out?: string | null
          created_at?: string | null
          date: string
          id?: string
          overtime_hours?: number | null
          status?: string | null
          total_hours?: number | null
          user_id: string
        }
        Update: {
          balance_hours?: number | null
          break_end?: string | null
          break_start?: string | null
          check_in?: string | null
          check_out?: string | null
          created_at?: string | null
          date?: string
          id?: string
          overtime_hours?: number | null
          status?: string | null
          total_hours?: number | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "time_records_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "time_records_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "time_records_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "v_ativos_por_colaborador"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "time_records_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "v_ausencias_por_colaborador"
            referencedColumns: ["colaborador_id"]
          },
        ]
      }
      training_enrollments: {
        Row: {
          certificate_url: string | null
          completed_at: string | null
          enrolled_at: string
          id: string
          notify_before_days: number | null
          progress: number
          status: Database["public"]["Enums"]["enrollment_status"]
          training_id: string
          user_id: string
        }
        Insert: {
          certificate_url?: string | null
          completed_at?: string | null
          enrolled_at?: string
          id?: string
          notify_before_days?: number | null
          progress?: number
          status?: Database["public"]["Enums"]["enrollment_status"]
          training_id: string
          user_id: string
        }
        Update: {
          certificate_url?: string | null
          completed_at?: string | null
          enrolled_at?: string
          id?: string
          notify_before_days?: number | null
          progress?: number
          status?: Database["public"]["Enums"]["enrollment_status"]
          training_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "training_enrollments_training_id_fkey"
            columns: ["training_id"]
            isOneToOne: false
            referencedRelation: "trainings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "training_enrollments_training_id_fkey"
            columns: ["training_id"]
            isOneToOne: false
            referencedRelation: "v_treinamentos_por_status"
            referencedColumns: ["treinamento_id"]
          },
          {
            foreignKeyName: "training_enrollments_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "training_enrollments_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "training_enrollments_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "v_ativos_por_colaborador"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "training_enrollments_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "v_ausencias_por_colaborador"
            referencedColumns: ["colaborador_id"]
          },
        ]
      }
      training_reviews: {
        Row: {
          comment: string | null
          created_at: string
          id: string
          rating: number
          training_id: string
          updated_at: string
          user_id: string
        }
        Insert: {
          comment?: string | null
          created_at?: string
          id?: string
          rating: number
          training_id: string
          updated_at?: string
          user_id: string
        }
        Update: {
          comment?: string | null
          created_at?: string
          id?: string
          rating?: number
          training_id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "training_reviews_training_id_fkey"
            columns: ["training_id"]
            isOneToOne: false
            referencedRelation: "trainings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "training_reviews_training_id_fkey"
            columns: ["training_id"]
            isOneToOne: false
            referencedRelation: "v_treinamentos_por_status"
            referencedColumns: ["treinamento_id"]
          },
          {
            foreignKeyName: "training_reviews_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "training_reviews_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "training_reviews_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "v_ativos_por_colaborador"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "training_reviews_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "v_ausencias_por_colaborador"
            referencedColumns: ["colaborador_id"]
          },
        ]
      }
      trainings: {
        Row: {
          cover_url: string | null
          created_at: string
          created_by: string | null
          description: string | null
          due_date: string | null
          duration_minutes: number | null
          id: string
          notify_before_days: number | null
          rating: number | null
          title: string
          type: Database["public"]["Enums"]["training_type"]
          updated_at: string
        }
        Insert: {
          cover_url?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          due_date?: string | null
          duration_minutes?: number | null
          id?: string
          notify_before_days?: number | null
          rating?: number | null
          title: string
          type?: Database["public"]["Enums"]["training_type"]
          updated_at?: string
        }
        Update: {
          cover_url?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          due_date?: string | null
          duration_minutes?: number | null
          id?: string
          notify_before_days?: number | null
          rating?: number | null
          title?: string
          type?: Database["public"]["Enums"]["training_type"]
          updated_at?: string
        }
        Relationships: []
      }
      transportation_vouchers: {
        Row: {
          amount: number
          created_at: string | null
          delivery_date: string
          id: string
          reference_month: string
          user_id: string
        }
        Insert: {
          amount: number
          created_at?: string | null
          delivery_date: string
          id?: string
          reference_month: string
          user_id: string
        }
        Update: {
          amount?: number
          created_at?: string | null
          delivery_date?: string
          id?: string
          reference_month?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "transportation_vouchers_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "transportation_vouchers_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "transportation_vouchers_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "v_ativos_por_colaborador"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "transportation_vouchers_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "v_ausencias_por_colaborador"
            referencedColumns: ["colaborador_id"]
          },
        ]
      }
      user_career_progress: {
        Row: {
          created_at: string | null
          expected_next_step_date: string | null
          id: string
          notes: string | null
          requirements_status: Json | null
          started_at: string
          step_id: string
          user_id: string
        }
        Insert: {
          created_at?: string | null
          expected_next_step_date?: string | null
          id?: string
          notes?: string | null
          requirements_status?: Json | null
          started_at?: string
          step_id: string
          user_id: string
        }
        Update: {
          created_at?: string | null
          expected_next_step_date?: string | null
          id?: string
          notes?: string | null
          requirements_status?: Json | null
          started_at?: string
          step_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_career_progress_step_id_fkey"
            columns: ["step_id"]
            isOneToOne: false
            referencedRelation: "career_steps"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_career_progress_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_career_progress_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "public_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_career_progress_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "v_ativos_por_colaborador"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "user_career_progress_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "v_ausencias_por_colaborador"
            referencedColumns: ["colaborador_id"]
          },
        ]
      }
      user_pinned_searches: {
        Row: {
          id: string
          item_id: string
          kind: string
          label: string
          path: string
          pinned_at: string
          position: number
          sublabel: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          id?: string
          item_id: string
          kind: string
          label: string
          path: string
          pinned_at?: string
          position: number
          sublabel?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          id?: string
          item_id?: string
          kind?: string
          label?: string
          path?: string
          pinned_at?: string
          position?: number
          sublabel?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      user_preferences: {
        Row: {
          pinned_limit: number
          updated_at: string
          user_id: string
        }
        Insert: {
          pinned_limit?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          pinned_limit?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      user_view_preferences: {
        Row: {
          data: Json
          updated_at: string
          user_id: string
          view_key: string
        }
        Insert: {
          data?: Json
          updated_at?: string
          user_id: string
          view_key: string
        }
        Update: {
          data?: Json
          updated_at?: string
          user_id?: string
          view_key?: string
        }
        Relationships: []
      }
      vacancies: {
        Row: {
          closes_at: string | null
          created_at: string
          created_by: string | null
          department_id: string | null
          description: string | null
          employment_type: string
          hiring_manager_id: string | null
          id: string
          job_title_id: string | null
          location_id: string | null
          published_at: string | null
          recruiter_id: string | null
          requirements: string | null
          salary_max: number | null
          salary_min: number | null
          slug: string
          status: string
          title: string
          updated_at: string
          vacancies_count: number
          work_mode: string
        }
        Insert: {
          closes_at?: string | null
          created_at?: string
          created_by?: string | null
          department_id?: string | null
          description?: string | null
          employment_type?: string
          hiring_manager_id?: string | null
          id?: string
          job_title_id?: string | null
          location_id?: string | null
          published_at?: string | null
          recruiter_id?: string | null
          requirements?: string | null
          salary_max?: number | null
          salary_min?: number | null
          slug: string
          status?: string
          title: string
          updated_at?: string
          vacancies_count?: number
          work_mode?: string
        }
        Update: {
          closes_at?: string | null
          created_at?: string
          created_by?: string | null
          department_id?: string | null
          description?: string | null
          employment_type?: string
          hiring_manager_id?: string | null
          id?: string
          job_title_id?: string | null
          location_id?: string | null
          published_at?: string | null
          recruiter_id?: string | null
          requirements?: string | null
          salary_max?: number | null
          salary_min?: number | null
          slug?: string
          status?: string
          title?: string
          updated_at?: string
          vacancies_count?: number
          work_mode?: string
        }
        Relationships: [
          {
            foreignKeyName: "vacancies_department_id_fkey"
            columns: ["department_id"]
            isOneToOne: false
            referencedRelation: "departments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "vacancies_job_title_id_fkey"
            columns: ["job_title_id"]
            isOneToOne: false
            referencedRelation: "job_titles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "vacancies_location_id_fkey"
            columns: ["location_id"]
            isOneToOne: false
            referencedRelation: "locations"
            referencedColumns: ["id"]
          },
        ]
      }
      vacation_records: {
        Row: {
          accrued_days: number | null
          created_at: string | null
          id: string
          next_eligible_date: string | null
          remaining_days: number | null
          taken_days: number | null
          user_id: string
          vesting_period_end: string | null
          vesting_period_start: string | null
        }
        Insert: {
          accrued_days?: number | null
          created_at?: string | null
          id?: string
          next_eligible_date?: string | null
          remaining_days?: number | null
          taken_days?: number | null
          user_id: string
          vesting_period_end?: string | null
          vesting_period_start?: string | null
        }
        Update: {
          accrued_days?: number | null
          created_at?: string | null
          id?: string
          next_eligible_date?: string | null
          remaining_days?: number | null
          taken_days?: number | null
          user_id?: string
          vesting_period_end?: string | null
          vesting_period_start?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "vacation_records_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "vacation_records_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "vacation_records_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "v_ativos_por_colaborador"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "vacation_records_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "v_ausencias_por_colaborador"
            referencedColumns: ["colaborador_id"]
          },
        ]
      }
      variable_compensation: {
        Row: {
          amount: number
          created_at: string | null
          description: string | null
          id: string
          payment_date: string | null
          reason_category: string | null
          title: string
          user_id: string
        }
        Insert: {
          amount: number
          created_at?: string | null
          description?: string | null
          id?: string
          payment_date?: string | null
          reason_category?: string | null
          title: string
          user_id: string
        }
        Update: {
          amount?: number
          created_at?: string | null
          description?: string | null
          id?: string
          payment_date?: string | null
          reason_category?: string | null
          title?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "variable_compensation_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "variable_compensation_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "variable_compensation_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "v_ativos_por_colaborador"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "variable_compensation_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "v_ausencias_por_colaborador"
            referencedColumns: ["colaborador_id"]
          },
        ]
      }
      webhook_deliveries: {
        Row: {
          attempt_count: number
          created_at: string
          delivered_at: string | null
          event_type: string
          id: string
          last_response_body: string | null
          last_response_code: number | null
          next_retry_at: string | null
          payload: Json
          status: string
          subscription_id: string
          updated_at: string
        }
        Insert: {
          attempt_count?: number
          created_at?: string
          delivered_at?: string | null
          event_type: string
          id?: string
          last_response_body?: string | null
          last_response_code?: number | null
          next_retry_at?: string | null
          payload: Json
          status?: string
          subscription_id: string
          updated_at?: string
        }
        Update: {
          attempt_count?: number
          created_at?: string
          delivered_at?: string | null
          event_type?: string
          id?: string
          last_response_body?: string | null
          last_response_code?: number | null
          next_retry_at?: string | null
          payload?: Json
          status?: string
          subscription_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "webhook_deliveries_subscription_id_fkey"
            columns: ["subscription_id"]
            isOneToOne: false
            referencedRelation: "webhook_subscriptions"
            referencedColumns: ["id"]
          },
        ]
      }
      webhook_subscriptions: {
        Row: {
          created_at: string
          created_by: string | null
          events: string[]
          headers: Json
          id: string
          is_active: boolean
          max_retries: number
          name: string
          secret: string
          target_url: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          events: string[]
          headers?: Json
          id?: string
          is_active?: boolean
          max_retries?: number
          name: string
          secret: string
          target_url: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          events?: string[]
          headers?: Json
          id?: string
          is_active?: boolean
          max_retries?: number
          name?: string
          secret?: string
          target_url?: string
          updated_at?: string
        }
        Relationships: []
      }
      work_shifts: {
        Row: {
          break_minutes: number
          code: string
          color: string
          created_at: string
          days_of_week: number[]
          end_time: string
          id: string
          is_active: boolean
          is_night_shift: boolean
          name: string
          start_time: string
          tolerance_minutes: number
          updated_at: string
        }
        Insert: {
          break_minutes?: number
          code: string
          color?: string
          created_at?: string
          days_of_week?: number[]
          end_time: string
          id?: string
          is_active?: boolean
          is_night_shift?: boolean
          name: string
          start_time: string
          tolerance_minutes?: number
          updated_at?: string
        }
        Update: {
          break_minutes?: number
          code?: string
          color?: string
          created_at?: string
          days_of_week?: number[]
          end_time?: string
          id?: string
          is_active?: boolean
          is_night_shift?: boolean
          name?: string
          start_time?: string
          tolerance_minutes?: number
          updated_at?: string
        }
        Relationships: []
      }
      workflow_definitions: {
        Row: {
          code: string
          created_at: string
          created_by: string | null
          description: string | null
          entity_type: string
          id: string
          is_active: boolean
          name: string
          updated_at: string
          version: number
        }
        Insert: {
          code: string
          created_at?: string
          created_by?: string | null
          description?: string | null
          entity_type: string
          id?: string
          is_active?: boolean
          name: string
          updated_at?: string
          version?: number
        }
        Update: {
          code?: string
          created_at?: string
          created_by?: string | null
          description?: string | null
          entity_type?: string
          id?: string
          is_active?: boolean
          name?: string
          updated_at?: string
          version?: number
        }
        Relationships: []
      }
      workflow_history: {
        Row: {
          action_code: string | null
          actor_id: string | null
          comment: string | null
          created_at: string
          data: Json | null
          from_state_id: string | null
          id: string
          instance_id: string
          to_state_id: string | null
        }
        Insert: {
          action_code?: string | null
          actor_id?: string | null
          comment?: string | null
          created_at?: string
          data?: Json | null
          from_state_id?: string | null
          id?: string
          instance_id: string
          to_state_id?: string | null
        }
        Update: {
          action_code?: string | null
          actor_id?: string | null
          comment?: string | null
          created_at?: string
          data?: Json | null
          from_state_id?: string | null
          id?: string
          instance_id?: string
          to_state_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "workflow_history_from_state_id_fkey"
            columns: ["from_state_id"]
            isOneToOne: false
            referencedRelation: "workflow_states"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "workflow_history_instance_id_fkey"
            columns: ["instance_id"]
            isOneToOne: false
            referencedRelation: "workflow_instances"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "workflow_history_to_state_id_fkey"
            columns: ["to_state_id"]
            isOneToOne: false
            referencedRelation: "workflow_states"
            referencedColumns: ["id"]
          },
        ]
      }
      workflow_instances: {
        Row: {
          completed_at: string | null
          created_at: string
          current_state_id: string | null
          data: Json
          definition_id: string
          entity_id: string
          entity_type: string
          id: string
          initiator_id: string | null
          updated_at: string
        }
        Insert: {
          completed_at?: string | null
          created_at?: string
          current_state_id?: string | null
          data?: Json
          definition_id: string
          entity_id: string
          entity_type: string
          id?: string
          initiator_id?: string | null
          updated_at?: string
        }
        Update: {
          completed_at?: string | null
          created_at?: string
          current_state_id?: string | null
          data?: Json
          definition_id?: string
          entity_id?: string
          entity_type?: string
          id?: string
          initiator_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "workflow_instances_current_state_id_fkey"
            columns: ["current_state_id"]
            isOneToOne: false
            referencedRelation: "workflow_states"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "workflow_instances_definition_id_fkey"
            columns: ["definition_id"]
            isOneToOne: false
            referencedRelation: "workflow_definitions"
            referencedColumns: ["id"]
          },
        ]
      }
      workflow_states: {
        Row: {
          code: string
          color: string
          created_at: string
          definition_id: string
          id: string
          name: string
          order_index: number
          state_type: string
        }
        Insert: {
          code: string
          color?: string
          created_at?: string
          definition_id: string
          id?: string
          name: string
          order_index?: number
          state_type?: string
        }
        Update: {
          code?: string
          color?: string
          created_at?: string
          definition_id?: string
          id?: string
          name?: string
          order_index?: number
          state_type?: string
        }
        Relationships: [
          {
            foreignKeyName: "workflow_states_definition_id_fkey"
            columns: ["definition_id"]
            isOneToOne: false
            referencedRelation: "workflow_definitions"
            referencedColumns: ["id"]
          },
        ]
      }
      workflow_transitions: {
        Row: {
          action_code: string
          action_label: string
          created_at: string
          definition_id: string
          from_state_id: string
          id: string
          required_role: string | null
          requires_comment: boolean
          to_state_id: string
        }
        Insert: {
          action_code: string
          action_label: string
          created_at?: string
          definition_id: string
          from_state_id: string
          id?: string
          required_role?: string | null
          requires_comment?: boolean
          to_state_id: string
        }
        Update: {
          action_code?: string
          action_label?: string
          created_at?: string
          definition_id?: string
          from_state_id?: string
          id?: string
          required_role?: string | null
          requires_comment?: boolean
          to_state_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "workflow_transitions_definition_id_fkey"
            columns: ["definition_id"]
            isOneToOne: false
            referencedRelation: "workflow_definitions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "workflow_transitions_from_state_id_fkey"
            columns: ["from_state_id"]
            isOneToOne: false
            referencedRelation: "workflow_states"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "workflow_transitions_to_state_id_fkey"
            columns: ["to_state_id"]
            isOneToOne: false
            referencedRelation: "workflow_states"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      public_profiles: {
        Row: {
          avatar_url: string | null
          created_at: string | null
          department: string | null
          full_name: string | null
          id: string | null
          job_title: string | null
          manager_id: string | null
          updated_at: string | null
        }
        Insert: {
          avatar_url?: string | null
          created_at?: string | null
          department?: string | null
          full_name?: string | null
          id?: string | null
          job_title?: string | null
          manager_id?: string | null
          updated_at?: string | null
        }
        Update: {
          avatar_url?: string | null
          created_at?: string | null
          department?: string | null
          full_name?: string | null
          id?: string | null
          job_title?: string | null
          manager_id?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "profiles_manager_id_fkey"
            columns: ["manager_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "profiles_manager_id_fkey"
            columns: ["manager_id"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "profiles_manager_id_fkey"
            columns: ["manager_id"]
            isOneToOne: false
            referencedRelation: "v_ativos_por_colaborador"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "profiles_manager_id_fkey"
            columns: ["manager_id"]
            isOneToOne: false
            referencedRelation: "v_ausencias_por_colaborador"
            referencedColumns: ["colaborador_id"]
          },
        ]
      }
      v_ajustes_ponto_por_status: {
        Row: {
          aprovados: number | null
          cancelados: number | null
          colaborador: string | null
          email: string | null
          media_horas_revisao: number | null
          mes: string | null
          pendentes: number | null
          rejeitados: number | null
          taxa_aprovacao_pct: number | null
          total_ajustes: number | null
          user_id: string | null
        }
        Relationships: []
      }
      v_ativos_por_colaborador: {
        Row: {
          categorias: string | null
          department: string | null
          em_manutencao: number | null
          email: string | null
          full_name: string | null
          garantia_vencida: number | null
          primeira_alocacao: string | null
          sem_termo_assinado: number | null
          total_ativos: number | null
          ultima_alocacao: string | null
          user_id: string | null
          valor_total: number | null
        }
        Relationships: []
      }
      v_ausencias_calendar: {
        Row: {
          absence_id: string | null
          color: string | null
          department: string | null
          dia: string | null
          dia_semana: number | null
          eh_fim_de_semana: boolean | null
          end_date: string | null
          full_name: string | null
          is_paid: boolean | null
          leave_type_code: string | null
          leave_type_id: string | null
          leave_type_name: string | null
          mes: string | null
          start_date: string | null
          status: string | null
          total_dias: number | null
          type: string | null
          user_id: string | null
        }
        Relationships: [
          {
            foreignKeyName: "absences_leave_type_id_fkey"
            columns: ["leave_type_id"]
            isOneToOne: false
            referencedRelation: "leave_types"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "absences_user_id_profiles_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "absences_user_id_profiles_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "absences_user_id_profiles_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "v_ativos_por_colaborador"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "absences_user_id_profiles_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "v_ausencias_por_colaborador"
            referencedColumns: ["colaborador_id"]
          },
        ]
      }
      v_ausencias_mensal: {
        Row: {
          mes: string | null
          status: string | null
          tipo: string | null
          total_dias: number | null
          total_solicitacoes: number | null
        }
        Relationships: []
      }
      v_ausencias_por_colaborador: {
        Row: {
          ausencias_aprovadas: number | null
          ausencias_pendentes: number | null
          ausencias_rejeitadas: number | null
          colaborador: string | null
          colaborador_id: string | null
          departamento: string | null
          dias_totais_aprovados: number | null
        }
        Relationships: []
      }
      v_ausencias_por_status: {
        Row: {
          status: string | null
          total: number | null
        }
        Relationships: []
      }
      v_avaliacoes_por_ciclo: {
        Row: {
          avaliadores_ativos: number | null
          ciclo: string | null
          ciclo_status: string | null
          colaboradores_avaliados: number | null
          cycle_id: string | null
          em_andamento: number | null
          end_date: string | null
          pendentes: number | null
          percentual_conclusao: number | null
          score_medio: number | null
          start_date: string | null
          submetidas: number | null
          total_avaliacoes: number | null
        }
        Relationships: []
      }
      v_clima_por_pesquisa: {
        Row: {
          anonima: boolean | null
          convidados: number | null
          end_date: string | null
          media_numerica: number | null
          notas_1: number | null
          notas_2: number | null
          notas_3: number | null
          notas_4: number | null
          notas_5: number | null
          pesquisa: string | null
          respondentes_identificados: number | null
          start_date: string | null
          status: string | null
          survey_id: string | null
          taxa_participacao: number | null
          total_respostas: number | null
        }
        Insert: {
          anonima?: boolean | null
          convidados?: never
          end_date?: string | null
          media_numerica?: never
          notas_1?: never
          notas_2?: never
          notas_3?: never
          notas_4?: never
          notas_5?: never
          pesquisa?: string | null
          respondentes_identificados?: never
          start_date?: string | null
          status?: never
          survey_id?: string | null
          taxa_participacao?: never
          total_respostas?: never
        }
        Update: {
          anonima?: boolean | null
          convidados?: never
          end_date?: string | null
          media_numerica?: never
          notas_1?: never
          notas_2?: never
          notas_3?: never
          notas_4?: never
          notas_5?: never
          pesquisa?: string | null
          respondentes_identificados?: never
          start_date?: string | null
          status?: never
          survey_id?: string | null
          taxa_participacao?: never
          total_respostas?: never
        }
        Relationships: []
      }
      v_feedbacks_por_periodo: {
        Row: {
          construtivos: number | null
          destinatarios_unicos: number | null
          elogios: number | null
          emissores_unicos: number | null
          mes: string | null
          pedidos: number | null
          percentual_publico: number | null
          periodo: string | null
          privados: number | null
          publicos: number | null
          sugestoes: number | null
          total_feedbacks: number | null
        }
        Relationships: []
      }
      v_headcount_por_departamento: {
        Row: {
          departamento: string | null
          total_colaboradores: number | null
        }
        Relationships: []
      }
      v_okr_progresso: {
        Row: {
          dono: string | null
          end_date: string | null
          escopo: Database["public"]["Enums"]["objective_scope"] | null
          krs_concluidos: number | null
          objetivo: string | null
          objetivo_id: string | null
          periodo: string | null
          progresso_medio_krs: number | null
          progresso_objetivo: number | null
          start_date: string | null
          status: Database["public"]["Enums"]["objective_status"] | null
          time: string | null
          total_key_results: number | null
        }
        Relationships: []
      }
      v_onboarding_progresso: {
        Row: {
          buddy: string | null
          buddy_id: string | null
          checklist_id: string | null
          checklist_nome: string | null
          colaborador: string | null
          colaborador_email: string | null
          completed_at: string | null
          created_at: string | null
          departamento: string | null
          onboarding_id: string | null
          process_type: string | null
          progresso_pct: number | null
          start_date: string | null
          status: string | null
          tarefas_atrasadas: number | null
          tarefas_concluidas: number | null
          tarefas_em_andamento: number | null
          tarefas_pendentes: number | null
          tarefas_puladas: number | null
          tarefas_total: number | null
          target_end_date: string | null
          updated_at: string | null
          user_id: string | null
        }
        Relationships: [
          {
            foreignKeyName: "employee_onboarding_checklist_id_fkey"
            columns: ["checklist_id"]
            isOneToOne: false
            referencedRelation: "onboarding_checklists"
            referencedColumns: ["id"]
          },
        ]
      }
      v_one_on_ones_por_gestor: {
        Row: {
          acoes_concluidas: number | null
          agendadas: number | null
          canceladas: number | null
          gestor_nome: string | null
          liderados_com_1on1: number | null
          manager_id: string | null
          proxima_reuniao: string | null
          realizadas: number | null
          total_acoes: number | null
          total_reunioes: number | null
          total_topicos: number | null
          ultima_reuniao: string | null
          ultimos_30_dias: number | null
          ultimos_90_dias: number | null
        }
        Relationships: [
          {
            foreignKeyName: "one_on_ones_manager_id_fkey"
            columns: ["manager_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "one_on_ones_manager_id_fkey"
            columns: ["manager_id"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "one_on_ones_manager_id_fkey"
            columns: ["manager_id"]
            isOneToOne: false
            referencedRelation: "v_ativos_por_colaborador"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "one_on_ones_manager_id_fkey"
            columns: ["manager_id"]
            isOneToOne: false
            referencedRelation: "v_ausencias_por_colaborador"
            referencedColumns: ["colaborador_id"]
          },
        ]
      }
      v_pdi_progresso: {
        Row: {
          acoes_atrasadas: number | null
          acoes_concluidas: number | null
          acoes_pendentes: number | null
          colaborador: string | null
          email: string | null
          end_date: string | null
          foco: string | null
          plan_id: string | null
          plano: string | null
          progresso_calculado: number | null
          progresso_registrado: number | null
          start_date: string | null
          status: string | null
          total_acoes: number | null
        }
        Relationships: []
      }
      v_ponto_horas_trabalhadas: {
        Row: {
          check_ins: number | null
          department: string | null
          dias_trabalhados: number | null
          full_name: string | null
          horas_trabalhadas: number | null
          media_horas_dia: number | null
          mes: string | null
          minutos_trabalhados: number | null
          total_batidas: number | null
          user_id: string | null
        }
        Relationships: []
      }
      v_recrutamento_pipeline: {
        Row: {
          aplicados: number | null
          closes_at: string | null
          contratados: number | null
          departamento: string | null
          desistentes: number | null
          dias_medios_no_processo: number | null
          em_entrevista: number | null
          em_oferta: number | null
          em_triagem: number | null
          localidade: string | null
          posicoes: number | null
          published_at: string | null
          rejeitados: number | null
          status_vaga: string | null
          taxa_conversao_pct: number | null
          total_candidaturas: number | null
          vacancy_id: string | null
          vaga: string | null
        }
        Relationships: []
      }
      v_treinamentos_conclusao_por_area: {
        Row: {
          atrasados: number | null
          colaboradores: number | null
          concluidos: number | null
          departamento: string | null
          em_andamento: number | null
          media_dias_para_concluir: number | null
          nao_iniciados: number | null
          progresso_medio: number | null
          taxa_conclusao_pct: number | null
          total_matriculas: number | null
          treinamentos_distintos: number | null
        }
        Relationships: []
      }
      v_treinamentos_por_status: {
        Row: {
          concluidas: number | null
          em_andamento: number | null
          nao_iniciadas: number | null
          prazo: string | null
          progresso_medio: number | null
          tipo: Database["public"]["Enums"]["training_type"] | null
          total_matriculas: number | null
          treinamento: string | null
          treinamento_id: string | null
        }
        Relationships: []
      }
    }
    Functions: {
      _cleanup_index_created_at: { Args: never; Returns: string }
      _cleanup_job_id: { Args: never; Returns: number }
      analyze_hot_tables: { Args: never; Returns: undefined }
      cancel_leave_request: {
        Args: { _absence_id: string }
        Returns: undefined
      }
      cancel_medical_certificate: { Args: { _id: string }; Returns: undefined }
      check_cleanup_staleness: { Args: never; Returns: Json }
      cleanup_notification_rate_limits: {
        Args: { _batch_size?: number; _log?: boolean; _max_batches?: number }
        Returns: {
          out_batches_run: number
          out_deleted_rows: number
          out_duration_ms: number
          out_table_name: string
        }[]
      }
      compare_cleanup_duration_around_index: {
        Args: { _index_created_at?: string; _window_days?: number }
        Returns: {
          out_after_avg_s: number
          out_after_from: string
          out_after_max_s: number
          out_after_n: number
          out_after_p95_s: number
          out_after_to: string
          out_before_avg_s: number
          out_before_from: string
          out_before_max_s: number
          out_before_n: number
          out_before_p95_s: number
          out_before_to: string
          out_delta_avg_pct: number
          out_delta_p95_pct: number
          out_index_created_at: string
          out_jobid: number
          out_jobname: string
          out_verdict: string
          out_verdict_reason: string
          out_window_days: number
        }[]
      }
      convert_opinion_to_action_plan: {
        Args: { _department_id?: string; _message_id: string; _title: string }
        Returns: string
      }
      create_api_token: {
        Args: { _expires_at?: string; _name: string; _scopes?: string[] }
        Returns: Json
      }
      decide_medical_certificate: {
        Args: { _decision: string; _id: string; _note?: string }
        Returns: Database["public"]["Tables"]["medical_certificates"]["Row"]
      }
      decide_leave_approval: {
        Args: { _approval_id: string; _comment?: string; _decision: string }
        Returns: undefined
      }
      enqueue_webhook: {
        Args: { _event_type: string; _payload: Json }
        Returns: number
      }
      explain_cleanup_rate_limits: {
        Args: { _table?: string }
        Returns: {
          out_actual_time_ms: number
          out_created_at: string
          out_cutoff_used: string
          out_id: string
          out_index_scan_used: boolean
          out_plan_json: Json
          out_plan_text: string
          out_shared_buffers_hit: number
          out_shared_buffers_read: number
          out_target_table: string
          out_total_cost: number
          out_triggered_by: string
        }[]
      }
      generate_cycle_assignments: {
        Args: { _cycle_id: string }
        Returns: {
          out_created: number
          out_skipped: number
        }[]
      }
      generate_due_pulse_occurrences: {
        Args: never
        Returns: {
          new_survey_id: string
          source_survey_id: string
        }[]
      }
      generate_pulse_occurrence: {
        Args: { _force?: boolean; _survey_id: string }
        Returns: string
      }
      get_cleanup_explain_log: {
        Args: { _limit?: number }
        Returns: {
          out_actual_time_ms: number
          out_created_at: string
          out_cutoff_used: string
          out_id: string
          out_index_scan_used: boolean
          out_plan_json: Json
          out_plan_text: string
          out_shared_buffers_hit: number
          out_shared_buffers_read: number
          out_target_table: string
          out_total_cost: number
          out_triggered_by: string
          out_triggered_by_email: string
        }[]
      }
      get_cleanup_job_runs: {
        Args: { _index_created_at?: string; _window_days?: number }
        Returns: {
          out_duration_s: number
          out_end_time: string
          out_phase: string
          out_return_message: string
          out_runid: number
          out_start_time: string
          out_status: string
        }[]
      }
      get_cleanup_recent_runs: {
        Args: { _minutes?: number }
        Returns: {
          out_duration_s: number
          out_end_time: string
          out_jobid: number
          out_jobname: string
          out_return_message: string
          out_runid: number
          out_start_time: string
          out_status: string
        }[]
      }
      get_cleanup_run_log: {
        Args: { _limit?: number }
        Returns: {
          out_batches_run: number
          out_created_at: string
          out_deleted_rows: number
          out_duration_ms: number
          out_id: string
          out_notes: string
          out_table_name: string
          out_triggered_by: string
          out_triggered_by_email: string
          out_triggered_by_name: string
        }[]
      }
      get_climate_enps_history: {
        Args: never
        Returns: {
          created_at: string
          enps: number
          name: string
          survey_id: string
        }[]
      }
      get_engagement_risk_scores: {
        Args: { _min_n?: number; _period_end?: string; _period_start?: string }
        Returns: {
          delta_enps: number
          department_id: string
          department_name: string
          dias_ausencia: number
          enps_anterior: number
          enps_atual: number
          one_on_ones: number
          respondentes: number
          risco: string
          score_risco: number
        }[]
      }
      get_climate_heatmap: {
        Args: { _min_n?: number; _survey_id: string }
        Returns: {
          out_avg_score: number
          out_department: string
          out_dimension: string
          out_respondents: number
          out_responses: number
          out_suppressed: boolean
        }[]
      }
      get_survey_group_comparison: {
        Args: { _dimension?: string; _min_n?: number; _survey_id: string }
        Returns: {
          out_avg_score: number
          out_company_avg: number
          out_dimension: string
          out_group: string
          out_respondents: number
          out_responses: number
          out_suppressed: boolean
        }[]
      }
      get_climate_metrics: {
        Args: { _survey_id: string }
        Returns: {
          detractors: number
          enps: number
          neutrals: number
          promoters: number
          respondent_count: number
          response_count: number
          response_rate: number
          satisfaction: number
          total_audience: number
        }[]
      }
      get_leadership_scores: {
        Args: { _period_end?: string; _period_start?: string }
        Returns: {
          department: string
          feedbacks_enviados: number
          liderados: number
          manager_id: string
          manager_name: string
          media_clima: number
          one_on_ones_realizados: number
          score_lideranca: number
        }[]
      }
      get_compensation_alerts_by_user: {
        Args: {
          _limit?: number
          _offset?: number
          _severity?: string
          _user_id: string
        }
        Returns: {
          out_balance_min: number
          out_created_at: string
          out_id: string
          out_notes: string
          out_notified: boolean
          out_over_cap_min: number
          out_severity: string
          out_total_count: number
          out_under_cap_min: number
        }[]
      }
      get_cron_failures_recent: {
        Args: { _minutes?: number }
        Returns: {
          end_time: string
          jobid: number
          jobname: string
          return_message: string
          runid: number
          start_time: string
          status: string
        }[]
      }
      get_cron_job_history: {
        Args: { _jobid: number; _minutes?: number }
        Returns: {
          duration_s: number
          end_time: string
          jobid: number
          jobname: string
          return_message: string
          runid: number
          start_time: string
          status: string
        }[]
      }
      get_cron_jobs_status: {
        Args: never
        Returns: {
          active: boolean
          command: string
          jobid: number
          jobname: string
          last_duration_s: number
          last_message: string
          last_start_time: string
          last_status: string
          schedule: string
        }[]
      }
      get_cron_run_details: {
        Args: { _minutes?: number }
        Returns: {
          duration_s: number
          end_time: string
          jobid: number
          jobname: string
          return_message: string
          runid: number
          start_time: string
          status: string
        }[]
      }
      get_current_shift: {
        Args: { _on_date?: string; _user_id: string }
        Returns: {
          break_minutes: number
          code: string
          days_of_week: number[]
          end_time: string
          is_night_shift: boolean
          name: string
          shift_id: string
          start_time: string
          tolerance_minutes: number
        }[]
      }
      get_cycle_progress: {
        Args: { _cycle_id: string }
        Returns: {
          out_completion_pct: number
          out_in_progress: number
          out_pending: number
          out_submitted: number
          out_total: number
          out_type: string
        }[]
      }
      get_db_connections_stats: {
        Args: never
        Returns: {
          out_active: number
          out_by_application: Json
          out_idle: number
          out_idle_in_transaction: number
          out_max_connections: number
          out_total: number
          out_waiting: number
        }[]
      }
      get_db_storage_stats: {
        Args: { _limit?: number }
        Returns: {
          out_db_size_bytes: number
          out_db_size_pretty: string
          out_indexes_bytes: number
          out_row_estimate: number
          out_table_bytes: number
          out_table_name: string
          out_toast_bytes: number
          out_total_bytes: number
          out_total_pretty: string
        }[]
      }
      get_engagement_scores: { Args: { _survey_id: string }; Returns: Json }
      get_pulse_trend: {
        Args: { _factor_id?: string | null; _months?: number }
        Returns: Json
      }
      get_feedback_metrics: { Args: never; Returns: Json }
      get_learning_leaderboard: {
        Args: { _limit?: number }
        Returns: {
          out_avatar_url: string
          out_badges: number
          out_department: string
          out_full_name: string
          out_paths_completed: number
          out_points: number
          out_user_id: string
        }[]
      }
      get_my_competency_radar: {
        Args: never
        Returns: {
          avg_score: number
          competency_id: string
          competency_name: string
          samples: number
        }[]
      }
      get_my_email: { Args: never; Returns: string }
      get_my_manager_id: { Args: never; Returns: string }
      get_nine_box_matrix: {
        Args: { _config_id?: string; _cycle_id: string }
        Returns: {
          out_avatar_url: string
          out_config_id: string
          out_department: string
          out_final_perf_box: number
          out_final_pot_box: number
          out_full_name: string
          out_job_title: string
          out_notes: string
          out_perf_score: number
          out_placed_by: string
          out_pot_score: number
          out_suggested_perf_box: number
          out_suggested_pot_box: number
          out_user_id: string
        }[]
      }
      get_okr_metrics: {
        Args: { _period?: string; _scope?: string }
        Returns: {
          at_risk: number
          avg_progress: number
          completed: number
          in_progress: number
          not_started: number
          total: number
        }[]
      }
      get_okr_periods: {
        Args: never
        Returns: {
          period: string
        }[]
      }
      get_one_on_one_metrics: { Args: never; Returns: Json }
      get_people_analytics: { Args: { p_days?: number }; Returns: Json }
      get_rate_limit_hit_types: { Args: never; Returns: string[] }
      get_rate_limit_hits: {
        Args: {
          _limit?: number
          _offset?: number
          _order_by?: string
          _order_dir?: string
          _search?: string
          _since?: string
          _type?: string
        }
        Returns: {
          actor_email: string
          actor_id: string
          actor_name: string
          created_at: string
          hit_count: number
          id: string
          recipient_email: string
          recipient_name: string
          title: string
          total_count: number
          type: string
          user_id: string
          window_start: string
        }[]
      }
      get_rate_limit_hits_summary: { Args: never; Returns: Json }
      get_recent_sensitive_action_bursts: {
        Args: { _threshold?: number; _window_minutes?: number }
        Returns: {
          action_count: number
          actor_email: string
          actor_id: string
          actor_name: string
          distinct_actions: number
          first_at: string
          last_at: string
        }[]
      }
      get_recognition_metrics: {
        Args: { _days?: number; _limit?: number }
        Returns: Json
      }
      get_security_audit_by_actor: {
        Args: {
          _action?: string
          _actor_id: string
          _limit?: number
          _offset?: number
          _since?: string
          _until?: string
        }
        Returns: {
          out_action: string
          out_created_at: string
          out_id: string
          out_new_data: Json
          out_old_data: Json
          out_target_id: string
          out_target_table: string
          out_target_user_email: string
          out_target_user_id: string
          out_target_user_name: string
          out_total_count: number
        }[]
      }
      get_security_audit_log:
        | {
            Args: { _limit?: number; _offset?: number }
            Returns: {
              action: string
              actor_email: string
              actor_id: string
              actor_name: string
              created_at: string
              id: string
              new_data: Json
              old_data: Json
              target_id: string
              target_table: string
              target_user_email: string
              target_user_id: string
              target_user_name: string
              total_count: number
            }[]
          }
        | {
            Args: {
              _action?: string
              _actor_search?: string
              _date_from?: string
              _date_to?: string
              _limit?: number
              _offset?: number
              _target_id_search?: string
              _target_table?: string
              _target_user_search?: string
            }
            Returns: {
              action: string
              actor_email: string
              actor_id: string
              actor_name: string
              created_at: string
              id: string
              new_data: Json
              old_data: Json
              target_id: string
              target_table: string
              target_user_email: string
              target_user_id: string
              target_user_name: string
              total_count: number
            }[]
          }
      get_slow_queries: {
        Args: { _limit?: number }
        Returns: {
          out_calls: number
          out_max_ms: number
          out_mean_ms: number
          out_query: string
          out_rows: number
          out_total_ms: number
        }[]
      }
      get_survey_keyword_cloud: {
        Args: { _limit?: number; _survey_id: string }
        Returns: {
          count: number
          term: string
        }[]
      }
      get_survey_text_responses: {
        Args: {
          _limit?: number
          _offset?: number
          _search?: string
          _survey_id: string
        }
        Returns: {
          comment: string
          created_at: string
          question_text: string
          total_count: number
        }[]
      }
      get_trainings_metrics: { Args: never; Returns: Json }
      get_user_email: { Args: { _user_id: string }; Returns: string }
      get_weighted_scores: {
        Args: { _cycle_id: string }
        Returns: {
          out_department: string
          out_evaluations_submitted: number
          out_evaluee_id: string
          out_evaluee_name: string
          out_final_score: number
          out_score_manager: number
          out_score_peer: number
          out_score_self: number
          out_score_subordinate: number
        }[]
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_calibration_participant: {
        Args: { _session_id: string; _user_id: string }
        Returns: boolean
      }
      is_calibration_session_closed: {
        Args: { _session_id: string }
        Returns: boolean
      }
      is_manager_of: {
        Args: { _employee: string; _manager: string }
        Returns: boolean
      }
      is_profile_related: { Args: { _target: string }; Returns: boolean }
      leave_balance_remaining: {
        Args: { _leave_type_id: string; _user_id: string; _year: number }
        Returns: number
      }
      log_own_security_event: {
        Args: {
          _action: string
          _target_id?: string
          _target_table?: string
        }
        Returns: undefined
      }
      log_security_event: {
        Args: {
          _action: string
          _new_data: Json
          _old_data: Json
          _target_id: string
          _target_table: string
          _target_user_id: string
        }
        Returns: undefined
      }
      notify_sensitive_action_burst: {
        Args: { _actor_id: string; _count: number; _window_minutes?: number }
        Returns: number
      }
      notify_user: {
        Args: {
          _link?: string
          _message?: string
          _title: string
          _type: string
          _user_id: string
        }
        Returns: string
      }
      replace_user_pinned: {
        Args: { _items: Json }
        Returns: {
          id: string
          item_id: string
          kind: string
          label: string
          path: string
          pinned_at: string
          position: number
          sublabel: string | null
          updated_at: string
          user_id: string
        }[]
        SetofOptions: {
          from: "*"
          to: "user_pinned_searches"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      resend_compensation_alert: { Args: { _alert_id: string }; Returns: Json }
      run_cleanup_rate_limits_logged: {
        Args: never
        Returns: {
          out_batches_run: number
          out_deleted_rows: number
          out_duration_ms: number
          out_table_name: string
        }[]
      }
      start_employee_onboarding: {
        Args: {
          _buddy_id?: string
          _checklist_id: string
          _start_date: string
          _user_id: string
        }
        Returns: string
      }
      submit_leave_request: {
        Args: {
          _end_date: string
          _half_day_end?: boolean
          _half_day_start?: boolean
          _leave_type_id: string
          _reason?: string
          _start_date: string
        }
        Returns: string
      }
      submit_medical_certificate: {
        Args: {
          _anexo_path?: string
          _cid?: string
          _data_inicial: string
          _dias_afastamento: number
          _idempotency_key?: string
          _medico_crm?: string
          _medico_nome?: string
          _observacao?: string
          _tipo: string
        }
        Returns: string
      }
      submit_opinion_message: {
        Args: { _body: string; _category?: string }
        Returns: string
      }
      update_security_alert_settings: {
        Args: {
          _alert_type: string
          _cooldown_minutes: number
          _threshold: number
          _window_minutes: number
        }
        Returns: {
          alert_type: string
          cooldown_minutes: number
          threshold: number
          updated_at: string
          updated_by: string | null
          window_minutes: number
        }
        SetofOptions: {
          from: "*"
          to: "security_alert_settings"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      verify_api_token: {
        Args: { _token: string }
        Returns: {
          owner_id: string
          scopes: string[]
          token_id: string
        }[]
      }
    }
    Enums: {
      opinion_message_status: "new" | "in_review" | "answered" | "archived"
      action_plan_priority: "low" | "medium" | "high" | "critical"
      action_plan_status: "draft" | "active" | "paused" | "completed" | "cancelled"
      app_role: "admin" | "gestor" | "colaborador"
      cycle_status: "draft" | "active" | "closed"
      enrollment_status: "not_started" | "in_progress" | "completed"
      evaluation_status: "pending" | "in_progress" | "submitted"
      evaluation_type: "self" | "peer" | "manager" | "subordinate"
      feedback_type: "praise" | "constructive" | "suggestion" | "request"
      meeting_status: "scheduled" | "completed" | "cancelled"
      objective_scope: "individual" | "team" | "company"
      objective_status:
        | "not_started"
        | "in_progress"
        | "at_risk"
        | "completed"
        | "cancelled"
      pdi_status: "draft" | "active" | "completed" | "cancelled"
      question_type:
        | "boolean"
        | "date"
        | "enps"
        | "matrix"
        | "multiple_choice"
        | "nps"
        | "ranking"
        | "scale"
        | "single_choice"
        | "slider"
        | "text"
      survey_status: "draft" | "active" | "closed"
      training_type: "course" | "trail" | "workshop" | "reading"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      action_plan_priority: ["low", "medium", "high", "critical"],
      action_plan_status: ["draft", "active", "paused", "completed", "cancelled"],
      app_role: ["admin", "gestor", "colaborador"],
      cycle_status: ["draft", "active", "closed"],
      enrollment_status: ["not_started", "in_progress", "completed"],
      evaluation_status: ["pending", "in_progress", "submitted"],
      evaluation_type: ["self", "peer", "manager", "subordinate"],
      feedback_type: ["praise", "constructive", "suggestion", "request"],
      meeting_status: ["scheduled", "completed", "cancelled"],
      objective_scope: ["individual", "team", "company"],
      objective_status: [
        "not_started",
        "in_progress",
        "at_risk",
        "completed",
        "cancelled",
      ],
      pdi_status: ["draft", "active", "completed", "cancelled"],
      question_type: [
        "boolean",
        "date",
        "enps",
        "matrix",
        "multiple_choice",
        "nps",
        "ranking",
        "scale",
        "single_choice",
        "slider",
        "text",
      ],
      survey_status: ["draft", "active", "closed"],
      training_type: ["course", "trail", "workshop", "reading"],
    },
  },
} as const
