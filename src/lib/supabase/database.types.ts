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
      connected_accounts: {
        Row: {
          id: string;
          user_id: string;
          provider: "threads";
          provider_user_id: string;
          username: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          provider: "threads";
          provider_user_id: string;
          username?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          provider?: "threads";
          provider_user_id?: string;
          username?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      oauth_tokens: {
        Row: {
          id: string;
          account_id: string;
          access_token: string;
          refresh_token: string | null;
          token_type: string | null;
          scopes: string[];
          expires_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          account_id: string;
          access_token: string;
          refresh_token?: string | null;
          token_type?: string | null;
          scopes?: string[];
          expires_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          account_id?: string;
          access_token?: string;
          refresh_token?: string | null;
          token_type?: string | null;
          scopes?: string[];
          expires_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      delete_jobs: {
        Row: {
          id: string;
          user_id: string;
          account_id: string;
          mode: "last_n";
          n: number;
          status: "active" | "paused";
          cursor_state: Json;
          last_run_at: string | null;
          next_run_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          account_id: string;
          mode?: "last_n";
          n: number;
          status?: "active" | "paused";
          cursor_state?: Json;
          last_run_at?: string | null;
          next_run_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          account_id?: string;
          mode?: "last_n";
          n?: number;
          status?: "active" | "paused";
          cursor_state?: Json;
          last_run_at?: string | null;
          next_run_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      delete_job_runs: {
        Row: {
          id: string;
          job_id: string;
          started_at: string;
          finished_at: string | null;
          requested_count: number;
          deleted_count: number;
          skipped_count: number;
          error_count: number;
          error_summary: string | null;
        };
        Insert: {
          id?: string;
          job_id: string;
          started_at?: string;
          finished_at?: string | null;
          requested_count?: number;
          deleted_count?: number;
          skipped_count?: number;
          error_count?: number;
          error_summary?: string | null;
        };
        Update: {
          id?: string;
          job_id?: string;
          started_at?: string;
          finished_at?: string | null;
          requested_count?: number;
          deleted_count?: number;
          skipped_count?: number;
          error_count?: number;
          error_summary?: string | null;
        };
        Relationships: [];
      };
      manual_delete_runs: {
        Row: {
          id: string;
          user_id: string;
          account_id: string;
          requested_count: number;
          attempted_count: number;
          deleted_count: number;
          failure_count: number;
          skipped_due_to_quota: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          account_id: string;
          requested_count?: number;
          attempted_count?: number;
          deleted_count?: number;
          failure_count?: number;
          skipped_due_to_quota?: number;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          account_id?: string;
          requested_count?: number;
          attempted_count?: number;
          deleted_count?: number;
          failure_count?: number;
          skipped_due_to_quota?: number;
          created_at?: string;
        };
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};
