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
    PostgrestVersion: "14.17"
  }
  graphql_public: {
    Tables: {
      [_ in never]: never
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      graphql: {
        Args: {
          extensions?: Json
          operationName?: string
          query?: string
          variables?: Json
        }
        Returns: Json
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
  public: {
    Tables: {
      assistant_log: {
        Row: {
          answer: string
          ask_manager: boolean
          chat_id: string
          created_at: string
          failed: boolean
          id: number
          kind: string
          missing: string[]
          products: string[]
          question: string
        }
        ComputedFields: never
        Insert: {
          answer?: string
          ask_manager?: boolean
          chat_id: string
          created_at?: string
          failed?: boolean
          id?: never
          kind: string
          missing?: string[]
          products?: string[]
          question: string
        }
        Update: {
          answer?: string
          ask_manager?: boolean
          chat_id?: string
          created_at?: string
          failed?: boolean
          id?: never
          kind?: string
          missing?: string[]
          products?: string[]
          question?: string
        }
        Relationships: []
      }
      banners: {
        Row: {
          active: boolean
          alt: string | null
          created_at: string | null
          id: number
          image_url: string
          link: string | null
          sort_order: number
          type: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          alt?: string | null
          created_at?: string | null
          id?: number
          image_url: string
          link?: string | null
          sort_order?: number
          type?: string
        }
        Update: {
          active?: boolean
          alt?: string | null
          created_at?: string | null
          id?: number
          image_url?: string
          link?: string | null
          sort_order?: number
          type?: string
        }
        Relationships: []
      }
      brands: {
        Row: {
          id: number
          name: string
          slug: string
        }
        ComputedFields: never
        Insert: {
          id?: number
          name: string
          slug: string
        }
        Update: {
          id?: number
          name?: string
          slug?: string
        }
        Relationships: []
      }
      cart_items: {
        Row: {
          created_at: string | null
          id: number
          product_id: number | null
          quantity: number | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          id?: number
          product_id?: number | null
          quantity?: number | null
          user_id?: string | null
        }
        Update: {
          created_at?: string | null
          id?: number
          product_id?: number | null
          quantity?: number | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "cart_items_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      categories: {
        Row: {
          id: number
          image_url: string | null
          name: string
          parent_id: number | null
          slug: string
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          id?: number
          image_url?: string | null
          name: string
          parent_id?: number | null
          slug: string
          sort_order?: number
        }
        Update: {
          id?: number
          image_url?: string | null
          name?: string
          parent_id?: number | null
          slug?: string
          sort_order?: number
        }
        Relationships: [
          {
            foreignKeyName: "categories_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
        ]
      }
      faq: {
        Row: {
          active: boolean
          answer: string
          created_at: string
          id: number
          question: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          answer?: string
          created_at?: string
          id?: never
          question: string
        }
        Update: {
          active?: boolean
          answer?: string
          created_at?: string
          id?: never
          question?: string
        }
        Relationships: []
      }
      favorites: {
        Row: {
          created_at: string | null
          id: number
          product_id: number | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          id?: number
          product_id?: number | null
          user_id?: string | null
        }
        Update: {
          created_at?: string | null
          id?: number
          product_id?: number | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "favorites_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      orders: {
        Row: {
          comment: string | null
          created_at: string
          customer_address: string | null
          customer_name: string | null
          customer_phone: string | null
          delivery_cost: number
          delivery_type: string | null
          id: number
          invoice_number: number | null
          invoice_payer: string | null
          invoiced_at: string | null
          items: NonNullable<Json>
          notified_at: string | null
          review_token: string
          status: string
          total: number
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          comment?: string | null
          created_at?: string
          customer_address?: string | null
          customer_name?: string | null
          customer_phone?: string | null
          delivery_cost?: number
          delivery_type?: string | null
          id?: number
          invoice_number?: number | null
          invoice_payer?: string | null
          invoiced_at?: string | null
          items: NonNullable<Json>
          notified_at?: string | null
          review_token?: string
          status?: string
          total: number
          user_id?: string | null
        }
        Update: {
          comment?: string | null
          created_at?: string
          customer_address?: string | null
          customer_name?: string | null
          customer_phone?: string | null
          delivery_cost?: number
          delivery_type?: string | null
          id?: number
          invoice_number?: number | null
          invoice_payer?: string | null
          invoiced_at?: string | null
          items?: NonNullable<Json>
          notified_at?: string | null
          review_token?: string
          status?: string
          total?: number
          user_id?: string | null
        }
        Relationships: []
      }
      products: {
        Row: {
          brand_id: number | null
          category: string | null
          category_id: number | null
          created_at: string | null
          description: string | null
          external_id: string | null
          id: number
          image_url: string
          label: string | null
          name: string
          old_price: number | null
          price: number
          product_url: string | null
          published: boolean
          purchase_count: number
          rating_count: number
          rating_sum: number
          search_keywords: string | null
          search_text: string | null
          seo_text: string | null
          thumbnail_url: string | null
          variant_group: string | null
          variant_options: Json | null
        }
        ComputedFields: never
        Insert: {
          brand_id?: number | null
          category?: string | null
          category_id?: number | null
          created_at?: string | null
          description?: string | null
          external_id?: string | null
          id?: number
          image_url: string
          label?: string | null
          name: string
          old_price?: number | null
          price?: number
          product_url?: string | null
          published?: boolean
          purchase_count?: number
          rating_count?: number
          rating_sum?: number
          search_keywords?: string | null
          search_text?: never
          seo_text?: string | null
          thumbnail_url?: string | null
          variant_group?: string | null
          variant_options?: Json | null
        }
        Update: {
          brand_id?: number | null
          category?: string | null
          category_id?: number | null
          created_at?: string | null
          description?: string | null
          external_id?: string | null
          id?: number
          image_url?: string
          label?: string | null
          name?: string
          old_price?: number | null
          price?: number
          product_url?: string | null
          published?: boolean
          purchase_count?: number
          rating_count?: number
          rating_sum?: number
          search_keywords?: string | null
          search_text?: never
          seo_text?: string | null
          thumbnail_url?: string | null
          variant_group?: string | null
          variant_options?: Json | null
        }
        Relationships: [
          {
            foreignKeyName: "fk_products_category_id"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "products_brand_id_fkey"
            columns: ["brand_id"]
            isOneToOne: false
            referencedRelation: "brands"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          address: string | null
          id: string
          name: string | null
          phone: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          id: string
          name?: string | null
          phone?: string | null
          updated_at?: string | null
        }
        Update: {
          address?: string | null
          id?: string
          name?: string | null
          phone?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      rate_limits: {
        Row: {
          bucket: string
          hits: number
          key: string
          window_start: string
        }
        ComputedFields: never
        Insert: {
          bucket: string
          hits?: number
          key: string
          window_start?: string
        }
        Update: {
          bucket?: string
          hits?: number
          key?: string
          window_start?: string
        }
        Relationships: []
      }
      reviews: {
        Row: {
          author_name: string | null
          body: string | null
          created_at: string
          id: number
          order_id: number
          product_id: number
          rating: number
          status: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          author_name?: string | null
          body?: string | null
          created_at?: string
          id?: never
          order_id: number
          product_id: number
          rating: number
          status?: string
          user_id: string
        }
        Update: {
          author_name?: string | null
          body?: string | null
          created_at?: string
          id?: never
          order_id?: number
          product_id?: number
          rating?: number
          status?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "reviews_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reviews_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      search_queries: {
        Row: {
          created_at: string
          id: number
          query: string
          results: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: never
          query: string
          results: number
        }
        Update: {
          created_at?: string
          id?: never
          query?: string
          results?: number
        }
        Relationships: []
      }
      site_feedback: {
        Row: {
          comment: string
          created_at: string
          id: number
          order_id: number
          rating: number
        }
        ComputedFields: never
        Insert: {
          comment?: string
          created_at?: string
          id?: never
          order_id: number
          rating: number
        }
        Update: {
          comment?: string
          created_at?: string
          id?: never
          order_id?: number
          rating?: number
        }
        Relationships: [
          {
            foreignKeyName: "site_feedback_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: true
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      increment_product_purchase_counts: {
        Args: { items: Json }
        Returns: undefined
      }
      issue_payment_invoice: {
        Args: { p_order_id: number; p_payer: string }
        Returns: {
          comment: string | null
          created_at: string
          customer_address: string | null
          customer_name: string | null
          customer_phone: string | null
          delivery_cost: number
          delivery_type: string | null
          id: number
          invoice_number: number | null
          invoice_payer: string | null
          invoiced_at: string | null
          items: NonNullable<Json>
          notified_at: string | null
          review_token: string
          status: string
          total: number
          user_id: string | null
        }[]
        SetofOptions: {
          from: "*"
          to: "orders"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      rate_limit_hit: {
        Args: {
          p_bucket: string
          p_key: string
          p_limit: number
          p_window: string
        }
        Returns: boolean
      }
      search_products: {
        Args: { fuzzy?: boolean; phrase?: string; terms: string[] }
        Returns: {
          brand_id: number | null
          category: string | null
          category_id: number | null
          created_at: string | null
          description: string | null
          external_id: string | null
          id: number
          image_url: string
          label: string | null
          name: string
          old_price: number | null
          price: number
          product_url: string | null
          published: boolean
          purchase_count: number
          rating_count: number
          rating_sum: number
          search_keywords: string | null
          search_text: string | null
          seo_text: string | null
          thumbnail_url: string | null
          variant_group: string | null
          variant_options: Json | null
        }[]
        SetofOptions: {
          from: "*"
          to: "products"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      show_limit: { Args: Record<PropertyKey, never>; Returns: number }
      show_trgm: { Args: { "": string }; Returns: string[] }
    }
    Enums: {
      [_ in never]: never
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
  graphql_public: {
    Enums: {},
  },
  public: {
    Enums: {},
  },
} as const
