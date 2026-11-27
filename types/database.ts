
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "graphql_public": {
          Tables: {
            [_ in never]: never
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "graphql":
{ Args: { "extensions"?: Json,"operationName"?: string,"query"?: string,"variables"?: Json }; Returns: Json
                           }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        },"public": {
          Tables: {
            "admin_users": {
                  Row: {
                    "created_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"user_id": string
                  }
                  Update: {
                    "created_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    
                  ]
                },"collection_products": {
                  Row: {
                    "collection_id": string,"product_id": string,"sort_order": number
                  }
                  ComputedFields: never
                  Insert: {
                    "collection_id": string,"product_id": string,"sort_order"?: number
                  }
                  Update: {
                    "collection_id"?: string,"product_id"?: string,"sort_order"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "collection_products_collection_id_fkey"
      columns: ["collection_id"]
isOneToOne: false
      referencedRelation: "collections"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "collection_products_product_id_fkey"
      columns: ["product_id"]
isOneToOne: false
      referencedRelation: "products"
      referencedColumns: ["id"]
    }
                  ]
                },"collections": {
                  Row: {
                    "created_at": string,"description": string,"id": string,"is_featured": boolean,"name": string,"published": boolean,"slug": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"description"?: string,"id"?: string,"is_featured"?: boolean,"name": string,"published"?: boolean,"slug": string,"updated_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"description"?: string,"id"?: string,"is_featured"?: boolean,"name"?: string,"published"?: boolean,"slug"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"delivery_zones": {
                  Row: {
                    "created_at": string,"fee_pesewas": number,"id": string,"is_active": boolean,"name": string,"sort_order": number
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"fee_pesewas": number,"id"?: string,"is_active"?: boolean,"name": string,"sort_order"?: number
                  }
                  Update: {
                    "created_at"?: string,"fee_pesewas"?: number,"id"?: string,"is_active"?: boolean,"name"?: string,"sort_order"?: number
                  }
                  Relationships: [
                    
                  ]
                },"fulfillment_events": {
                  Row: {
                    "admin_user_id": string | null,"created_at": string,"from_status": string | null,"id": string,"note": string | null,"order_id": string,"to_status": string
                  }
                  ComputedFields: never
                  Insert: {
                    "admin_user_id"?: string | null,"created_at"?: string,"from_status"?: string | null,"id"?: string,"note"?: string | null,"order_id": string,"to_status": string
                  }
                  Update: {
                    "admin_user_id"?: string | null,"created_at"?: string,"from_status"?: string | null,"id"?: string,"note"?: string | null,"order_id"?: string,"to_status"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "fulfillment_events_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "orders"
      referencedColumns: ["id"]
    }
                  ]
                },"inventory_reservations": {
                  Row: {
                    "created_at": string,"expires_at": string,"id": string,"order_id": string,"quantity": number,"status": string,"variant_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"expires_at": string,"id"?: string,"order_id": string,"quantity": number,"status"?: string,"variant_id": string
                  }
                  Update: {
                    "created_at"?: string,"expires_at"?: string,"id"?: string,"order_id"?: string,"quantity"?: number,"status"?: string,"variant_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "inventory_reservations_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "orders"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "inventory_reservations_variant_id_fkey"
      columns: ["variant_id"]
isOneToOne: false
      referencedRelation: "product_variants"
      referencedColumns: ["id"]
    }
                  ]
                },"order_items": {
                  Row: {
                    "colour_name": string,"id": string,"order_id": string,"product_name": string,"quantity": number,"size_label": string,"sku": string,"unit_price_pesewas": number,"variant_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "colour_name": string,"id"?: string,"order_id": string,"product_name": string,"quantity": number,"size_label": string,"sku": string,"unit_price_pesewas": number,"variant_id"?: string | null
                  }
                  Update: {
                    "colour_name"?: string,"id"?: string,"order_id"?: string,"product_name"?: string,"quantity"?: number,"size_label"?: string,"sku"?: string,"unit_price_pesewas"?: number,"variant_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "order_items_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "orders"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "order_items_variant_id_fkey"
      columns: ["variant_id"]
isOneToOne: false
      referencedRelation: "product_variants"
      referencedColumns: ["id"]
    }
                  ]
                },"orders": {
                  Row: {
                    "address_line": string | null,"created_at": string,"currency_code": string,"customer_email": string,"customer_name": string,"customer_phone": string,"delivery_fee_pesewas": number,"delivery_zone_id": string | null,"fulfillment_status": string,"fulfillment_type": string,"id": string,"landmark": string | null,"needs_review": boolean,"payment_status": string,"reference": string,"reservation_expires_at": string,"review_reason": string | null,"status_token_hash": string,"subtotal_pesewas": number,"tax_pesewas": number,"total_pesewas": number,"town": string | null,"updated_at": string,"zone_name": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "address_line"?: string | null,"created_at"?: string,"currency_code"?: string,"customer_email": string,"customer_name": string,"customer_phone": string,"delivery_fee_pesewas"?: number,"delivery_zone_id"?: string | null,"fulfillment_status"?: string,"fulfillment_type": string,"id"?: string,"landmark"?: string | null,"needs_review"?: boolean,"payment_status"?: string,"reference": string,"reservation_expires_at": string,"review_reason"?: string | null,"status_token_hash": string,"subtotal_pesewas": number,"total_pesewas": number,"town"?: string | null,"updated_at"?: string,"zone_name"?: string | null
                  }
                  Update: {
                    "address_line"?: string | null,"created_at"?: string,"currency_code"?: string,"customer_email"?: string,"customer_name"?: string,"customer_phone"?: string,"delivery_fee_pesewas"?: number,"delivery_zone_id"?: string | null,"fulfillment_status"?: string,"fulfillment_type"?: string,"id"?: string,"landmark"?: string | null,"needs_review"?: boolean,"payment_status"?: string,"reference"?: string,"reservation_expires_at"?: string,"review_reason"?: string | null,"status_token_hash"?: string,"subtotal_pesewas"?: number,"total_pesewas"?: number,"town"?: string | null,"updated_at"?: string,"zone_name"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "orders_delivery_zone_id_fkey"
      columns: ["delivery_zone_id"]
isOneToOne: false
      referencedRelation: "delivery_zones"
      referencedColumns: ["id"]
    }
                  ]
                },"payments": {
                  Row: {
                    "amount_pesewas": number,"created_at": string,"currency_code": string,"id": string,"order_id": string,"provider": string,"provider_event_id": string | null,"reference": string,"status": string,"updated_at": string,"verified_payload": Json | null
                  }
                  ComputedFields: never
                  Insert: {
                    "amount_pesewas": number,"created_at"?: string,"currency_code"?: string,"id"?: string,"order_id": string,"provider": string,"provider_event_id"?: string | null,"reference": string,"status"?: string,"updated_at"?: string,"verified_payload"?: Json | null
                  }
                  Update: {
                    "amount_pesewas"?: number,"created_at"?: string,"currency_code"?: string,"id"?: string,"order_id"?: string,"provider"?: string,"provider_event_id"?: string | null,"reference"?: string,"status"?: string,"updated_at"?: string,"verified_payload"?: Json | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "payments_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "orders"
      referencedColumns: ["id"]
    }
                  ]
                },"product_images": {
                  Row: {
                    "alt": string,"colour_name": string | null,"created_at": string,"id": string,"product_id": string,"sort_order": number,"storage_path": string
                  }
                  ComputedFields: never
                  Insert: {
                    "alt"?: string,"colour_name"?: string | null,"created_at"?: string,"id"?: string,"product_id": string,"sort_order"?: number,"storage_path": string
                  }
                  Update: {
                    "alt"?: string,"colour_name"?: string | null,"created_at"?: string,"id"?: string,"product_id"?: string,"sort_order"?: number,"storage_path"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "product_images_product_id_fkey"
      columns: ["product_id"]
isOneToOne: false
      referencedRelation: "products"
      referencedColumns: ["id"]
    }
                  ]
                },"product_variants": {
                  Row: {
                    "active": boolean,"colour_hex": string,"colour_name": string,"created_at": string,"id": string,"price_pesewas": number,"product_id": string,"size_label": string,"sku": string,"sort_order": number
                  }
                  ComputedFields: never
                  Insert: {
                    "active"?: boolean,"colour_hex": string,"colour_name": string,"created_at"?: string,"id"?: string,"price_pesewas": number,"product_id": string,"size_label": string,"sku": string,"sort_order"?: number
                  }
                  Update: {
                    "active"?: boolean,"colour_hex"?: string,"colour_name"?: string,"created_at"?: string,"id"?: string,"price_pesewas"?: number,"product_id"?: string,"size_label"?: string,"sku"?: string,"sort_order"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "product_variants_product_id_fkey"
      columns: ["product_id"]
isOneToOne: false
      referencedRelation: "products"
      referencedColumns: ["id"]
    }
                  ]
                },"products": {
                  Row: {
                    "body_guide": string,"care": string,"category": string,"created_at": string,"description": string,"fabric": string,"fit_note": string,"id": string,"model_measurements": string | null,"name": string,"size_guide": NonNullable<Json>,"slug": string,"status": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "body_guide"?: string,"care"?: string,"category": string,"created_at"?: string,"description"?: string,"fabric"?: string,"fit_note"?: string,"id"?: string,"model_measurements"?: string | null,"name": string,"size_guide"?: NonNullable<Json>,"slug": string,"status"?: string,"updated_at"?: string
                  }
                  Update: {
                    "body_guide"?: string,"care"?: string,"category"?: string,"created_at"?: string,"description"?: string,"fabric"?: string,"fit_note"?: string,"id"?: string,"model_measurements"?: string | null,"name"?: string,"size_guide"?: NonNullable<Json>,"slug"?: string,"status"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"stock_adjustments": {
                  Row: {
                    "admin_user_id": string | null,"created_at": string,"delta": number,"id": string,"on_hand_after": number,"reason": string,"variant_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "admin_user_id"?: string | null,"created_at"?: string,"delta": number,"id"?: string,"on_hand_after": number,"reason": string,"variant_id": string
                  }
                  Update: {
                    "admin_user_id"?: string | null,"created_at"?: string,"delta"?: number,"id"?: string,"on_hand_after"?: number,"reason"?: string,"variant_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "stock_adjustments_variant_id_fkey"
      columns: ["variant_id"]
isOneToOne: false
      referencedRelation: "product_variants"
      referencedColumns: ["id"]
    }
                  ]
                },"store_settings": {
                  Row: {
                    "contact_email": string | null,"contact_phone": string | null,"currency_code": string,"facebook_url": string | null,"id": number,"instagram_url": string | null,"low_stock_threshold": number,"market_code": string,"pickup_address": string | null,"pickup_enabled": boolean,"pickup_hours": string | null,"pickup_instructions": string | null,"pickup_name": string | null,"reservation_ttl_minutes": number,"returns_note": string | null,"sales_tax_millipercent": number,"shipping_note": string | null,"store_name": string,"tiktok_url": string | null,"updated_at": string,"whatsapp": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "contact_email"?: string | null,"contact_phone"?: string | null,"currency_code"?: string,"facebook_url"?: string | null,"id"?: number,"instagram_url"?: string | null,"low_stock_threshold"?: number,"market_code"?: string,"pickup_address"?: string | null,"pickup_enabled"?: boolean,"pickup_hours"?: string | null,"pickup_instructions"?: string | null,"pickup_name"?: string | null,"reservation_ttl_minutes"?: number,"returns_note"?: string | null,"sales_tax_millipercent"?: number,"shipping_note"?: string | null,"store_name"?: string,"tiktok_url"?: string | null,"updated_at"?: string,"whatsapp"?: string | null
                  }
                  Update: {
                    "contact_email"?: string | null,"contact_phone"?: string | null,"currency_code"?: string,"facebook_url"?: string | null,"id"?: number,"instagram_url"?: string | null,"low_stock_threshold"?: number,"market_code"?: string,"pickup_address"?: string | null,"pickup_enabled"?: boolean,"pickup_hours"?: string | null,"pickup_instructions"?: string | null,"pickup_name"?: string | null,"reservation_ttl_minutes"?: number,"returns_note"?: string | null,"sales_tax_millipercent"?: number,"shipping_note"?: string | null,"store_name"?: string,"tiktok_url"?: string | null,"updated_at"?: string,"whatsapp"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"variant_stock": {
                  Row: {
                    "on_hand": number,"updated_at": string,"variant_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "on_hand"?: number,"updated_at"?: string,"variant_id": string
                  }
                  Update: {
                    "on_hand"?: number,"updated_at"?: string,"variant_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "variant_stock_variant_id_fkey"
      columns: ["variant_id"]
isOneToOne: true
      referencedRelation: "product_variants"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "admin_dashboard_stats":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"apply_stock_adjustment":
{ Args: { "p_admin_id": string,"p_delta": number,"p_reason": string,"p_variant_id": string }; Returns: number
                           },
"confirm_payment":
{ Args: { "p_amount": number,"p_currency": string,"p_event_id"?: string,"p_payload"?: Json,"p_provider_status": string,"p_reference": string }; Returns: Json
                           },
"create_pending_order":
{ Args: { "p_address": string,"p_customer": Json,"p_delivery_zone_id": string,"p_fulfillment_type": string,"p_landmark": string,"p_lines": Json,"p_provider": string,"p_token_hash": string,"p_town": string }; Returns: Json
                           },
"held_quantity":
{ Args: { "p_variant_id": string }; Returns: number
                           },
"mark_fulfillment":
{ Args: { "p_admin_id": string,"p_note"?: string,"p_order_id": string,"p_to_status": string }; Returns: Json
                           },
"release_expired_reservations":
{ Args: Record<PropertyKey, never>; Returns: number
                           },
"variant_availability":
{ Args: { "ids": (string)[] }; Returns: {
              "availability": string,"variant_id": string
            }[]
                           }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        }
}

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
  ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
  ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
  : never

export const Constants = {
  "graphql_public": {
          Enums: {
            
          }
        },"public": {
          Enums: {
            
          }
        }
} as const
