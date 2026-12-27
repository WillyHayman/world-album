export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  public: {
    Tables: {
      achievements: {
        Row: {
          code: string;
          goal: number;
          metric: string;
          position: number;
        };
        ComputedFields: never;
        Insert: {
          code: string;
          goal: number;
          metric: string;
          position: number;
        };
        Update: {
          code?: string;
          goal?: number;
          metric?: string;
          position?: number;
        };
        Relationships: [];
      };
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
      album_completions: {
        Row: {
          album_id: string;
          completed_at: string;
          operation_id: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          album_id: string;
          completed_at?: string;
          operation_id: string;
          user_id: string;
        };
        Update: {
          album_id?: string;
          completed_at?: string;
          operation_id?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "album_completions_album_id_fkey";
            columns: ["album_id"];
            isOneToOne: false;
            referencedRelation: "albums";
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
          size: number;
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
          size?: number;
          slug: string;
          status?: Database["public"]["Enums"]["content_status"];
        };
        Update: {
          accent?: string;
          category_id?: string;
          created_at?: string;
          id?: string;
          position?: number;
          size?: number;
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
      audit_log: {
        Row: {
          action: string;
          actor_id: string | null;
          actor_name: string | null;
          after: Json | null;
          at: string;
          before: Json | null;
          id: number;
          kind: string;
          target: string;
        };
        ComputedFields: never;
        Insert: {
          action: string;
          actor_id?: string | null;
          actor_name?: string | null;
          after?: Json | null;
          at?: string;
          before?: Json | null;
          id?: never;
          kind: string;
          target: string;
        };
        Update: {
          action?: string;
          actor_id?: string | null;
          actor_name?: string | null;
          after?: Json | null;
          at?: string;
          before?: Json | null;
          id?: never;
          kind?: string;
          target?: string;
        };
        Relationships: [];
      };
      card_drafts: {
        Row: {
          ai_assisted: boolean;
          contributors: string[];
          doc: NonNullable<Json>;
          live_doc: Json | null;
          published_at: string | null;
          rarity: Database["public"]["Enums"]["rarity"] | null;
          review_note: string | null;
          reviewed_at: string | null;
          reviewed_by: string | null;
          slug: string;
          status: Database["public"]["Enums"]["content_status"];
          updated_at: string;
          updated_by: string | null;
          version: number;
        };
        ComputedFields: never;
        Insert: {
          ai_assisted?: boolean;
          contributors?: string[];
          doc: NonNullable<Json>;
          live_doc?: Json | null;
          published_at?: string | null;
          rarity?: Database["public"]["Enums"]["rarity"] | null;
          review_note?: string | null;
          reviewed_at?: string | null;
          reviewed_by?: string | null;
          slug: string;
          status?: Database["public"]["Enums"]["content_status"];
          updated_at?: string;
          updated_by?: string | null;
          version?: number;
        };
        Update: {
          ai_assisted?: boolean;
          contributors?: string[];
          doc?: NonNullable<Json>;
          live_doc?: Json | null;
          published_at?: string | null;
          rarity?: Database["public"]["Enums"]["rarity"] | null;
          review_note?: string | null;
          reviewed_at?: string | null;
          reviewed_by?: string | null;
          slug?: string;
          status?: Database["public"]["Enums"]["content_status"];
          updated_at?: string;
          updated_by?: string | null;
          version?: number;
        };
        Relationships: [];
      };
      card_ledger: {
        Row: {
          at: string;
          card_id: string;
          delta: number;
          id: number;
          operation_id: string;
          reason: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          at?: string;
          card_id: string;
          delta: number;
          id?: never;
          operation_id: string;
          reason: string;
          user_id: string;
        };
        Update: {
          at?: string;
          card_id?: string;
          delta?: number;
          id?: never;
          operation_id?: string;
          reason?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "card_ledger_card_id_fkey";
            columns: ["card_id"];
            isOneToOne: false;
            referencedRelation: "cards";
            referencedColumns: ["id"];
          },
        ];
      };
      card_progress: {
        Row: {
          discovered_at: string;
          entity_id: string;
          explored_at: string | null;
          mastered_at: string | null;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          discovered_at?: string;
          entity_id: string;
          explored_at?: string | null;
          mastered_at?: string | null;
          user_id: string;
        };
        Update: {
          discovered_at?: string;
          entity_id?: string;
          explored_at?: string | null;
          mastered_at?: string | null;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "card_progress_entity_id_fkey";
            columns: ["entity_id"];
            isOneToOne: false;
            referencedRelation: "entities";
            referencedColumns: ["id"];
          },
        ];
      };
      card_reports: {
        Row: {
          created_at: string;
          entity_id: string;
          handled_at: string | null;
          handled_by: string | null;
          id: string;
          message: string;
          status: string;
          user_id: string | null;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          entity_id: string;
          handled_at?: string | null;
          handled_by?: string | null;
          id: string;
          message: string;
          status?: string;
          user_id?: string | null;
        };
        Update: {
          created_at?: string;
          entity_id?: string;
          handled_at?: string | null;
          handled_by?: string | null;
          id?: string;
          message?: string;
          status?: string;
          user_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "card_reports_entity_id_fkey";
            columns: ["entity_id"];
            isOneToOne: false;
            referencedRelation: "entities";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "card_reports_handled_by_fkey";
            columns: ["handled_by"];
            isOneToOne: false;
            referencedRelation: "staff";
            referencedColumns: ["user_id"];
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
          in_packs: boolean;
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
          in_packs?: boolean;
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
          in_packs?: boolean;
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
      daily_numbers: {
        Row: {
          day: string;
          metric: string;
          value: number;
        };
        ComputedFields: never;
        Insert: {
          day: string;
          metric: string;
          value: number;
        };
        Update: {
          day?: string;
          metric?: string;
          value?: number;
        };
        Relationships: [];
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
          key: string;
          position: number;
          status: Database["public"]["Enums"]["content_status"];
        };
        ComputedFields: never;
        Insert: {
          as_of?: string | null;
          checked_at?: string | null;
          entity_id: string;
          id?: string;
          key: string;
          position: number;
          status?: Database["public"]["Enums"]["content_status"];
        };
        Update: {
          as_of?: string | null;
          checked_at?: string | null;
          entity_id?: string;
          id?: string;
          key?: string;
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
      learning_progress: {
        Row: {
          answers: number;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          answers?: number;
          user_id: string;
        };
        Update: {
          answers?: number;
          user_id?: string;
        };
        Relationships: [];
      };
      pack_grants: {
        Row: {
          created_at: string;
          grant_key: string;
          id: string;
          opened_at: string | null;
          pack_type: string;
          user_id: string;
          valid_on: string | null;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          grant_key: string;
          id?: string;
          opened_at?: string | null;
          pack_type: string;
          user_id: string;
          valid_on?: string | null;
        };
        Update: {
          created_at?: string;
          grant_key?: string;
          id?: string;
          opened_at?: string | null;
          pack_type?: string;
          user_id?: string;
          valid_on?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "pack_grants_pack_type_fkey";
            columns: ["pack_type"];
            isOneToOne: false;
            referencedRelation: "pack_types";
            referencedColumns: ["code"];
          },
        ];
      };
      pack_opening_cards: {
        Row: {
          card_id: string;
          opening_id: string;
          position: number;
          was_new: boolean;
        };
        ComputedFields: never;
        Insert: {
          card_id: string;
          opening_id: string;
          position: number;
          was_new: boolean;
        };
        Update: {
          card_id?: string;
          opening_id?: string;
          position?: number;
          was_new?: boolean;
        };
        Relationships: [
          {
            foreignKeyName: "pack_opening_cards_card_id_fkey";
            columns: ["card_id"];
            isOneToOne: false;
            referencedRelation: "cards";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "pack_opening_cards_opening_id_fkey";
            columns: ["opening_id"];
            isOneToOne: false;
            referencedRelation: "pack_openings";
            referencedColumns: ["id"];
          },
        ];
      };
      pack_openings: {
        Row: {
          album_id: string;
          grant_id: string;
          id: string;
          odds: NonNullable<Json>;
          opened_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          album_id: string;
          grant_id: string;
          id?: string;
          odds: NonNullable<Json>;
          opened_at?: string;
          user_id: string;
        };
        Update: {
          album_id?: string;
          grant_id?: string;
          id?: string;
          odds?: NonNullable<Json>;
          opened_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "pack_openings_album_id_fkey";
            columns: ["album_id"];
            isOneToOne: false;
            referencedRelation: "albums";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "pack_openings_grant_id_fkey";
            columns: ["grant_id"];
            isOneToOne: true;
            referencedRelation: "pack_grants";
            referencedColumns: ["id"];
          },
        ];
      };
      pack_types: {
        Row: {
          active: boolean;
          code: string;
          size: number;
        };
        ComputedFields: never;
        Insert: {
          active?: boolean;
          code: string;
          size: number;
        };
        Update: {
          active?: boolean;
          code?: string;
          size?: number;
        };
        Relationships: [];
      };
      page_views: {
        Row: {
          day: string;
          page: string;
          slug: string;
          views: number;
          visits: number;
        };
        ComputedFields: never;
        Insert: {
          day: string;
          page: string;
          slug?: string;
          views?: number;
          visits?: number;
        };
        Update: {
          day?: string;
          page?: string;
          slug?: string;
          views?: number;
          visits?: number;
        };
        Relationships: [];
      };
      profiles: {
        Row: {
          age_confirmed_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          age_confirmed_at?: string;
          user_id: string;
        };
        Update: {
          age_confirmed_at?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      question_attempts: {
        Row: {
          day: string;
          operation_id: string | null;
          question_id: string;
          user_id: string;
          wrong: number;
        };
        ComputedFields: never;
        Insert: {
          day: string;
          operation_id?: string | null;
          question_id: string;
          user_id: string;
          wrong?: number;
        };
        Update: {
          day?: string;
          operation_id?: string | null;
          question_id?: string;
          user_id?: string;
          wrong?: number;
        };
        Relationships: [
          {
            foreignKeyName: "question_attempts_question_id_fkey";
            columns: ["question_id"];
            isOneToOne: false;
            referencedRelation: "questions";
            referencedColumns: ["id"];
          },
        ];
      };
      question_translations: {
        Row: {
          locale: string;
          options: string[];
          question_id: string;
          text: string;
        };
        ComputedFields: never;
        Insert: {
          locale: string;
          options: string[];
          question_id: string;
          text: string;
        };
        Update: {
          locale?: string;
          options?: string[];
          question_id?: string;
          text?: string;
        };
        Relationships: [
          {
            foreignKeyName: "question_translations_question_id_fkey";
            columns: ["question_id"];
            isOneToOne: false;
            referencedRelation: "questions";
            referencedColumns: ["id"];
          },
        ];
      };
      questions: {
        Row: {
          entity_id: string;
          fact_id: string | null;
          id: string;
        };
        ComputedFields: never;
        Insert: {
          entity_id: string;
          fact_id?: string | null;
          id?: string;
        };
        Update: {
          entity_id?: string;
          fact_id?: string | null;
          id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "questions_entity_id_fkey";
            columns: ["entity_id"];
            isOneToOne: true;
            referencedRelation: "entities";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "questions_fact_id_fkey";
            columns: ["fact_id"];
            isOneToOne: false;
            referencedRelation: "facts";
            referencedColumns: ["id"];
          },
        ];
      };
      rarity_rules: {
        Row: {
          rarity: Database["public"]["Enums"]["rarity"];
          swap_price: number;
          weight: number;
        };
        ComputedFields: never;
        Insert: {
          rarity: Database["public"]["Enums"]["rarity"];
          swap_price: number;
          weight: number;
        };
        Update: {
          rarity?: Database["public"]["Enums"]["rarity"];
          swap_price?: number;
          weight?: number;
        };
        Relationships: [];
      };
      source_checks: {
        Row: {
          checked_at: string;
          checked_by: string;
          fact_key: string;
          fact_text: string;
          note: string | null;
          ok: boolean;
          slug: string;
          url: string;
        };
        ComputedFields: never;
        Insert: {
          checked_at?: string;
          checked_by: string;
          fact_key: string;
          fact_text: string;
          note?: string | null;
          ok: boolean;
          slug: string;
          url: string;
        };
        Update: {
          checked_at?: string;
          checked_by?: string;
          fact_key?: string;
          fact_text?: string;
          note?: string | null;
          ok?: boolean;
          slug?: string;
          url?: string;
        };
        Relationships: [
          {
            foreignKeyName: "source_checks_slug_fkey";
            columns: ["slug"];
            isOneToOne: false;
            referencedRelation: "card_drafts";
            referencedColumns: ["slug"];
          },
        ];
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
      staff: {
        Row: {
          active: boolean;
          created_at: string;
          name: string;
          role: Database["public"]["Enums"]["staff_role"];
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          active?: boolean;
          created_at?: string;
          name: string;
          role: Database["public"]["Enums"]["staff_role"];
          user_id: string;
        };
        Update: {
          active?: boolean;
          created_at?: string;
          name?: string;
          role?: Database["public"]["Enums"]["staff_role"];
          user_id?: string;
        };
        Relationships: [];
      };
      swaps: {
        Row: {
          at: string;
          card_id: string;
          operation_id: string;
          spent: NonNullable<Json>;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          at?: string;
          card_id: string;
          operation_id: string;
          spent: NonNullable<Json>;
          user_id: string;
        };
        Update: {
          at?: string;
          card_id?: string;
          operation_id?: string;
          spent?: NonNullable<Json>;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "swaps_card_id_fkey";
            columns: ["card_id"];
            isOneToOne: false;
            referencedRelation: "cards";
            referencedColumns: ["id"];
          },
        ];
      };
      user_achievements: {
        Row: {
          code: string;
          operation_id: string;
          unlocked_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          code: string;
          operation_id: string;
          unlocked_at?: string;
          user_id: string;
        };
        Update: {
          code?: string;
          operation_id?: string;
          unlocked_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "user_achievements_code_fkey";
            columns: ["code"];
            isOneToOne: false;
            referencedRelation: "achievements";
            referencedColumns: ["code"];
          },
        ];
      };
      user_cards: {
        Row: {
          card_id: string;
          first_acquired_at: string;
          quantity: number;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          card_id: string;
          first_acquired_at?: string;
          quantity: number;
          user_id: string;
        };
        Update: {
          card_id?: string;
          first_acquired_at?: string;
          quantity?: number;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "user_cards_card_id_fkey";
            columns: ["card_id"];
            isOneToOne: false;
            referencedRelation: "cards";
            referencedColumns: ["id"];
          },
        ];
      };
      xp_ledger: {
        Row: {
          amount: number;
          at: string;
          operation_id: string;
          reason: string;
          reference_id: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          amount: number;
          at?: string;
          operation_id: string;
          reason: string;
          reference_id: string;
          user_id: string;
        };
        Update: {
          amount?: number;
          at?: string;
          operation_id?: string;
          reason?: string;
          reference_id?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "xp_ledger_reason_fkey";
            columns: ["reason"];
            isOneToOne: false;
            referencedRelation: "xp_rules";
            referencedColumns: ["reason"];
          },
        ];
      };
      xp_rules: {
        Row: {
          reason: string;
          xp: number;
        };
        ComputedFields: never;
        Insert: {
          reason: string;
          xp: number;
        };
        Update: {
          reason?: string;
          xp?: number;
        };
        Relationships: [];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      answer_question: { Args: { answer: string; in_locale?: string; question_id: string }; Returns: Json };
      archive_card: { Args: { card_slug: string; reason: string; seen_version: number }; Returns: undefined };
      card_numbers: {
        Args: Record<PropertyKey, never>;
        Returns: {
          explored: number;
          mastered: number;
          name: string;
          open_reports: number;
          slug: string;
          views: number;
          wrong: number;
        }[];
      };
      card_problems: {
        Args: { card_slug: string };
        Returns: {
          problem: string;
          stage: string;
        }[];
      };
      change_staff: {
        Args: { is_active: boolean; new_role: Database["public"]["Enums"]["staff_role"]; person: string };
        Returns: undefined;
      };
      check_source: {
        Args: {
          card_slug: string;
          in_fact_key: string;
          in_note?: string;
          in_ok: boolean;
          in_url: string;
          seen_version: number;
        };
        Returns: undefined;
      };
      confirm_age: { Args: Record<PropertyKey, never>; Returns: undefined };
      count_view: { Args: { page: string; slug?: string; starts_visit?: boolean }; Returns: undefined };
      delete_me: { Args: Record<PropertyKey, never>; Returns: undefined };
      handle_report: { Args: { new_status: string; report_id: string }; Returns: undefined };
      import_cards: {
        Args: { cards: Json };
        Returns: {
          result: string;
          slug: string;
        }[];
      };
      my_data: { Args: Record<PropertyKey, never>; Returns: Json };
      my_staff_role: { Args: Record<PropertyKey, never>; Returns: Database["public"]["Enums"]["staff_role"] };
      my_state: { Args: { in_locale?: string }; Returns: Json };
      numbers: {
        Args: { days?: number };
        Returns: {
          counts: Json;
          day: string;
        }[];
      };
      open_pack: { Args: { album_slug: string; grant_id: string; in_locale?: string }; Returns: Json };
      pack_odds: {
        Args: Record<PropertyKey, never>;
        Returns: {
          album: string;
          percent: number;
          rarity: Database["public"]["Enums"]["rarity"];
        }[];
      };
      publish_card: { Args: { card_slug: string; seen_version: number }; Returns: undefined };
      report_card: { Args: { card_slug: string; message: string; report_id: string }; Returns: undefined };
      review_card: {
        Args: { approve: boolean; card_slug: string; note?: string; seen_version: number };
        Returns: undefined;
      };
      save_album: {
        Args: {
          album_slug: string;
          in_accent: string;
          in_description: string;
          in_title: string;
          world_slug: string;
        };
        Returns: undefined;
      };
      save_card: { Args: { card_slug: string; new_doc: Json; seen_version: number }; Returns: number };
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
      set_staff: {
        Args: {
          email: string;
          is_active: boolean;
          new_role: Database["public"]["Enums"]["staff_role"];
          staff_name: string;
        };
        Returns: undefined;
      };
      submit_card: { Args: { card_slug: string; seen_version: number }; Returns: undefined };
      swap_cards: {
        Args: { in_locale?: string; operation_id: string; spend: Json; wanted: string };
        Returns: Json;
      };
      visit_card: { Args: { card_slug: string }; Returns: Json };
    };
    Enums: {
      content_status: "draft" | "in_review" | "approved" | "published" | "archived";
      entity_kind: "company" | "country" | "landmark" | "language" | "writing_system";
      rarity: "common" | "uncommon" | "rare" | "epic" | "legendary";
      staff_role: "editor" | "reviewer" | "admin";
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
      staff_role: ["editor", "reviewer", "admin"],
    },
  },
} as const;
