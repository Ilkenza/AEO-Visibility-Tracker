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
      competitors: {
        Row: {
          aliases: string[]
          created_at: string
          id: string
          name: string
          project_id: string
        }
        Insert: {
          aliases?: string[]
          created_at?: string
          id?: string
          name: string
          project_id: string
        }
        Update: {
          aliases?: string[]
          created_at?: string
          id?: string
          name?: string
          project_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "competitors_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      plan_limits: {
        Row: {
          max_projects: number
          max_questions: number
          monthly_run_quota: number
          plan: Database["public"]["Enums"]["plan_tier"]
        }
        Insert: {
          max_projects: number
          max_questions: number
          monthly_run_quota: number
          plan: Database["public"]["Enums"]["plan_tier"]
        }
        Update: {
          max_projects?: number
          max_questions?: number
          monthly_run_quota?: number
          plan?: Database["public"]["Enums"]["plan_tier"]
        }
        Relationships: []
      }
      profiles: {
        Row: {
          created_at: string
          email: string
          id: string
          period_started_at: string
          plan: Database["public"]["Enums"]["plan_tier"]
          role: Database["public"]["Enums"]["user_role"]
          runs_used_this_period: number
        }
        Insert: {
          created_at?: string
          email: string
          id: string
          period_started_at?: string
          plan?: Database["public"]["Enums"]["plan_tier"]
          role?: Database["public"]["Enums"]["user_role"]
          runs_used_this_period?: number
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          period_started_at?: string
          plan?: Database["public"]["Enums"]["plan_tier"]
          role?: Database["public"]["Enums"]["user_role"]
          runs_used_this_period?: number
        }
        Relationships: []
      }
      projects: {
        Row: {
          auto_weekly: boolean
          brand_aliases: string[]
          brand_name: string
          created_at: string
          id: string
          name: string
          niche: string | null
          owner_id: string
        }
        Insert: {
          auto_weekly?: boolean
          brand_aliases?: string[]
          brand_name: string
          created_at?: string
          id?: string
          name: string
          niche?: string | null
          owner_id?: string
        }
        Update: {
          auto_weekly?: boolean
          brand_aliases?: string[]
          brand_name?: string
          created_at?: string
          id?: string
          name?: string
          niche?: string | null
          owner_id?: string
        }
        Relationships: []
      }
      questions: {
        Row: {
          created_at: string
          id: string
          is_active: boolean
          project_id: string
          text: string
        }
        Insert: {
          created_at?: string
          id?: string
          is_active?: boolean
          project_id: string
          text: string
        }
        Update: {
          created_at?: string
          id?: string
          is_active?: boolean
          project_id?: string
          text?: string
        }
        Relationships: [
          {
            foreignKeyName: "questions_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      run_results: {
        Row: {
          brand_mentioned: boolean
          brand_position: number | null
          created_at: string
          engine: Database["public"]["Enums"]["ai_engine"]
          error: string | null
          id: string
          mentions: Json
          question_id: string | null
          raw_answer: string | null
          run_id: string
        }
        Insert: {
          brand_mentioned?: boolean
          brand_position?: number | null
          created_at?: string
          engine: Database["public"]["Enums"]["ai_engine"]
          error?: string | null
          id?: string
          mentions?: Json
          question_id?: string | null
          raw_answer?: string | null
          run_id: string
        }
        Update: {
          brand_mentioned?: boolean
          brand_position?: number | null
          created_at?: string
          engine?: Database["public"]["Enums"]["ai_engine"]
          error?: string | null
          id?: string
          mentions?: Json
          question_id?: string | null
          raw_answer?: string | null
          run_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "run_results_question_id_fkey"
            columns: ["question_id"]
            isOneToOne: false
            referencedRelation: "questions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "run_results_run_id_fkey"
            columns: ["run_id"]
            isOneToOne: false
            referencedRelation: "runs"
            referencedColumns: ["id"]
          },
        ]
      }
      runs: {
        Row: {
          created_at: string
          engines: Database["public"]["Enums"]["ai_engine"][]
          error: string | null
          finished_at: string | null
          id: string
          project_id: string
          started_at: string
          status: Database["public"]["Enums"]["run_status"]
          trigger: Database["public"]["Enums"]["run_trigger"]
          visibility_pct: number | null
        }
        Insert: {
          created_at?: string
          engines?: Database["public"]["Enums"]["ai_engine"][]
          error?: string | null
          finished_at?: string | null
          id?: string
          project_id: string
          started_at?: string
          status?: Database["public"]["Enums"]["run_status"]
          trigger?: Database["public"]["Enums"]["run_trigger"]
          visibility_pct?: number | null
        }
        Update: {
          created_at?: string
          engines?: Database["public"]["Enums"]["ai_engine"][]
          error?: string | null
          finished_at?: string | null
          id?: string
          project_id?: string
          started_at?: string
          status?: Database["public"]["Enums"]["run_status"]
          trigger?: Database["public"]["Enums"]["run_trigger"]
          visibility_pct?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "runs_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      [_ in never]: never
    }
    Enums: {
      ai_engine: "openai" | "perplexity" | "anthropic"
      plan_tier: "free" | "pro" | "agency"
      run_status: "running" | "done" | "error"
      run_trigger: "manual" | "scheduled"
      user_role: "user" | "admin"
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
      ai_engine: ["openai", "perplexity", "anthropic"],
      plan_tier: ["free", "pro", "agency"],
      run_status: ["running", "done", "error"],
      run_trigger: ["manual", "scheduled"],
      user_role: ["user", "admin"],
    },
  },
} as const
