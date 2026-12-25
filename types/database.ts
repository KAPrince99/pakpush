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
      user_catalog_items: {
        Row: {
          id: string;
          user_id: string;
          name: string;
          type: string;
          image_url: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          name: string;
          type: string;
          image_url: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          name?: string;
          type?: string;
          image_url?: string;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "user_catalog_items_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "users";
            referencedColumns: ["id"];
          },
        ];
      };
      user_brand_settings: {
        Row: {
          user_id: string;
          background_preset: string | null;
          on_model_background_scene_id: string | null;
          model_id: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          user_id: string;
          background_preset?: string | null;
          on_model_background_scene_id?: string | null;
          model_id?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          user_id?: string;
          background_preset?: string | null;
          on_model_background_scene_id?: string | null;
          model_id?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "user_brand_settings_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: true;
            referencedRelation: "users";
            referencedColumns: ["id"];
          },
        ];
      };
      studio_onboarding: {
        Row: {
          id: string;
          user_id: string;
          studio_key: string;
          status: string;
          completed_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          studio_key: string;
          status?: string;
          completed_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          studio_key?: string;
          status?: string;
          completed_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "studio_onboarding_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "users";
            referencedColumns: ["id"];
          },
        ];
      };
      user_credit_wallets: {
        Row: {
          user_id: string;
          balance: number;
          period_key: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          user_id: string;
          balance?: number;
          period_key?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          user_id?: string;
          balance?: number;
          period_key?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "user_credit_wallets_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: true;
            referencedRelation: "users";
            referencedColumns: ["id"];
          },
        ];
      };
      user_credit_ledger: {
        Row: {
          id: string;
          user_id: string;
          delta: number;
          balance_after: number;
          reason: string;
          tool: string | null;
          generation_id: string | null;
          image_slot: string | null;
          note: string | null;
          period_key: string | null;
          actor_id: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          delta: number;
          balance_after: number;
          reason: string;
          tool?: string | null;
          generation_id?: string | null;
          image_slot?: string | null;
          note?: string | null;
          period_key?: string | null;
          actor_id?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          delta?: number;
          balance_after?: number;
          reason?: string;
          tool?: string | null;
          generation_id?: string | null;
          image_slot?: string | null;
          note?: string | null;
          period_key?: string | null;
          actor_id?: string | null;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "user_credit_ledger_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "users";
            referencedColumns: ["id"];
          },
        ];
      };
      user_credit_charge_outbox: {
        Row: {
          id: string;
          user_id: string;
          generation_id: string;
          tool: string;
          image_slot: string;
          amount: number;
          error: string | null;
          status: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          generation_id: string;
          tool: string;
          image_slot: string;
          amount: number;
          error?: string | null;
          status?: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          generation_id?: string;
          tool?: string;
          image_slot?: string;
          amount?: number;
          error?: string | null;
          status?: string;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "user_credit_charge_outbox_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "users";
            referencedColumns: ["id"];
          },
        ];
      };
      user_credit_reservations: {
        Row: {
          id: string;
          user_id: string;
          generation_id: string;
          tool: string;
          amount_reserved: number;
          amount_settled: number;
          status: string;
          billing_plan: string;
          period_key: string;
          note: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          generation_id: string;
          tool: string;
          amount_reserved: number;
          amount_settled?: number;
          status?: string;
          billing_plan: string;
          period_key: string;
          note?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          generation_id?: string;
          tool?: string;
          amount_reserved?: number;
          amount_settled?: number;
          status?: string;
          billing_plan?: string;
          period_key?: string;
          note?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "user_credit_reservations_user_id_fkey";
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
      buffer_connections: {
        Row: {
          id: string;
          user_id: string;
          access_token: string;
          refresh_token: string;
          expires_at: string;
          buffer_account_id: string;
          channels: Json;
          channels_fetched_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          access_token: string;
          refresh_token: string;
          expires_at: string;
          buffer_account_id: string;
          channels?: Json;
          channels_fetched_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          access_token?: string;
          refresh_token?: string;
          expires_at?: string;
          buffer_account_id?: string;
          channels?: Json;
          channels_fetched_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "buffer_connections_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: true;
            referencedRelation: "users";
            referencedColumns: ["id"];
          },
        ];
      };
      buffer_publish_requests: {
        Row: {
          id: string;
          user_id: string;
          idempotency_key: string;
          kind: "publish" | "cancel";
          input_fingerprint: string;
          status: "pending" | "succeeded" | "failed";
          result_json: Json | null;
          error_code: string | null;
          error_message: string | null;
          actor_kind: "user" | "agent" | "system";
          actor_source: "ui" | "api" | "queue" | "webhook";
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          idempotency_key: string;
          kind: "publish" | "cancel";
          input_fingerprint: string;
          status?: "pending" | "succeeded" | "failed";
          result_json?: Json | null;
          error_code?: string | null;
          error_message?: string | null;
          actor_kind: "user" | "agent" | "system";
          actor_source: "ui" | "api" | "queue" | "webhook";
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          idempotency_key?: string;
          kind?: "publish" | "cancel";
          input_fingerprint?: string;
          status?: "pending" | "succeeded" | "failed";
          result_json?: Json | null;
          error_code?: string | null;
          error_message?: string | null;
          actor_kind?: "user" | "agent" | "system";
          actor_source?: "ui" | "api" | "queue" | "webhook";
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "buffer_publish_requests_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "users";
            referencedColumns: ["id"];
          },
        ];
      };
      buffer_publish_channel_attempts: {
        Row: {
          id: string;
          operation_id: string;
          channel_id: string;
          status: "pending" | "sending" | "succeeded" | "failed" | "unknown";
          buffer_post_id: string | null;
          error_message: string | null;
          hidden_at: string | null;
          cancelled_at: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          operation_id: string;
          channel_id: string;
          status?: "pending" | "sending" | "succeeded" | "failed" | "unknown";
          buffer_post_id?: string | null;
          error_message?: string | null;
          hidden_at?: string | null;
          cancelled_at?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          operation_id?: string;
          channel_id?: string;
          status?: "pending" | "sending" | "succeeded" | "failed" | "unknown";
          buffer_post_id?: string | null;
          error_message?: string | null;
          hidden_at?: string | null;
          cancelled_at?: string | null;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "buffer_publish_channel_attempts_operation_id_fkey";
            columns: ["operation_id"];
            isOneToOne: false;
            referencedRelation: "buffer_publish_operations";
            referencedColumns: ["id"];
          },
        ];
      };
      buffer_publish_operations: {
        Row: {
          id: string;
          user_id: string;
          request_id: string | null;
          caption: string;
          image_urls: string[];
          image_key: string;
          format: "post" | "story";
          mode: "now" | "schedule";
          scheduled_at: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          request_id?: string | null;
          caption: string;
          image_urls: string[];
          image_key: string;
          format?: "post" | "story";
          mode: "now" | "schedule";
          scheduled_at?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          request_id?: string | null;
          caption?: string;
          image_urls?: string[];
          image_key?: string;
          format?: "post" | "story";
          mode?: "now" | "schedule";
          scheduled_at?: string | null;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "buffer_publish_operations_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "users";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "buffer_publish_operations_request_id_fkey";
            columns: ["request_id"];
            isOneToOne: false;
            referencedRelation: "buffer_publish_requests";
            referencedColumns: ["id"];
          },
        ];
      };
      prepare_content_drafts: {
        Row: {
          id: string;
          user_id: string;
          status: "draft";
          selected_channel_ids: string[];
          edit_separately: boolean;
          channels: Json;
          product_id: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          status?: "draft";
          selected_channel_ids?: string[];
          edit_separately?: boolean;
          channels?: Json;
          product_id?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          status?: "draft";
          selected_channel_ids?: string[];
          edit_separately?: boolean;
          channels?: Json;
          product_id?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "prepare_content_drafts_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "users";
            referencedColumns: ["id"];
          },
        ];
      };
      agent_conversations: {
        Row: {
          id: string;
          user_id: string;
          title: string;
          active_job_id: string | null;
          draft_id: string | null;
          activity_text: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          title?: string;
          active_job_id?: string | null;
          draft_id?: string | null;
          activity_text?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          title?: string;
          active_job_id?: string | null;
          draft_id?: string | null;
          activity_text?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "agent_conversations_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "users";
            referencedColumns: ["id"];
          },
        ];
      };
      agent_messages: {
        Row: {
          id: string;
          conversation_id: string;
          user_id: string;
          role: "user" | "assistant";
          content: string;
          parts: Json;
          created_at: string;
        };
        Insert: {
          id?: string;
          conversation_id: string;
          user_id: string;
          role: "user" | "assistant";
          content: string;
          parts?: Json;
          created_at?: string;
        };
        Update: {
          id?: string;
          conversation_id?: string;
          user_id?: string;
          role?: "user" | "assistant";
          content?: string;
          parts?: Json;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "agent_messages_conversation_id_fkey";
            columns: ["conversation_id"];
            isOneToOne: false;
            referencedRelation: "agent_conversations";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "agent_messages_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "users";
            referencedColumns: ["id"];
          },
        ];
      };
      caption_operations: {
        Row: {
          id: string;
          user_id: string;
          idempotency_key: string;
          input_fingerprint: string;
          status: "pending" | "succeeded" | "failed";
          caption: string | null;
          error_code: string | null;
          error_message: string | null;
          actor_kind: "user" | "agent" | "system";
          actor_source: "ui" | "api" | "queue" | "webhook";
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          idempotency_key: string;
          input_fingerprint: string;
          status?: "pending" | "succeeded" | "failed";
          caption?: string | null;
          error_code?: string | null;
          error_message?: string | null;
          actor_kind: "user" | "agent" | "system";
          actor_source: "ui" | "api" | "queue" | "webhook";
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          idempotency_key?: string;
          input_fingerprint?: string;
          status?: "pending" | "succeeded" | "failed";
          caption?: string | null;
          error_code?: string | null;
          error_message?: string | null;
          actor_kind?: "user" | "agent" | "system";
          actor_source?: "ui" | "api" | "queue" | "webhook";
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "caption_operations_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "users";
            referencedColumns: ["id"];
          },
        ];
      };
      flat_lay_operations: {
        Row: {
          id: string;
          user_id: string;
          idempotency_key: string;
          input_fingerprint: string;
          kind: "create" | "retry";
          status: "pending" | "succeeded" | "failed";
          generation_id: string | null;
          batch_id: string | null;
          error_code: string | null;
          error_message: string | null;
          actor_kind: "user" | "agent" | "system";
          actor_source: "ui" | "api" | "queue" | "webhook";
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          idempotency_key: string;
          input_fingerprint: string;
          kind: "create" | "retry";
          status?: "pending" | "succeeded" | "failed";
          generation_id?: string | null;
          batch_id?: string | null;
          error_code?: string | null;
          error_message?: string | null;
          actor_kind: "user" | "agent" | "system";
          actor_source: "ui" | "api" | "queue" | "webhook";
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          idempotency_key?: string;
          input_fingerprint?: string;
          kind?: "create" | "retry";
          status?: "pending" | "succeeded" | "failed";
          generation_id?: string | null;
          batch_id?: string | null;
          error_code?: string | null;
          error_message?: string | null;
          actor_kind?: "user" | "agent" | "system";
          actor_source?: "ui" | "api" | "queue" | "webhook";
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "flat_lay_operations_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "users";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "flat_lay_operations_generation_id_fkey";
            columns: ["generation_id"];
            isOneToOne: false;
            referencedRelation: "flat_lay_generations";
            referencedColumns: ["id"];
          },
        ];
      };
      on_model_operations: {
        Row: {
          id: string;
          user_id: string;
          idempotency_key: string;
          input_fingerprint: string;
          kind: "create" | "retry";
          status: "pending" | "succeeded" | "failed";
          generation_id: string | null;
          error_code: string | null;
          error_message: string | null;
          actor_kind: "user" | "agent" | "system";
          actor_source: "ui" | "api" | "queue" | "webhook";
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          idempotency_key: string;
          input_fingerprint: string;
          kind: "create" | "retry";
          status?: "pending" | "succeeded" | "failed";
          generation_id?: string | null;
          error_code?: string | null;
          error_message?: string | null;
          actor_kind: "user" | "agent" | "system";
          actor_source: "ui" | "api" | "queue" | "webhook";
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          idempotency_key?: string;
          input_fingerprint?: string;
          kind?: "create" | "retry";
          status?: "pending" | "succeeded" | "failed";
          generation_id?: string | null;
          error_code?: string | null;
          error_message?: string | null;
          actor_kind?: "user" | "agent" | "system";
          actor_source?: "ui" | "api" | "queue" | "webhook";
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "on_model_operations_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "users";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "on_model_operations_generation_id_fkey";
            columns: ["generation_id"];
            isOneToOne: false;
            referencedRelation: "on_model_generations";
            referencedColumns: ["id"];
          },
        ];
      };
      image_reference_operations: {
        Row: {
          id: string;
          user_id: string;
          idempotency_key: string;
          input_fingerprint: string;
          kind: "create" | "retry";
          status: "pending" | "succeeded" | "failed";
          generation_id: string | null;
          error_code: string | null;
          error_message: string | null;
          actor_kind: "user" | "agent" | "system";
          actor_source: "ui" | "api" | "queue" | "webhook";
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          idempotency_key: string;
          input_fingerprint: string;
          kind: "create" | "retry";
          status?: "pending" | "succeeded" | "failed";
          generation_id?: string | null;
          error_code?: string | null;
          error_message?: string | null;
          actor_kind: "user" | "agent" | "system";
          actor_source: "ui" | "api" | "queue" | "webhook";
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          idempotency_key?: string;
          input_fingerprint?: string;
          kind?: "create" | "retry";
          status?: "pending" | "succeeded" | "failed";
          generation_id?: string | null;
          error_code?: string | null;
          error_message?: string | null;
          actor_kind?: "user" | "agent" | "system";
          actor_source?: "ui" | "api" | "queue" | "webhook";
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "image_reference_operations_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "users";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "image_reference_operations_generation_id_fkey";
            columns: ["generation_id"];
            isOneToOne: false;
            referencedRelation: "image_reference_generations";
            referencedColumns: ["id"];
          },
        ];
      };
      virtual_try_on_operations: {
        Row: {
          id: string;
          user_id: string;
          idempotency_key: string;
          input_fingerprint: string;
          kind: "create" | "retry";
          status: "pending" | "succeeded" | "failed";
          generation_id: string | null;
          error_code: string | null;
          error_message: string | null;
          actor_kind: "user" | "agent" | "system";
          actor_source: "ui" | "api" | "queue" | "webhook";
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          idempotency_key: string;
          input_fingerprint: string;
          kind: "create" | "retry";
          status?: "pending" | "succeeded" | "failed";
          generation_id?: string | null;
          error_code?: string | null;
          error_message?: string | null;
          actor_kind: "user" | "agent" | "system";
          actor_source: "ui" | "api" | "queue" | "webhook";
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          idempotency_key?: string;
          input_fingerprint?: string;
          kind?: "create" | "retry";
          status?: "pending" | "succeeded" | "failed";
          generation_id?: string | null;
          error_code?: string | null;
          error_message?: string | null;
          actor_kind?: "user" | "agent" | "system";
          actor_source?: "ui" | "api" | "queue" | "webhook";
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "virtual_try_on_operations_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "users";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "virtual_try_on_operations_generation_id_fkey";
            columns: ["generation_id"];
            isOneToOne: false;
            referencedRelation: "virtual_try_on_generations";
            referencedColumns: ["id"];
          },
        ];
      };
      catalog_item_operations: {
        Row: {
          id: string;
          user_id: string;
          idempotency_key: string;
          input_fingerprint: string;
          status: "pending" | "succeeded" | "failed";
          item_id: string | null;
          error_code: string | null;
          error_message: string | null;
          actor_kind: "user" | "agent" | "system";
          actor_source: "ui" | "api" | "queue" | "webhook";
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          idempotency_key: string;
          input_fingerprint: string;
          status?: "pending" | "succeeded" | "failed";
          item_id?: string | null;
          error_code?: string | null;
          error_message?: string | null;
          actor_kind: "user" | "agent" | "system";
          actor_source: "ui" | "api" | "queue" | "webhook";
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          idempotency_key?: string;
          input_fingerprint?: string;
          status?: "pending" | "succeeded" | "failed";
          item_id?: string | null;
          error_code?: string | null;
          error_message?: string | null;
          actor_kind?: "user" | "agent" | "system";
          actor_source?: "ui" | "api" | "queue" | "webhook";
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "catalog_item_operations_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "users";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "catalog_item_operations_item_id_fkey";
            columns: ["item_id"];
            isOneToOne: false;
            referencedRelation: "user_catalog_items";
            referencedColumns: ["id"];
          },
        ];
      };
      user_model_operations: {
        Row: {
          id: string;
          user_id: string;
          idempotency_key: string;
          input_fingerprint: string;
          status: "pending" | "succeeded" | "failed";
          model_id: string | null;
          error_code: string | null;
          error_message: string | null;
          actor_kind: "user" | "agent" | "system";
          actor_source: "ui" | "api" | "queue" | "webhook";
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          idempotency_key: string;
          input_fingerprint: string;
          status?: "pending" | "succeeded" | "failed";
          model_id?: string | null;
          error_code?: string | null;
          error_message?: string | null;
          actor_kind: "user" | "agent" | "system";
          actor_source: "ui" | "api" | "queue" | "webhook";
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          idempotency_key?: string;
          input_fingerprint?: string;
          status?: "pending" | "succeeded" | "failed";
          model_id?: string | null;
          error_code?: string | null;
          error_message?: string | null;
          actor_kind?: "user" | "agent" | "system";
          actor_source?: "ui" | "api" | "queue" | "webhook";
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "user_model_operations_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "users";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "user_model_operations_model_id_fkey";
            columns: ["model_id"];
            isOneToOne: false;
            referencedRelation: "user_models";
            referencedColumns: ["id"];
          },
        ];
      };
      projects: {
        Row: {
          id: string;
          user_id: string;
          tool: Database["public"]["Enums"]["project_tool"];
          name: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          tool: Database["public"]["Enums"]["project_tool"];
          name: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          tool?: Database["public"]["Enums"]["project_tool"];
          name?: string;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "projects_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "users";
            referencedColumns: ["id"];
          },
        ];
      };
      image_reference_generations: {
        Row: {
          id: string;
          user_id: string;
          project_id: string | null;
          reference_image_url: string | null;
          model_ref: string | null;
          model_source: Database["public"]["Enums"]["model_source"] | null;
          model_image_url: string | null;
          top_front_url: string | null;
          top_back_url: string | null;
          bottom_front_url: string | null;
          bottom_back_url: string | null;
          status: Database["public"]["Enums"]["generation_status"];
          stage: Database["public"]["Enums"]["image_reference_generation_stage"];
          output_url: string | null;
          error: string | null;
          error_code: Database["public"]["Enums"]["image_reference_generation_error_code"] | null;
          generation_note: string | null;
          created_at: string;
          updated_at: string;
          completed_at: string | null;
        };
        Insert: {
          id?: string;
          user_id: string;
          project_id?: string | null;
          reference_image_url?: string | null;
          model_ref?: string | null;
          model_source?: Database["public"]["Enums"]["model_source"] | null;
          model_image_url?: string | null;
          top_front_url?: string | null;
          top_back_url?: string | null;
          bottom_front_url?: string | null;
          bottom_back_url?: string | null;
          status?: Database["public"]["Enums"]["generation_status"];
          stage?: Database["public"]["Enums"]["image_reference_generation_stage"];
          output_url?: string | null;
          error?: string | null;
          error_code?: Database["public"]["Enums"]["image_reference_generation_error_code"] | null;
          generation_note?: string | null;
          created_at?: string;
          updated_at?: string;
          completed_at?: string | null;
        };
        Update: {
          id?: string;
          user_id?: string;
          project_id?: string | null;
          reference_image_url?: string | null;
          model_ref?: string | null;
          model_source?: Database["public"]["Enums"]["model_source"] | null;
          model_image_url?: string | null;
          top_front_url?: string | null;
          top_back_url?: string | null;
          bottom_front_url?: string | null;
          bottom_back_url?: string | null;
          status?: Database["public"]["Enums"]["generation_status"];
          stage?: Database["public"]["Enums"]["image_reference_generation_stage"];
          output_url?: string | null;
          error?: string | null;
          error_code?: Database["public"]["Enums"]["image_reference_generation_error_code"] | null;
          generation_note?: string | null;
          created_at?: string;
          updated_at?: string;
          completed_at?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "image_reference_generations_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "users";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "image_reference_generations_project_id_fkey";
            columns: ["project_id"];
            isOneToOne: false;
            referencedRelation: "projects";
            referencedColumns: ["id"];
          },
        ];
      };
      virtual_try_on_generations: {
        Row: {
          id: string;
          user_id: string;
          project_id: string | null;
          status: Database["public"]["Enums"]["generation_status"];
          stage: Database["public"]["Enums"]["virtual_try_on_generation_stage"];
          model_source: Database["public"]["Enums"]["model_source"] | null;
          model_ref: string | null;
          model_image_url: string | null;
          product_source: "preset" | "upload" | null;
          product_ref: string | null;
          product_image_url: string | null;
          clothing_image_url: string | null;
          output_url: string | null;
          error: string | null;
          error_code: Database["public"]["Enums"]["virtual_try_on_generation_error_code"] | null;
          generation_note: string | null;
          created_at: string;
          updated_at: string;
          completed_at: string | null;
        };
        Insert: {
          id?: string;
          user_id: string;
          project_id?: string | null;
          status?: Database["public"]["Enums"]["generation_status"];
          stage?: Database["public"]["Enums"]["virtual_try_on_generation_stage"];
          model_source?: Database["public"]["Enums"]["model_source"] | null;
          model_ref?: string | null;
          model_image_url?: string | null;
          product_source?: "preset" | "upload" | null;
          product_ref?: string | null;
          product_image_url?: string | null;
          clothing_image_url?: string | null;
          output_url?: string | null;
          error?: string | null;
          error_code?: Database["public"]["Enums"]["virtual_try_on_generation_error_code"] | null;
          generation_note?: string | null;
          created_at?: string;
          updated_at?: string;
          completed_at?: string | null;
        };
        Update: {
          id?: string;
          user_id?: string;
          project_id?: string | null;
          status?: Database["public"]["Enums"]["generation_status"];
          stage?: Database["public"]["Enums"]["virtual_try_on_generation_stage"];
          model_source?: Database["public"]["Enums"]["model_source"] | null;
          model_ref?: string | null;
          model_image_url?: string | null;
          product_source?: "preset" | "upload" | null;
          product_ref?: string | null;
          product_image_url?: string | null;
          clothing_image_url?: string | null;
          output_url?: string | null;
          error?: string | null;
          error_code?: Database["public"]["Enums"]["virtual_try_on_generation_error_code"] | null;
          generation_note?: string | null;
          created_at?: string;
          updated_at?: string;
          completed_at?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "virtual_try_on_generations_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "users";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "virtual_try_on_generations_project_id_fkey";
            columns: ["project_id"];
            isOneToOne: false;
            referencedRelation: "projects";
            referencedColumns: ["id"];
          },
        ];
      };
      on_model_generations: {
        Row: {
          id: string;
          user_id: string;
          project_id: string | null;
          model_ref: string | null;
          model_source: Database["public"]["Enums"]["model_source"] | null;
          model_image_url: string | null;
          top_front_url: string | null;
          top_back_url: string | null;
          bottom_front_url: string | null;
          bottom_back_url: string | null;
          status: Database["public"]["Enums"]["generation_status"];
          stage: Database["public"]["Enums"]["on_model_generation_stage"];
          output_url: string | null;
          output_back_url: string | null;
          output_choice: Database["public"]["Enums"]["on_model_output_choice"];
          error: string | null;
          error_code: Database["public"]["Enums"]["on_model_generation_error_code"] | null;
          generation_note: string | null;
          background_preset: string | null;
          background_scene_id: string | null;
          created_at: string;
          updated_at: string;
          completed_at: string | null;
        };
        Insert: {
          id?: string;
          user_id: string;
          project_id?: string | null;
          model_ref?: string | null;
          model_source?: Database["public"]["Enums"]["model_source"] | null;
          model_image_url?: string | null;
          top_front_url?: string | null;
          top_back_url?: string | null;
          bottom_front_url?: string | null;
          bottom_back_url?: string | null;
          status?: Database["public"]["Enums"]["generation_status"];
          stage?: Database["public"]["Enums"]["on_model_generation_stage"];
          output_url?: string | null;
          output_back_url?: string | null;
          output_choice?: Database["public"]["Enums"]["on_model_output_choice"];
          error?: string | null;
          error_code?: Database["public"]["Enums"]["on_model_generation_error_code"] | null;
          generation_note?: string | null;
          background_preset?: string | null;
          background_scene_id?: string | null;
          created_at?: string;
          updated_at?: string;
          completed_at?: string | null;
        };
        Update: {
          id?: string;
          user_id?: string;
          project_id?: string | null;
          model_ref?: string | null;
          model_source?: Database["public"]["Enums"]["model_source"] | null;
          model_image_url?: string | null;
          top_front_url?: string | null;
          top_back_url?: string | null;
          bottom_front_url?: string | null;
          bottom_back_url?: string | null;
          status?: Database["public"]["Enums"]["generation_status"];
          stage?: Database["public"]["Enums"]["on_model_generation_stage"];
          output_url?: string | null;
          output_back_url?: string | null;
          output_choice?: Database["public"]["Enums"]["on_model_output_choice"];
          error?: string | null;
          error_code?: Database["public"]["Enums"]["on_model_generation_error_code"] | null;
          generation_note?: string | null;
          background_preset?: string | null;
          background_scene_id?: string | null;
          created_at?: string;
          updated_at?: string;
          completed_at?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "on_model_generations_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "users";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "on_model_generations_project_id_fkey";
            columns: ["project_id"];
            isOneToOne: false;
            referencedRelation: "projects";
            referencedColumns: ["id"];
          },
        ];
      };
      flat_lay_generations: {
        Row: {
          id: string;
          user_id: string;
          project_id: string | null;
          top_front_url: string | null;
          top_back_url: string | null;
          bottom_front_url: string | null;
          bottom_back_url: string | null;
          status: Database["public"]["Enums"]["generation_status"];
          stage: Database["public"]["Enums"]["flat_lay_generation_stage"];
          output_url: string | null;
          error: string | null;
          error_code: Database["public"]["Enums"]["flat_lay_generation_error_code"] | null;
          product_category: string | null;
          product_type: string | null;
          recommended_presentation: string | null;
          detection_confidence: number | null;
          detection_json: Record<string, unknown> | null;
          output_mode: Database["public"]["Enums"]["flat_lay_output_mode"];
          product_image_urls: string[] | null;
          batch_id: string | null;
          generation_note: string | null;
          background_preset: string | null;
          created_at: string;
          updated_at: string;
          completed_at: string | null;
        };
        Insert: {
          id?: string;
          user_id: string;
          project_id?: string | null;
          top_front_url?: string | null;
          top_back_url?: string | null;
          bottom_front_url?: string | null;
          bottom_back_url?: string | null;
          status?: Database["public"]["Enums"]["generation_status"];
          stage?: Database["public"]["Enums"]["flat_lay_generation_stage"];
          output_url?: string | null;
          error?: string | null;
          error_code?: Database["public"]["Enums"]["flat_lay_generation_error_code"] | null;
          product_category?: string | null;
          product_type?: string | null;
          recommended_presentation?: string | null;
          detection_confidence?: number | null;
          detection_json?: Record<string, unknown> | null;
          output_mode?: Database["public"]["Enums"]["flat_lay_output_mode"];
          product_image_urls?: string[] | null;
          batch_id?: string | null;
          generation_note?: string | null;
          background_preset?: string | null;
          created_at?: string;
          updated_at?: string;
          completed_at?: string | null;
        };
        Update: {
          id?: string;
          user_id?: string;
          project_id?: string | null;
          top_front_url?: string | null;
          top_back_url?: string | null;
          bottom_front_url?: string | null;
          bottom_back_url?: string | null;
          status?: Database["public"]["Enums"]["generation_status"];
          stage?: Database["public"]["Enums"]["flat_lay_generation_stage"];
          output_url?: string | null;
          error?: string | null;
          error_code?: Database["public"]["Enums"]["flat_lay_generation_error_code"] | null;
          product_category?: string | null;
          product_type?: string | null;
          recommended_presentation?: string | null;
          detection_confidence?: number | null;
          detection_json?: Record<string, unknown> | null;
          output_mode?: Database["public"]["Enums"]["flat_lay_output_mode"];
          product_image_urls?: string[] | null;
          batch_id?: string | null;
          generation_note?: string | null;
          background_preset?: string | null;
          created_at?: string;
          updated_at?: string;
          completed_at?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "flat_lay_generations_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "users";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "flat_lay_generations_project_id_fkey";
            columns: ["project_id"];
            isOneToOne: false;
            referencedRelation: "projects";
            referencedColumns: ["id"];
          },
        ];
      };
      apply_cvs: {
        Row: {
          id: string;
          user_id: string;
          job_title: string;
          company: string;
          file_name: string;
          pdf_base64: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          job_title: string;
          company: string;
          file_name: string;
          pdf_base64: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          job_title?: string;
          company?: string;
          file_name?: string;
          pdf_base64?: string;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "apply_cvs_user_id_fkey";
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
          content: Json;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          content: Json;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          content?: Json;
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
      users: {
        Row: {
          id: string;
          clerk_id: string;
          email: string;
          full_name: string | null;
          avatar_url: string | null;
          plan: "free" | "pro";
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          clerk_id: string;
          email: string;
          full_name?: string | null;
          avatar_url?: string | null;
          plan?: "free" | "pro";
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          clerk_id?: string;
          email?: string;
          full_name?: string | null;
          avatar_url?: string | null;
          plan?: "free" | "pro";
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: {
      claim_on_model_generation: {
        Args: {
          p_generation_id: string;
          p_stale_before: string;
          p_max_calls: number;
          p_max_per_user: number;
        };
        Returns: Database["public"]["Tables"]["on_model_generations"]["Row"][];
      };
      adjust_user_credits: {
        Args: {
          p_user_id: string;
          p_delta: number;
          p_reason: string;
          p_note: string;
          p_actor_id: string;
          p_period_key?: string | null;
        };
        Returns: {
          balance: number;
          ledger_id: string;
        }[];
      };
      debit_user_credits: {
        Args: {
          p_user_id: string;
          p_amount: number;
          p_tool: string;
          p_generation_id: string;
          p_image_slot: string;
          p_note?: string | null;
        };
        Returns: {
          balance: number;
          ledger_id: string;
          already_charged: boolean;
        }[];
      };
      ensure_credit_wallet: {
        Args: {
          p_user_id: string;
          p_period_key?: string;
          p_starter_amount?: number;
        };
        Returns: {
          balance: number;
          period_key: string;
          created: boolean;
        }[];
      };
      ensure_credit_period: {
        Args: {
          p_user_id: string;
          p_period_key: string;
          p_monthly_amount?: number;
        };
        Returns: {
          balance: number;
          period_key: string;
          reset_applied: boolean;
        }[];
      };
      reserve_user_credits: {
        Args: {
          p_user_id: string;
          p_amount: number;
          p_tool: string;
          p_generation_id: string;
          p_billing_plan: string;
          p_period_key: string;
          p_note?: string | null;
        };
        Returns: {
          reservation_id: string;
          available_balance: number;
          amount_reserved: number;
          already_reserved: boolean;
          billing_plan: string;
        }[];
      };
      settle_reservation_slot: {
        Args: {
          p_user_id: string;
          p_generation_id: string;
          p_tool: string;
          p_image_slot: string;
          p_slot_amount: number;
          p_note?: string | null;
        };
        Returns: {
          reservation_id: string;
          available_balance: number;
          amount_settled: number;
          amount_reserved: number;
          ledger_id: string;
          already_settled: boolean;
          status: string;
        }[];
      };
      release_reservation: {
        Args: {
          p_user_id: string;
          p_generation_id: string;
          p_tool: string;
          p_note?: string | null;
        };
        Returns: {
          reservation_id: string;
          available_balance: number;
          amount_released: number;
          already_released: boolean;
          status: string;
        }[];
      };
    };
    Enums: {
      generation_status: "pending" | "processing" | "completed" | "failed";
      model_source: "preset" | "upload";
      project_tool:
        | "image_reference"
        | "on_model"
        | "flat_lay"
        | "virtual_try_on";
      on_model_generation_stage: "preparing" | "generating" | "saving";
      on_model_output_choice: "front" | "front_and_back";
      on_model_generation_error_code:
        | "validation"
        | "upload"
        | "prompt"
        | "provider"
        | "save"
        | "network";
      image_reference_generation_stage: "preparing" | "generating" | "saving";
      image_reference_generation_error_code:
        | "validation"
        | "upload"
        | "prompt"
        | "provider"
        | "save"
        | "network";
      virtual_try_on_generation_stage: "preparing" | "generating" | "saving";
      virtual_try_on_generation_error_code:
        | "validation"
        | "upload"
        | "prompt"
        | "provider"
        | "save"
        | "network";
      flat_lay_generation_stage:
        | "preparing"
        | "detecting"
        | "generating"
        | "saving";
      flat_lay_generation_error_code:
        | "validation"
        | "upload"
        | "prompt"
        | "provider"
        | "detection"
        | "save"
        | "network";
      flat_lay_output_mode: "single" | "separate" | "combined";
    };
    CompositeTypes: Record<string, never>;
  };
};
