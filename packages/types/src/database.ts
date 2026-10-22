export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  public: {
    Tables: {
      exercises: {
        Row: {
          contraindication_tags: string[];
          created_at: string;
          difficulty: string;
          equipment: string[];
          id: string;
          instructions: string | null;
          is_unilateral: boolean;
          mechanics: string;
          movement_pattern: string;
          name: string;
          primary_muscles: string[];
          secondary_muscles: string[];
          slug: string;
          updated_at: string;
        };
        Insert: {
          contraindication_tags?: string[];
          created_at?: string;
          difficulty: string;
          equipment?: string[];
          id?: string;
          instructions?: string | null;
          is_unilateral?: boolean;
          mechanics: string;
          movement_pattern: string;
          name: string;
          primary_muscles: string[];
          secondary_muscles?: string[];
          slug: string;
          updated_at?: string;
        };
        Update: {
          contraindication_tags?: string[];
          created_at?: string;
          difficulty?: string;
          equipment?: string[];
          id?: string;
          instructions?: string | null;
          is_unilateral?: boolean;
          mechanics?: string;
          movement_pattern?: string;
          name?: string;
          primary_muscles?: string[];
          secondary_muscles?: string[];
          slug?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      fitness_assessment_versions: {
        Row: {
          answers: Json;
          assessment_id: string;
          created_at: string;
          id: string;
          owner_id: string;
          profile: Json;
          version: number;
        };
        Insert: {
          answers: Json;
          assessment_id: string;
          created_at?: string;
          id?: string;
          owner_id: string;
          profile: Json;
          version: number;
        };
        Update: {
          answers?: Json;
          assessment_id?: string;
          created_at?: string;
          id?: string;
          owner_id?: string;
          profile?: Json;
          version?: number;
        };
        Relationships: [
          {
            foreignKeyName: 'fitness_assessment_versions_assessment_id_fkey';
            columns: ['assessment_id'];
            isOneToOne: false;
            referencedRelation: 'fitness_assessments';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'fitness_assessment_versions_owner_id_fkey';
            columns: ['owner_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      fitness_assessments: {
        Row: {
          answers: Json;
          created_at: string;
          current_version: number;
          deleted_at: string | null;
          id: string;
          owner_id: string;
          profile: Json | null;
          status: string;
          submitted_at: string | null;
          updated_at: string;
        };
        Insert: {
          answers?: Json;
          created_at?: string;
          current_version?: number;
          deleted_at?: string | null;
          id?: string;
          owner_id: string;
          profile?: Json | null;
          status?: string;
          submitted_at?: string | null;
          updated_at?: string;
        };
        Update: {
          answers?: Json;
          created_at?: string;
          current_version?: number;
          deleted_at?: string | null;
          id?: string;
          owner_id?: string;
          profile?: Json | null;
          status?: string;
          submitted_at?: string | null;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'fitness_assessments_owner_id_fkey';
            columns: ['owner_id'];
            isOneToOne: true;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      profiles: {
        Row: {
          auth_user_id: string;
          avatar_url: string | null;
          created_at: string;
          deleted_at: string | null;
          display_name: string | null;
          email: string;
          id: string;
          onboarding_completed: boolean;
          updated_at: string;
        };
        Insert: {
          auth_user_id: string;
          avatar_url?: string | null;
          created_at?: string;
          deleted_at?: string | null;
          display_name?: string | null;
          email: string;
          id?: string;
          onboarding_completed?: boolean;
          updated_at?: string;
        };
        Update: {
          auth_user_id?: string;
          avatar_url?: string | null;
          created_at?: string;
          deleted_at?: string | null;
          display_name?: string | null;
          email?: string;
          id?: string;
          onboarding_completed?: boolean;
          updated_at?: string;
        };
        Relationships: [];
      };
      workout_plan_versions: {
        Row: {
          created_at: string;
          generator_id: string;
          id: string;
          owner_id: string;
          plan_id: string;
          snapshot: Json;
          version: number;
        };
        Insert: {
          created_at?: string;
          generator_id: string;
          id?: string;
          owner_id: string;
          plan_id: string;
          snapshot: Json;
          version: number;
        };
        Update: {
          created_at?: string;
          generator_id?: string;
          id?: string;
          owner_id?: string;
          plan_id?: string;
          snapshot?: Json;
          version?: number;
        };
        Relationships: [
          {
            foreignKeyName: 'workout_plan_versions_owner_id_fkey';
            columns: ['owner_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'workout_plan_versions_plan_id_fkey';
            columns: ['plan_id'];
            isOneToOne: false;
            referencedRelation: 'workout_plans';
            referencedColumns: ['id'];
          },
        ];
      };
      workout_plans: {
        Row: {
          created_at: string;
          current_version: number;
          deleted_at: string | null;
          goal: string | null;
          id: string;
          latest_version: Json | null;
          owner_id: string;
          profile_version_ref: string | null;
          split_type: string | null;
          status: string;
          updated_at: string;
          weeks: number | null;
        };
        Insert: {
          created_at?: string;
          current_version?: number;
          deleted_at?: string | null;
          goal?: string | null;
          id?: string;
          latest_version?: Json | null;
          owner_id: string;
          profile_version_ref?: string | null;
          split_type?: string | null;
          status?: string;
          updated_at?: string;
          weeks?: number | null;
        };
        Update: {
          created_at?: string;
          current_version?: number;
          deleted_at?: string | null;
          goal?: string | null;
          id?: string;
          latest_version?: Json | null;
          owner_id?: string;
          profile_version_ref?: string | null;
          split_type?: string | null;
          status?: string;
          updated_at?: string;
          weeks?: number | null;
        };
        Relationships: [
          {
            foreignKeyName: 'workout_plans_owner_id_fkey';
            columns: ['owner_id'];
            isOneToOne: true;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      workout_sessions: {
        Row: {
          completed_at: string | null;
          created_at: string;
          day_index: number;
          id: string;
          owner_id: string;
          plan_id: string;
          plan_version: number;
          status: string;
          updated_at: string;
          week_index: number;
        };
        Insert: {
          completed_at?: string | null;
          created_at?: string;
          day_index: number;
          id?: string;
          owner_id: string;
          plan_id: string;
          plan_version: number;
          status?: string;
          updated_at?: string;
          week_index: number;
        };
        Update: {
          completed_at?: string | null;
          created_at?: string;
          day_index?: number;
          id?: string;
          owner_id?: string;
          plan_id?: string;
          plan_version?: number;
          status?: string;
          updated_at?: string;
          week_index?: number;
        };
        Relationships: [
          {
            foreignKeyName: 'workout_sessions_owner_id_fkey';
            columns: ['owner_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'workout_sessions_plan_id_fkey';
            columns: ['plan_id'];
            isOneToOne: false;
            referencedRelation: 'workout_plans';
            referencedColumns: ['id'];
          },
        ];
      };
      workout_templates: {
        Row: {
          created_at: string;
          days_per_week: number;
          definition: Json;
          id: string;
          name: string;
          slug: string;
          split_type: string;
          updated_at: string;
        };
        Insert: {
          created_at?: string;
          days_per_week: number;
          definition: Json;
          id?: string;
          name: string;
          slug: string;
          split_type: string;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          days_per_week?: number;
          definition?: Json;
          id?: string;
          name?: string;
          slug?: string;
          split_type?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      current_profile_id: { Args: never; Returns: string };
      fn_generate_workout_plan_v1: {
        Args: {
          p_generator_id: string;
          p_plan: Json;
          p_sessions: Json;
          p_snapshot: Json;
        };
        Returns: {
          created_at: string;
          current_version: number;
          deleted_at: string | null;
          goal: string | null;
          id: string;
          latest_version: Json | null;
          owner_id: string;
          profile_version_ref: string | null;
          split_type: string | null;
          status: string;
          updated_at: string;
          weeks: number | null;
        };
        SetofOptions: {
          from: '*';
          to: 'workout_plans';
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      fn_submit_fitness_assessment_v1: {
        Args: { p_assessment_id: string; p_profile: Json };
        Returns: {
          answers: Json;
          created_at: string;
          current_version: number;
          deleted_at: string | null;
          id: string;
          owner_id: string;
          profile: Json | null;
          status: string;
          submitted_at: string | null;
          updated_at: string;
        };
        SetofOptions: {
          from: '*';
          to: 'fitness_assessments';
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>;

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, 'public'>];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema['Tables'] & DefaultSchema['Views'])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Views'])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Views'])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema['Tables'] & DefaultSchema['Views'])
    ? (DefaultSchema['Tables'] & DefaultSchema['Views'])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema['Tables'] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables']
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema['Tables']
    ? DefaultSchema['Tables'][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema['Tables'] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables']
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema['Tables']
    ? DefaultSchema['Tables'][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    keyof DefaultSchema['Enums'] | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions['schema']]['Enums']
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions['schema']]['Enums'][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema['Enums']
    ? DefaultSchema['Enums'][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    keyof DefaultSchema['CompositeTypes'] | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions['schema']]['CompositeTypes']
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions['schema']]['CompositeTypes'][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema['CompositeTypes']
    ? DefaultSchema['CompositeTypes'][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  public: {
    Enums: {},
  },
} as const;
