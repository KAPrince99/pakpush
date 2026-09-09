export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type Database = {
  public: {
    Tables: {
      generations: {
        Row: {
          id: string;
          user_id: string;
          product_ref: string;
          model_ref: string;
          model_source: Database["public"]["Enums"]["model_source"];
          model_image_url: string;
          clothing_image_url: string | null;
          product_image_url: string | null;
          status: Database["public"]["Enums"]["generation_status"];
          output_url: string | null;
          error: string | null;
          created_at: string;
          updated_at: string;
          completed_at: string | null;
        };
        Insert: {
          id?: string;
          user_id: string;
          product_ref: string;
          model_ref: string;
          model_source: Database["public"]["Enums"]["model_source"];
          model_image_url: string;
          clothing_image_url?: string | null;
          product_image_url?: string | null;
          status?: Database["public"]["Enums"]["generation_status"];
          output_url?: string | null;
          error?: string | null;
          created_at?: string;
          updated_at?: string;
          completed_at?: string | null;
        };
        Update: {
          id?: string;
          user_id?: string;
          product_ref?: string;
          model_ref?: string;
          model_source?: Database["public"]["Enums"]["model_source"];
          model_image_url?: string;
          clothing_image_url?: string | null;
          product_image_url?: string | null;
          status?: Database["public"]["Enums"]["generation_status"];
          output_url?: string | null;
          error?: string | null;
          created_at?: string;
          updated_at?: string;
          completed_at?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "generations_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "users";
            referencedColumns: ["id"];
          },
        ];
      };
      model_generations: {
        Row: {
          id: string;
          user_id: string;
          source_image_url: string;
          source_image_urls: string[] | null;
          user_prompt: string | null;
          status: Database["public"]["Enums"]["generation_status"];
          output_url: string | null;
          error: string | null;
          created_at: string;
          updated_at: string;
          completed_at: string | null;
        };
        Insert: {
          id?: string;
          user_id: string;
          source_image_url: string;
          source_image_urls?: string[] | null;
          user_prompt?: string | null;
          status?: Database["public"]["Enums"]["generation_status"];
          output_url?: string | null;
          error?: string | null;
          created_at?: string;
          updated_at?: string;
          completed_at?: string | null;
        };
        Update: {
          id?: string;
          user_id?: string;
          source_image_url?: string;
          source_image_urls?: string[] | null;
          user_prompt?: string | null;
          status?: Database["public"]["Enums"]["generation_status"];
          output_url?: string | null;
          error?: string | null;
          created_at?: string;
          updated_at?: string;
          completed_at?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "model_generations_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "users";
            referencedColumns: ["id"];
          },
        ];
      };
      user_models: {
        Row: {
          id: string;
          user_id: string;
          name: string;
          slug: string;
          image_url: string;
          source_model_generation_id: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          name: string;
          slug: string;
          image_url: string;
          source_model_generation_id?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          name?: string;
          slug?: string;
          image_url?: string;
          source_model_generation_id?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "user_models_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "users";
            referencedColumns: ["id"];
          },
        ];
      };
      reference_generations: {
        Row: {
          id: string;
          user_id: string;
          reference_image_url: string;
          product_ref: string;
          model_ref: string;
          model_source: Database["public"]["Enums"]["model_source"];
          model_image_url: string;
          clothing_image_url: string | null;
          product_image_url: string | null;
          user_prompt: string | null;
          status: Database["public"]["Enums"]["generation_status"];
          output_url: string | null;
          error: string | null;
          created_at: string;
          updated_at: string;
          completed_at: string | null;
        };
        Insert: {
          id?: string;
          user_id: string;
          reference_image_url: string;
          product_ref: string;
          model_ref: string;
          model_source: Database["public"]["Enums"]["model_source"];
          model_image_url: string;
          clothing_image_url?: string | null;
          product_image_url?: string | null;
          user_prompt?: string | null;
          status?: Database["public"]["Enums"]["generation_status"];
          output_url?: string | null;
          error?: string | null;
          created_at?: string;
          updated_at?: string;
          completed_at?: string | null;
        };
        Update: {
          id?: string;
          user_id?: string;
          reference_image_url?: string;
          product_ref?: string;
          model_ref?: string;
          model_source?: Database["public"]["Enums"]["model_source"];
          model_image_url?: string;
          clothing_image_url?: string | null;
          product_image_url?: string | null;
          user_prompt?: string | null;
          status?: Database["public"]["Enums"]["generation_status"];
          output_url?: string | null;
          error?: string | null;
          created_at?: string;
          updated_at?: string;
          completed_at?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "reference_generations_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "users";
            referencedColumns: ["id"];
          },
        ];
      };
      campaign_generations: {
        Row: {
          id: string;
          user_id: string;
          reference_image_url: string;
          product_ref: string;
          product_image_url: string;
          product_name: string | null;
          user_prompt: string | null;
          status: Database["public"]["Enums"]["generation_status"];
          output_url: string | null;
          error: string | null;
          created_at: string;
          updated_at: string;
          completed_at: string | null;
        };
        Insert: {
          id?: string;
          user_id: string;
          reference_image_url: string;
          product_ref: string;
          product_image_url: string;
          product_name?: string | null;
          user_prompt?: string | null;
          status?: Database["public"]["Enums"]["generation_status"];
          output_url?: string | null;
          error?: string | null;
          created_at?: string;
          updated_at?: string;
          completed_at?: string | null;
        };
        Update: {
          id?: string;
          user_id?: string;
          reference_image_url?: string;
          product_ref?: string;
          product_image_url?: string;
          product_name?: string | null;
          user_prompt?: string | null;
          status?: Database["public"]["Enums"]["generation_status"];
          output_url?: string | null;
          error?: string | null;
          created_at?: string;
          updated_at?: string;
          completed_at?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "campaign_generations_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "users";
            referencedColumns: ["id"];
          },
        ];
      };
      apply_profiles: {
        Row: {
          id: string;
          user_id: string;
          full_name: string | null;
          email: string | null;
          phone: string | null;
          location: string | null;
          headline: string | null;
          professional_summary: string | null;
          linkedin_url: string | null;
          github_url: string | null;
          portfolio_url: string | null;
          website_url: string | null;
          source_cv_text: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          full_name?: string | null;
          email?: string | null;
          phone?: string | null;
          location?: string | null;
          headline?: string | null;
          professional_summary?: string | null;
          linkedin_url?: string | null;
          github_url?: string | null;
          portfolio_url?: string | null;
          website_url?: string | null;
          source_cv_text?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          full_name?: string | null;
          email?: string | null;
          phone?: string | null;
          location?: string | null;
          headline?: string | null;
          professional_summary?: string | null;
          linkedin_url?: string | null;
          github_url?: string | null;
          portfolio_url?: string | null;
          website_url?: string | null;
          source_cv_text?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "apply_profiles_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: true;
            referencedRelation: "users";
            referencedColumns: ["id"];
          },
        ];
      };
      apply_experiences: {
        Row: {
          id: string;
          user_id: string;
          profile_id: string;
          company: string;
          title: string;
          location: string | null;
          start_date: string | null;
          end_date: string | null;
          is_current: boolean;
          bullets: string[];
          sort_order: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          profile_id: string;
          company: string;
          title: string;
          location?: string | null;
          start_date?: string | null;
          end_date?: string | null;
          is_current?: boolean;
          bullets?: string[];
          sort_order?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          profile_id?: string;
          company?: string;
          title?: string;
          location?: string | null;
          start_date?: string | null;
          end_date?: string | null;
          is_current?: boolean;
          bullets?: string[];
          sort_order?: number;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "apply_experiences_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "users";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "apply_experiences_profile_id_fkey";
            columns: ["profile_id"];
            isOneToOne: false;
            referencedRelation: "apply_profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      apply_projects: {
        Row: {
          id: string;
          user_id: string;
          profile_id: string;
          name: string;
          description: string | null;
          url: string | null;
          technologies: string[];
          bullets: string[];
          sort_order: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          profile_id: string;
          name: string;
          description?: string | null;
          url?: string | null;
          technologies?: string[];
          bullets?: string[];
          sort_order?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          profile_id?: string;
          name?: string;
          description?: string | null;
          url?: string | null;
          technologies?: string[];
          bullets?: string[];
          sort_order?: number;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "apply_projects_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "users";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "apply_projects_profile_id_fkey";
            columns: ["profile_id"];
            isOneToOne: false;
            referencedRelation: "apply_profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      apply_skills: {
        Row: {
          id: string;
          user_id: string;
          profile_id: string;
          name: string;
          category: Database["public"]["Enums"]["apply_skill_category"];
          sort_order: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          profile_id: string;
          name: string;
          category: Database["public"]["Enums"]["apply_skill_category"];
          sort_order?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          profile_id?: string;
          name?: string;
          category?: Database["public"]["Enums"]["apply_skill_category"];
          sort_order?: number;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "apply_skills_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "users";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "apply_skills_profile_id_fkey";
            columns: ["profile_id"];
            isOneToOne: false;
            referencedRelation: "apply_profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      apply_education: {
        Row: {
          id: string;
          user_id: string;
          profile_id: string;
          institution: string;
          degree: string | null;
          field: string | null;
          start_date: string | null;
          end_date: string | null;
          sort_order: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          profile_id: string;
          institution: string;
          degree?: string | null;
          field?: string | null;
          start_date?: string | null;
          end_date?: string | null;
          sort_order?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          profile_id?: string;
          institution?: string;
          degree?: string | null;
          field?: string | null;
          start_date?: string | null;
          end_date?: string | null;
          sort_order?: number;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "apply_education_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "users";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "apply_education_profile_id_fkey";
            columns: ["profile_id"];
            isOneToOne: false;
            referencedRelation: "apply_profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      apply_certifications: {
        Row: {
          id: string;
          user_id: string;
          profile_id: string;
          name: string;
          issuer: string | null;
          issued_on: string | null;
          url: string | null;
          sort_order: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          profile_id: string;
          name: string;
          issuer?: string | null;
          issued_on?: string | null;
          url?: string | null;
          sort_order?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          profile_id?: string;
          name?: string;
          issuer?: string | null;
          issued_on?: string | null;
          url?: string | null;
          sort_order?: number;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "apply_certifications_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "users";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "apply_certifications_profile_id_fkey";
            columns: ["profile_id"];
            isOneToOne: false;
            referencedRelation: "apply_profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      apply_jobs: {
        Row: {
          id: string;
          user_id: string;
          title: string;
          company: string;
          location: string | null;
          url: string | null;
          description: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          title: string;
          company: string;
          location?: string | null;
          url?: string | null;
          description: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          title?: string;
          company?: string;
          location?: string | null;
          url?: string | null;
          description?: string;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "apply_jobs_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "users";
            referencedColumns: ["id"];
          },
        ];
      };
      apply_applications: {
        Row: {
          id: string;
          user_id: string;
          job_id: string;
          status: Database["public"]["Enums"]["apply_application_status"];
          notes: string;
          fit_score: number | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          job_id: string;
          status?: Database["public"]["Enums"]["apply_application_status"];
          notes?: string;
          fit_score?: number | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          job_id?: string;
          status?: Database["public"]["Enums"]["apply_application_status"];
          notes?: string;
          fit_score?: number | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "apply_applications_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "users";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "apply_applications_job_id_fkey";
            columns: ["job_id"];
            isOneToOne: false;
            referencedRelation: "apply_jobs";
            referencedColumns: ["id"];
          },
        ];
      };
      apply_job_analyses: {
        Row: {
          id: string;
          user_id: string;
          application_id: string;
          job_id: string;
          content: Json;
          model: string;
          prompt_version: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          application_id: string;
          job_id: string;
          content: Json;
          model: string;
          prompt_version: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          application_id?: string;
          job_id?: string;
          content?: Json;
          model?: string;
          prompt_version?: string;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "apply_job_analyses_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "users";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "apply_job_analyses_application_id_fkey";
            columns: ["application_id"];
            isOneToOne: true;
            referencedRelation: "apply_applications";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "apply_job_analyses_job_id_fkey";
            columns: ["job_id"];
            isOneToOne: false;
            referencedRelation: "apply_jobs";
            referencedColumns: ["id"];
          },
        ];
      };
      users: {
        Row: {
          id: string;
          clerk_id: string;
          email: string;
          full_name: string | null;
          avatar_url: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          clerk_id: string;
          email: string;
          full_name?: string | null;
          avatar_url?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          clerk_id?: string;
          email?: string;
          full_name?: string | null;
          avatar_url?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: {
      generation_status: "pending" | "processing" | "completed" | "failed";
      model_source: "preset" | "upload";
      apply_skill_category:
        | "language"
        | "framework"
        | "tool"
        | "domain"
        | "soft";
      apply_application_status:
        | "interested"
        | "applied"
        | "interview"
        | "rejected"
        | "offer";
    };
    CompositeTypes: Record<string, never>;
  };
};
