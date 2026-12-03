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
    PostgrestVersion: "17.1"
  }
  public: {
    Tables: {
      archive: {
        Row: {
          at: string
          at_text: string | null
          author_id: string
          body: string
          city_id: string
          department: string
          entry_id: string
          hash: string | null
          kind: string
          legal_hold: boolean
          metrics: NonNullable<Json>
          prev_hash: string | null
          retention_years: number
          seq: number
          title: string
        }
        ComputedFields: never
        Insert: {
          at?: string
          at_text?: string | null
          author_id: string
          body: string
          city_id?: string
          department: string
          entry_id: string
          hash?: string | null
          kind: string
          legal_hold?: boolean
          metrics?: NonNullable<Json>
          prev_hash?: string | null
          retention_years?: number
          seq?: number
          title: string
        }
        Update: {
          at?: string
          at_text?: string | null
          author_id?: string
          body?: string
          city_id?: string
          department?: string
          entry_id?: string
          hash?: string | null
          kind?: string
          legal_hold?: boolean
          metrics?: NonNullable<Json>
          prev_hash?: string | null
          retention_years?: number
          seq?: number
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "archive_city_id_fkey"
            columns: ["city_id"]
            isOneToOne: false
            referencedRelation: "cities"
            referencedColumns: ["id"]
          },
        ]
      }
      cities: {
        Row: {
          config: NonNullable<Json>
          created_at: string
          created_by: string | null
          id: string
          name: string
          slug: string
        }
        ComputedFields: never
        Insert: {
          config?: NonNullable<Json>
          created_at?: string
          created_by?: string | null
          id?: string
          name: string
          slug: string
        }
        Update: {
          config?: NonNullable<Json>
          created_at?: string
          created_by?: string | null
          id?: string
          name?: string
          slug?: string
        }
        Relationships: []
      }
      city_delivery_providers: {
        Row: {
          channel: string
          city_id: string
          from_value: string
          hint: string
          provider: string
          secret_ciphertext: string
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          channel: string
          city_id: string
          from_value: string
          hint?: string
          provider: string
          secret_ciphertext: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          channel?: string
          city_id?: string
          from_value?: string
          hint?: string
          provider?: string
          secret_ciphertext?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "city_delivery_providers_city_id_fkey"
            columns: ["city_id"]
            isOneToOne: false
            referencedRelation: "cities"
            referencedColumns: ["id"]
          },
        ]
      }
      city_staff: {
        Row: {
          city_id: string
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          city_id: string
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          city_id?: string
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "city_staff_city_id_fkey"
            columns: ["city_id"]
            isOneToOne: false
            referencedRelation: "cities"
            referencedColumns: ["id"]
          },
        ]
      }
      civic_docs: {
        Row: {
          city_id: string
          collection: string
          data: NonNullable<Json>
          id: string
          is_public: boolean
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          city_id?: string
          collection: string
          data: NonNullable<Json>
          id: string
          is_public?: boolean
          updated_at?: string
        }
        Update: {
          city_id?: string
          collection?: string
          data?: NonNullable<Json>
          id?: string
          is_public?: boolean
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "civic_docs_city_id_fkey"
            columns: ["city_id"]
            isOneToOne: false
            referencedRelation: "cities"
            referencedColumns: ["id"]
          },
        ]
      }
      delivery_log: {
        Row: {
          channel: string
          city_id: string
          created_at: string
          error: string | null
          id: string
          kind: string
          post_id: string | null
          recipient: string
          status: string
          subject: string
        }
        ComputedFields: never
        Insert: {
          channel: string
          city_id?: string
          created_at?: string
          error?: string | null
          id?: string
          kind?: string
          post_id?: string | null
          recipient: string
          status: string
          subject?: string
        }
        Update: {
          channel?: string
          city_id?: string
          created_at?: string
          error?: string | null
          id?: string
          kind?: string
          post_id?: string | null
          recipient?: string
          status?: string
          subject?: string
        }
        Relationships: [
          {
            foreignKeyName: "delivery_log_city_id_fkey"
            columns: ["city_id"]
            isOneToOne: false
            referencedRelation: "cities"
            referencedColumns: ["id"]
          },
        ]
      }
      delivery_providers: {
        Row: {
          channel: string
          from_value: string
          hint: string
          provider: string
          secret_ciphertext: string
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          channel: string
          from_value: string
          hint?: string
          provider: string
          secret_ciphertext: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          channel?: string
          from_value?: string
          hint?: string
          provider?: string
          secret_ciphertext?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      feedback: {
        Row: {
          answers: NonNullable<Json>
          campaign_slug: string
          city_id: string
          created_at: string
          id: string
        }
        ComputedFields: never
        Insert: {
          answers?: NonNullable<Json>
          campaign_slug: string
          city_id?: string
          created_at?: string
          id?: string
        }
        Update: {
          answers?: NonNullable<Json>
          campaign_slug?: string
          city_id?: string
          created_at?: string
          id?: string
        }
        Relationships: [
          {
            foreignKeyName: "feedback_city_id_fkey"
            columns: ["city_id"]
            isOneToOne: false
            referencedRelation: "cities"
            referencedColumns: ["id"]
          },
        ]
      }
      subscribers: {
        Row: {
          channel: string
          city_id: string
          confirmed_at: string | null
          consent_at: string
          consent_text: string
          contact: string
          created_at: string
          id: string
          status: string
          token: string
          topics: string[]
          zones: string[]
        }
        ComputedFields: never
        Insert: {
          channel: string
          city_id?: string
          confirmed_at?: string | null
          consent_at?: string
          consent_text: string
          contact: string
          created_at?: string
          id?: string
          status?: string
          token?: string
          topics?: string[]
          zones?: string[]
        }
        Update: {
          channel?: string
          city_id?: string
          confirmed_at?: string | null
          consent_at?: string
          consent_text?: string
          contact?: string
          created_at?: string
          id?: string
          status?: string
          token?: string
          topics?: string[]
          zones?: string[]
        }
        Relationships: [
          {
            foreignKeyName: "subscribers_city_id_fkey"
            columns: ["city_id"]
            isOneToOne: false
            referencedRelation: "cities"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      has_city_role: {
        Args: {
          _city: string
          _role: Database["public"]["Enums"]["app_role"]
          _uid: string
        }
        Returns: boolean
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_city_staff: { Args: { _city: string; _uid: string }; Returns: boolean }
      is_staff: { Args: { _user_id: string }; Returns: boolean }
    }
    Enums: {
      app_role: "drafter" | "reviewer" | "publisher"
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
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
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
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
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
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
      app_role: ["drafter", "reviewer", "publisher"],
    },
  },
} as const
