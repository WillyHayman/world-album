export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  public: {
    Tables: {
      album_cards: {
        Row: {
          album_id: string;
          card_id: string;
          number: number;
          required: boolean;
        };
        ComputedFields: never;
        Insert: {
          album_id: string;
          card_id: string;
          number: number;
          required?: boolean;
        };
        Update: {
          album_id?: string;
          card_id?: string;
          number?: number;
          required?: boolean;
        };
        Relationships: [
          {
            foreignKeyName: "album_cards_album_id_fkey";
            columns: ["album_id"];
            isOneToOne: false;
            referencedRelation: "albums";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "album_cards_card_id_fkey";
            columns: ["card_id"];
            isOneToOne: false;
            referencedRelation: "cards";
            referencedColumns: ["id"];
          },
        ];
      };
      album_translations: {
        Row: {
          album_id: string;
          description: string;
          locale: string;
          title: string;
        };
        ComputedFields: never;
        Insert: {
          album_id: string;
          description: string;
          locale: string;
          title: string;
        };
        Update: {
          album_id?: string;
          description?: string;
          locale?: string;
          title?: string;
        };
        Relationships: [
          {
            foreignKeyName: "album_translations_album_id_fkey";
            columns: ["album_id"];
            isOneToOne: false;
            referencedRelation: "albums";
            referencedColumns: ["id"];
          },
        ];
      };
      albums: {
        Row: {
          accent: string;
          category_id: string;
          created_at: string;
          id: string;
          position: number;
          slug: string;
          status: Database["public"]["Enums"]["content_status"];
        };
        ComputedFields: never;
        Insert: {
          accent: string;
          category_id: string;
          created_at?: string;
          id?: string;
          position?: number;
          slug: string;
          status?: Database["public"]["Enums"]["content_status"];
        };
        Update: {
          accent?: string;
          category_id?: string;
          created_at?: string;
          id?: string;
          position?: number;
          slug?: string;
          status?: Database["public"]["Enums"]["content_status"];
        };
        Relationships: [
          {
            foreignKeyName: "albums_category_id_fkey";
            columns: ["category_id"];
            isOneToOne: false;
            referencedRelation: "categories";
            referencedColumns: ["id"];
          },
        ];
      };
      cards: {
        Row: {
          created_at: string;
          edition: string;
          entity_id: string;
          id: string;
          image_id: string;
          is_preview: boolean;
          rarity: Database["public"]["Enums"]["rarity"] | null;
          status: Database["public"]["Enums"]["content_status"];
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          edition?: string;
          entity_id: string;
          id?: string;
          image_id: string;
          is_preview?: boolean;
          rarity?: Database["public"]["Enums"]["rarity"] | null;
          status?: Database["public"]["Enums"]["content_status"];
        };
        Update: {
          created_at?: string;
          edition?: string;
          entity_id?: string;
          id?: string;
          image_id?: string;
          is_preview?: boolean;
          rarity?: Database["public"]["Enums"]["rarity"] | null;
          status?: Database["public"]["Enums"]["content_status"];
        };
        Relationships: [
          {
            foreignKeyName: "cards_entity_id_fkey";
            columns: ["entity_id"];
            isOneToOne: false;
            referencedRelation: "entities";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "cards_image_id_fkey";
            columns: ["image_id"];
            isOneToOne: false;
            referencedRelation: "images";
            referencedColumns: ["id"];
          },
        ];
      };
      categories: {
        Row: {
          created_at: string;
          id: string;
          parent_id: string | null;
          position: number;
          slug: string;
          status: Database["public"]["Enums"]["content_status"];
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: string;
          parent_id?: string | null;
          position?: number;
          slug: string;
          status?: Database["public"]["Enums"]["content_status"];
        };
        Update: {
          created_at?: string;
          id?: string;
          parent_id?: string | null;
          position?: number;
          slug?: string;
          status?: Database["public"]["Enums"]["content_status"];
        };
        Relationships: [
          {
            foreignKeyName: "categories_parent_id_fkey";
            columns: ["parent_id"];
            isOneToOne: false;
            referencedRelation: "categories";
            referencedColumns: ["id"];
          },
        ];
      };
      category_translations: {
        Row: {
          category_id: string;
          description: string;
          locale: string;
          name: string;
        };
        ComputedFields: never;
        Insert: {
          category_id: string;
          description: string;
          locale: string;
          name: string;
        };
        Update: {
          category_id?: string;
          description?: string;
          locale?: string;
          name?: string;
        };
        Relationships: [
          {
            foreignKeyName: "category_translations_category_id_fkey";
            columns: ["category_id"];
            isOneToOne: false;
            referencedRelation: "categories";
            referencedColumns: ["id"];
          },
        ];
      };
      entities: {
        Row: {
          created_at: string;
          id: string;
          kind: Database["public"]["Enums"]["entity_kind"];
          slug: string;
          status: Database["public"]["Enums"]["content_status"];
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: string;
          kind: Database["public"]["Enums"]["entity_kind"];
          slug: string;
          status?: Database["public"]["Enums"]["content_status"];
        };
        Update: {
          created_at?: string;
          id?: string;
          kind?: Database["public"]["Enums"]["entity_kind"];
          slug?: string;
          status?: Database["public"]["Enums"]["content_status"];
        };
        Relationships: [];
      };
      entity_link_translations: {
        Row: {
          link_id: string;
          locale: string;
          note: string;
        };
        ComputedFields: never;
        Insert: {
          link_id: string;
          locale: string;
          note: string;
        };
        Update: {
          link_id?: string;
          locale?: string;
          note?: string;
        };
        Relationships: [
          {
            foreignKeyName: "entity_link_translations_link_id_fkey";
            columns: ["link_id"];
            isOneToOne: false;
            referencedRelation: "entity_links";
            referencedColumns: ["id"];
          },
        ];
      };
      entity_links: {
        Row: {
          from_id: string;
          id: string;
          position: number;
          to_id: string;
        };
        ComputedFields: never;
        Insert: {
          from_id: string;
          id?: string;
          position?: number;
          to_id: string;
        };
        Update: {
          from_id?: string;
          id?: string;
          position?: number;
          to_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "entity_links_from_id_fkey";
            columns: ["from_id"];
            isOneToOne: false;
            referencedRelation: "entities";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "entity_links_to_id_fkey";
            columns: ["to_id"];
            isOneToOne: false;
            referencedRelation: "entities";
            referencedColumns: ["id"];
          },
        ];
      };
      entity_translations: {
        Row: {
          entity_id: string;
          intro: string;
          locale: string;
          name: string;
        };
        ComputedFields: never;
        Insert: {
          entity_id: string;
          intro: string;
          locale: string;
          name: string;
        };
        Update: {
          entity_id?: string;
          intro?: string;
          locale?: string;
          name?: string;
        };
        Relationships: [
          {
            foreignKeyName: "entity_translations_entity_id_fkey";
            columns: ["entity_id"];
            isOneToOne: false;
            referencedRelation: "entities";
            referencedColumns: ["id"];
          },
        ];
      };
      fact_sources: {
        Row: {
          fact_id: string;
          position: number;
          source_id: string;
        };
        ComputedFields: never;
        Insert: {
          fact_id: string;
          position?: number;
          source_id: string;
        };
        Update: {
          fact_id?: string;
          position?: number;
          source_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "fact_sources_fact_id_fkey";
            columns: ["fact_id"];
            isOneToOne: false;
            referencedRelation: "facts";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "fact_sources_source_id_fkey";
            columns: ["source_id"];
            isOneToOne: false;
            referencedRelation: "sources";
            referencedColumns: ["id"];
          },
        ];
      };
      fact_translations: {
        Row: {
          fact_id: string;
          locale: string;
          text: string;
        };
        ComputedFields: never;
        Insert: {
          fact_id: string;
          locale: string;
          text: string;
        };
        Update: {
          fact_id?: string;
          locale?: string;
          text?: string;
        };
        Relationships: [
          {
            foreignKeyName: "fact_translations_fact_id_fkey";
            columns: ["fact_id"];
            isOneToOne: false;
            referencedRelation: "facts";
            referencedColumns: ["id"];
          },
        ];
      };
      facts: {
        Row: {
          as_of: string | null;
          checked_at: string | null;
          entity_id: string;
          id: string;
          position: number;
          status: Database["public"]["Enums"]["content_status"];
        };
        ComputedFields: never;
        Insert: {
          as_of?: string | null;
          checked_at?: string | null;
          entity_id: string;
          id?: string;
          position: number;
          status?: Database["public"]["Enums"]["content_status"];
        };
        Update: {
          as_of?: string | null;
          checked_at?: string | null;
          entity_id?: string;
          id?: string;
          position?: number;
          status?: Database["public"]["Enums"]["content_status"];
        };
        Relationships: [
          {
            foreignKeyName: "facts_entity_id_fkey";
            columns: ["entity_id"];
            isOneToOne: false;
            referencedRelation: "entities";
            referencedColumns: ["id"];
          },
        ];
      };
      images: {
        Row: {
          created_at: string;
          credit: string;
          id: string;
          licence: string;
          path: string;
          source_url: string | null;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          credit: string;
          id?: string;
          licence: string;
          path: string;
          source_url?: string | null;
        };
        Update: {
          created_at?: string;
          credit?: string;
          id?: string;
          licence?: string;
          path?: string;
          source_url?: string | null;
        };
        Relationships: [];
      };
      sources: {
        Row: {
          found_at: string;
          id: string;
          is_primary: boolean;
          opened_at: string | null;
          publisher: string;
          url: string;
        };
        ComputedFields: never;
        Insert: {
          found_at: string;
          id?: string;
          is_primary: boolean;
          opened_at?: string | null;
          publisher: string;
          url: string;
        };
        Update: {
          found_at?: string;
          id?: string;
          is_primary?: boolean;
          opened_at?: string | null;
          publisher?: string;
          url?: string;
        };
        Relationships: [];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      search_catalogue: {
        Args: { in_locale?: string; term: string };
        Returns: {
          description: string;
          image: string;
          kind: Database["public"]["Enums"]["entity_kind"];
          name: string;
          slug: string;
          type: string;
        }[];
      };
    };
    Enums: {
      content_status: "draft" | "in_review" | "approved" | "published" | "archived";
      entity_kind: "company" | "country" | "landmark" | "language" | "writing_system";
      rarity: "common" | "uncommon" | "rare" | "epic" | "legendary";
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">;

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    keyof (DefaultSchema["Tables"] & DefaultSchema["Views"]) | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    keyof DefaultSchema["Enums"] | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    keyof DefaultSchema["CompositeTypes"] | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  public: {
    Enums: {
      content_status: ["draft", "in_review", "approved", "published", "archived"],
      entity_kind: ["company", "country", "landmark", "language", "writing_system"],
      rarity: ["common", "uncommon", "rare", "epic", "legendary"],
    },
  },
} as const;
