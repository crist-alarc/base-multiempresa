/**
 * Tipos de la base. SE GENERAN: después de cada migración, con Supabase local corriendo:
 *   pnpm --filter @app/db types
 * Esta versión inicial se escribió a mano con la forma que produce `supabase gen types`.
 */
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

type Timestamps = { created_at: string };

export type Database = {
  public: {
    Tables: {
      locales: {
        Row: { code: string; enabled: boolean };
        Insert: { code: string; enabled?: boolean };
        Update: { code?: string; enabled?: boolean };
        Relationships: [];
      };
      currencies: {
        Row: { code: string; minor_units: number; enabled: boolean };
        Insert: { code: string; minor_units: number; enabled?: boolean };
        Update: { code?: string; minor_units?: number; enabled?: boolean };
        Relationships: [];
      };
      countries: {
        Row: { code: string; default_currency: string; default_locale: string; default_timezone: string; enabled: boolean };
        Insert: { code: string; default_currency: string; default_locale: string; default_timezone: string; enabled?: boolean };
        Update: { code?: string; default_currency?: string; default_locale?: string; default_timezone?: string; enabled?: boolean };
        Relationships: [];
      };
      profiles: {
        Row: { id: string; email: string | null; full_name: string | null; locale: string | null; updated_at: string } & Timestamps;
        Insert: { id: string; email?: string | null; full_name?: string | null; locale?: string | null };
        Update: { full_name?: string | null; locale?: string | null };
        Relationships: [];
      };
      organizations: {
        Row: { id: string; name: string; created_by: string } & Timestamps;
        Insert: { id?: string; name: string; created_by: string };
        Update: { name?: string };
        Relationships: [];
      };
      companies: {
        Row: {
          id: string;
          organization_id: string;
          name: string;
          slug: string;
          country_code: string;
          currency: string;
          default_locale: string;
          timezone: string;
          updated_at: string;
        } & Timestamps;
        Insert: {
          id?: string;
          organization_id: string;
          name: string;
          slug: string;
          country_code: string;
          currency: string;
          default_locale: string;
          timezone: string;
        };
        Update: { name?: string; default_locale?: string; timezone?: string };
        Relationships: [];
      };
      memberships: {
        Row: { id: string; company_id: string; user_id: string; role: Database['public']['Enums']['company_role'] } & Timestamps;
        Insert: { id?: string; company_id: string; user_id: string; role: Database['public']['Enums']['company_role'] };
        Update: { role?: Database['public']['Enums']['company_role'] };
        Relationships: [
          {
            foreignKeyName: 'memberships_company_id_fkey';
            columns: ['company_id'];
            isOneToOne: false;
            referencedRelation: 'companies';
            referencedColumns: ['id'];
          },
        ];
      };
      branches: {
        Row: { id: string; company_id: string; name: string; timezone: string | null; updated_at: string } & Timestamps;
        Insert: { id?: string; company_id: string; name: string; timezone?: string | null };
        Update: { name?: string; timezone?: string | null };
        Relationships: [];
      };
      platform_admins: {
        Row: { user_id: string; role: Database['public']['Enums']['platform_role'] } & Timestamps;
        Insert: { user_id: string; role: Database['public']['Enums']['platform_role'] };
        Update: { role?: Database['public']['Enums']['platform_role'] };
        Relationships: [];
      };
      audit_log: {
        Row: {
          id: number;
          company_id: string | null;
          table_name: string;
          record_id: string | null;
          action: string;
          old_values: Json | null;
          new_values: Json | null;
          actor_id: string | null;
        } & Timestamps;
        Insert: never;
        Update: never;
        Relationships: [];
      };
    };
    Views: { [_ in never]: never };
    Functions: {
      app_create_company: {
        Args: { p_name: string; p_country_code: string; p_currency?: string; p_locale?: string; p_timezone?: string };
        Returns: string;
      };
    };
    Enums: {
      company_role: 'owner' | 'admin' | 'member' | 'viewer';
      platform_role: 'owner' | 'admin' | 'support';
    };
    CompositeTypes: { [_ in never]: never };
  };
};
