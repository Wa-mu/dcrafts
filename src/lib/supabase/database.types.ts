
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {

  "public": {
          Tables: {
            "account_deletion_requests": {
                  Row: {
                    "created_at": string,"requested_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"requested_at"?: string,"user_id": string
                  }
                  Update: {
                    "created_at"?: string,"requested_at"?: string,"user_id"?: string
                  }
                  Relationships: [

                  ]
                },"addresses": {
                  Row: {
                    "barangay": string,"city": string,"country": string,"created_at": string,"id": string,"is_default": boolean,"label": string,"line1": string,"line2": string | null,"phone": string,"postal_code": string,"province": string,"recipient": string,"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "barangay": string,"city": string,"country"?: string,"created_at"?: string,"id"?: string,"is_default"?: boolean,"label": string,"line1": string,"line2"?: string | null,"phone": string,"postal_code": string,"province": string,"recipient": string,"updated_at"?: string,"user_id": string
                  }
                  Update: {
                    "barangay"?: string,"city"?: string,"country"?: string,"created_at"?: string,"id"?: string,"is_default"?: boolean,"label"?: string,"line1"?: string,"line2"?: string | null,"phone"?: string,"postal_code"?: string,"province"?: string,"recipient"?: string,"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "addresses_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"admin_memberships": {
                  Row: {
                    "created_at": string,"granted_at": string,"granted_by": string | null,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"granted_at"?: string,"granted_by"?: string | null,"user_id": string
                  }
                  Update: {
                    "created_at"?: string,"granted_at"?: string,"granted_by"?: string | null,"user_id"?: string
                  }
                  Relationships: [

                  ]
                },"audit_logs": {
                  Row: {
                    "action": string,"actor_id": string | null,"created_at": string,"entity_id": string | null,"entity_type": string,"id": string,"metadata": NonNullable<Json>
                  }
                  ComputedFields: never
                  Insert: {
                    "action": string,"actor_id"?: string | null,"created_at"?: string,"entity_id"?: string | null,"entity_type": string,"id"?: string,"metadata"?: NonNullable<Json>
                  }
                  Update: {
                    "action"?: string,"actor_id"?: string | null,"created_at"?: string,"entity_id"?: string | null,"entity_type"?: string,"id"?: string,"metadata"?: NonNullable<Json>
                  }
                  Relationships: [
                    {
      foreignKeyName: "audit_logs_actor_id_fkey"
      columns: ["actor_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"cash_movements": {
                  Row: {
                    "actor_id": string | null,"amount_centavos": number,"business_date": string,"created_at": string,"direction": string,"id": string,"idempotency_key": string,"reason": string,"reversal_of": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "actor_id"?: string | null,"amount_centavos": number,"business_date": string,"created_at"?: string,"direction": string,"id"?: string,"idempotency_key": string,"reason": string,"reversal_of"?: string | null
                  }
                  Update: {
                    "actor_id"?: string | null,"amount_centavos"?: number,"business_date"?: string,"created_at"?: string,"direction"?: string,"id"?: string,"idempotency_key"?: string,"reason"?: string,"reversal_of"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "cash_movements_actor_id_fkey"
      columns: ["actor_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "cash_movements_reversal_of_fkey"
      columns: ["reversal_of"]
isOneToOne: true
      referencedRelation: "cash_movements"
      referencedColumns: ["id"]
    }
                  ]
                },"categories": {
                  Row: {
                    "created_at": string,"description": string | null,"id": string,"is_active": boolean,"name": string,"slug": string,"sort_order": number,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"description"?: string | null,"id"?: string,"is_active"?: boolean,"name": string,"slug": string,"sort_order"?: number,"updated_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"description"?: string | null,"id"?: string,"is_active"?: boolean,"name"?: string,"slug"?: string,"sort_order"?: number,"updated_at"?: string
                  }
                  Relationships: [

                  ]
                },"customization_options": {
                  Row: {
                    "active": boolean,"config": NonNullable<Json>,"created_at": string,"group_key": string,"id": string,"label": string,"option_key": string,"price_delta_centavos": number,"product_id": string | null,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "active"?: boolean,"config"?: NonNullable<Json>,"created_at"?: string,"group_key": string,"id"?: string,"label": string,"option_key": string,"price_delta_centavos": number,"product_id"?: string | null,"updated_at"?: string
                  }
                  Update: {
                    "active"?: boolean,"config"?: NonNullable<Json>,"created_at"?: string,"group_key"?: string,"id"?: string,"label"?: string,"option_key"?: string,"price_delta_centavos"?: number,"product_id"?: string | null,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "customization_options_product_id_fkey"
      columns: ["product_id"]
isOneToOne: false
      referencedRelation: "products"
      referencedColumns: ["id"]
    }
                  ]
                },"daily_cash_closes": {
                  Row: {
                    "business_date": string,"cash_in_centavos": number,"cash_out_centavos": number,"cash_receipts_centavos": number,"cash_refunds_centavos": number,"closed_by": string | null,"correction_of": string | null,"counted_cash_centavos": number,"created_at": string,"cutoff_at": string,"expected_cash_centavos": number,"id": string,"idempotency_key": string,"note": string | null,"opening_float_centavos": number,"variance_centavos": number
                  }
                  ComputedFields: never
                  Insert: {
                    "business_date": string,"cash_in_centavos": number,"cash_out_centavos": number,"cash_receipts_centavos": number,"cash_refunds_centavos": number,"closed_by"?: string | null,"correction_of"?: string | null,"counted_cash_centavos": number,"created_at"?: string,"cutoff_at": string,"expected_cash_centavos": number,"id"?: string,"idempotency_key": string,"note"?: string | null,"opening_float_centavos": number,"variance_centavos": number
                  }
                  Update: {
                    "business_date"?: string,"cash_in_centavos"?: number,"cash_out_centavos"?: number,"cash_receipts_centavos"?: number,"cash_refunds_centavos"?: number,"closed_by"?: string | null,"correction_of"?: string | null,"counted_cash_centavos"?: number,"created_at"?: string,"cutoff_at"?: string,"expected_cash_centavos"?: number,"id"?: string,"idempotency_key"?: string,"note"?: string | null,"opening_float_centavos"?: number,"variance_centavos"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "daily_cash_closes_closed_by_fkey"
      columns: ["closed_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "daily_cash_closes_correction_of_fkey"
      columns: ["correction_of"]
isOneToOne: false
      referencedRelation: "daily_cash_closes"
      referencedColumns: ["id"]
    }
                  ]
                },"drawer_adjustments": {
                  Row: {
                    "actor_id": string | null,"close_id": string,"delta_centavos": number,"id": string,"movement_id": string | null,"payment_id": string | null,"posted_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "actor_id"?: string | null,"close_id": string,"delta_centavos": number,"id"?: string,"movement_id"?: string | null,"payment_id"?: string | null,"posted_at"?: string
                  }
                  Update: {
                    "actor_id"?: string | null,"close_id"?: string,"delta_centavos"?: number,"id"?: string,"movement_id"?: string | null,"payment_id"?: string | null,"posted_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "drawer_adjustments_actor_id_fkey"
      columns: ["actor_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "drawer_adjustments_close_id_fkey"
      columns: ["close_id"]
isOneToOne: false
      referencedRelation: "daily_cash_closes"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "drawer_adjustments_movement_id_fkey"
      columns: ["movement_id"]
isOneToOne: true
      referencedRelation: "cash_movements"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "drawer_adjustments_payment_id_fkey"
      columns: ["payment_id"]
isOneToOne: true
      referencedRelation: "payments"
      referencedColumns: ["id"]
    }
                  ]
                },"expenses": {
                  Row: {
                    "amount_centavos": number,"cash_movement_id": string | null,"category": string,"correction_of": string | null,"created_at": string,"description": string,"expense_date": string,"id": string,"idempotency_key": string,"order_id": string | null,"payment_method": string,"recorded_by": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "amount_centavos": number,"cash_movement_id"?: string | null,"category": string,"correction_of"?: string | null,"created_at"?: string,"description": string,"expense_date": string,"id"?: string,"idempotency_key": string,"order_id"?: string | null,"payment_method": string,"recorded_by"?: string | null
                  }
                  Update: {
                    "amount_centavos"?: number,"cash_movement_id"?: string | null,"category"?: string,"correction_of"?: string | null,"created_at"?: string,"description"?: string,"expense_date"?: string,"id"?: string,"idempotency_key"?: string,"order_id"?: string | null,"payment_method"?: string,"recorded_by"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "expenses_cash_movement_id_fkey"
      columns: ["cash_movement_id"]
isOneToOne: true
      referencedRelation: "cash_movements"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "expenses_correction_of_fkey"
      columns: ["correction_of"]
isOneToOne: false
      referencedRelation: "expenses"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "expenses_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "orders"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "expenses_recorded_by_fkey"
      columns: ["recorded_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"favorites": {
                  Row: {
                    "created_at": string,"product_id": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"product_id": string,"user_id": string
                  }
                  Update: {
                    "created_at"?: string,"product_id"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "favorites_product_id_fkey"
      columns: ["product_id"]
isOneToOne: false
      referencedRelation: "products"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "favorites_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"inventory_movements": {
                  Row: {
                    "actor_id": string | null,"created_at": string,"delta_on_hand": number,"delta_reserved": number,"id": string,"idempotency_key": string,"order_item_id": string | null,"reason": string,"variant_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "actor_id"?: string | null,"created_at"?: string,"delta_on_hand": number,"delta_reserved": number,"id"?: string,"idempotency_key": string,"order_item_id"?: string | null,"reason": string,"variant_id": string
                  }
                  Update: {
                    "actor_id"?: string | null,"created_at"?: string,"delta_on_hand"?: number,"delta_reserved"?: number,"id"?: string,"idempotency_key"?: string,"order_item_id"?: string | null,"reason"?: string,"variant_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "inventory_movements_actor_id_fkey"
      columns: ["actor_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "inventory_movements_order_item_id_fkey"
      columns: ["order_item_id"]
isOneToOne: false
      referencedRelation: "order_items"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "inventory_movements_variant_id_fkey"
      columns: ["variant_id"]
isOneToOne: false
      referencedRelation: "product_variants"
      referencedColumns: ["id"]
    }
                  ]
                },"order_items": {
                  Row: {
                    "cost_snapshot": Json | null,"cost_snapshotted_at": string | null,"created_at": string,"customization_snapshot": Json | null,"id": string,"line_total_centavos": number,"order_id": string,"product_id": string | null,"product_name_snapshot": string,"quantity": number,"sku_snapshot": string | null,"stock_state": string,"unit_cost_centavos": number | null,"unit_price_centavos": number,"updated_at": string,"variant_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "cost_snapshot"?: Json | null,"cost_snapshotted_at"?: string | null,"created_at"?: string,"customization_snapshot"?: Json | null,"id"?: string,"line_total_centavos": number,"order_id": string,"product_id"?: string | null,"product_name_snapshot": string,"quantity": number,"sku_snapshot"?: string | null,"stock_state": string,"unit_cost_centavos"?: number | null,"unit_price_centavos": number,"updated_at"?: string,"variant_id"?: string | null
                  }
                  Update: {
                    "cost_snapshot"?: Json | null,"cost_snapshotted_at"?: string | null,"created_at"?: string,"customization_snapshot"?: Json | null,"id"?: string,"line_total_centavos"?: number,"order_id"?: string,"product_id"?: string | null,"product_name_snapshot"?: string,"quantity"?: number,"sku_snapshot"?: string | null,"stock_state"?: string,"unit_cost_centavos"?: number | null,"unit_price_centavos"?: number,"updated_at"?: string,"variant_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "order_items_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "orders"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "order_items_product_id_fkey"
      columns: ["product_id"]
isOneToOne: false
      referencedRelation: "products"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "order_items_variant_id_fkey"
      columns: ["variant_id"]
isOneToOne: false
      referencedRelation: "product_variants"
      referencedColumns: ["id"]
    }
                  ]
                },"order_status_history": {
                  Row: {
                    "actor_id": string | null,"created_at": string,"from_status": Database["public"]['Enums']["order_state"] | null,"id": string,"note": string | null,"order_id": string,"to_status": Database["public"]['Enums']["order_state"]
                  }
                  ComputedFields: never
                  Insert: {
                    "actor_id"?: string | null,"created_at"?: string,"from_status"?: Database["public"]['Enums']["order_state"] | null,"id"?: string,"note"?: string | null,"order_id": string,"to_status": Database["public"]['Enums']["order_state"]
                  }
                  Update: {
                    "actor_id"?: string | null,"created_at"?: string,"from_status"?: Database["public"]['Enums']["order_state"] | null,"id"?: string,"note"?: string | null,"order_id"?: string,"to_status"?: Database["public"]['Enums']["order_state"]
                  }
                  Relationships: [
                    {
      foreignKeyName: "order_status_history_actor_id_fkey"
      columns: ["actor_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "order_status_history_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "orders"
      referencedColumns: ["id"]
    }
                  ]
                },"orders": {
                  Row: {
                    "address_snapshot": Json | null,"confirmed_date": string | null,"contact_snapshot": NonNullable<Json>,"created_at": string,"created_by": string | null,"currency": string,"customer_id": string | null,"delivery_fee_centavos": number,"discount_centavos": number,"fulfilled_at": string | null,"fulfillment_method": string,"id": string,"idempotency_key": string,"notes": string | null,"order_number": string,"payment_status": string,"request_hash": string,"requested_date": string | null,"reservation_expires_at": string | null,"source": string,"status": Database["public"]['Enums']["order_state"],"subtotal_centavos": number,"total_centavos": number,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "address_snapshot"?: Json | null,"confirmed_date"?: string | null,"contact_snapshot": NonNullable<Json>,"created_at"?: string,"created_by"?: string | null,"currency"?: string,"customer_id"?: string | null,"delivery_fee_centavos": number,"discount_centavos": number,"fulfilled_at"?: string | null,"fulfillment_method": string,"id"?: string,"idempotency_key": string,"notes"?: string | null,"order_number": string,"payment_status"?: string,"request_hash": string,"requested_date"?: string | null,"reservation_expires_at"?: string | null,"source": string,"status"?: Database["public"]['Enums']["order_state"],"subtotal_centavos": number,"total_centavos": number,"updated_at"?: string
                  }
                  Update: {
                    "address_snapshot"?: Json | null,"confirmed_date"?: string | null,"contact_snapshot"?: NonNullable<Json>,"created_at"?: string,"created_by"?: string | null,"currency"?: string,"customer_id"?: string | null,"delivery_fee_centavos"?: number,"discount_centavos"?: number,"fulfilled_at"?: string | null,"fulfillment_method"?: string,"id"?: string,"idempotency_key"?: string,"notes"?: string | null,"order_number"?: string,"payment_status"?: string,"request_hash"?: string,"requested_date"?: string | null,"reservation_expires_at"?: string | null,"source"?: string,"status"?: Database["public"]['Enums']["order_state"],"subtotal_centavos"?: number,"total_centavos"?: number,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "orders_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "orders_customer_id_fkey"
      columns: ["customer_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"payments": {
                  Row: {
                    "amount_centavos": number,"created_at": string,"id": string,"idempotency_key": string,"kind": string,"method": string,"normalized_reference": string | null,"order_id": string,"parent_payment_id": string | null,"proof_object_path": string | null,"provider_payment_id": string | null,"rejection_reason": string | null,"status": string,"updated_at": string,"verified_at": string | null,"verified_by": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "amount_centavos": number,"created_at"?: string,"id"?: string,"idempotency_key": string,"kind": string,"method": string,"normalized_reference"?: string | null,"order_id": string,"parent_payment_id"?: string | null,"proof_object_path"?: string | null,"provider_payment_id"?: string | null,"rejection_reason"?: string | null,"status": string,"updated_at"?: string,"verified_at"?: string | null,"verified_by"?: string | null
                  }
                  Update: {
                    "amount_centavos"?: number,"created_at"?: string,"id"?: string,"idempotency_key"?: string,"kind"?: string,"method"?: string,"normalized_reference"?: string | null,"order_id"?: string,"parent_payment_id"?: string | null,"proof_object_path"?: string | null,"provider_payment_id"?: string | null,"rejection_reason"?: string | null,"status"?: string,"updated_at"?: string,"verified_at"?: string | null,"verified_by"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "payments_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "orders"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "payments_parent_payment_id_fkey"
      columns: ["parent_payment_id"]
isOneToOne: false
      referencedRelation: "payments"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "payments_verified_by_fkey"
      columns: ["verified_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"product_images": {
                  Row: {
                    "alt_text": string,"created_at": string,"id": string,"object_path": string,"product_id": string,"sort_order": number,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "alt_text": string,"created_at"?: string,"id"?: string,"object_path": string,"product_id": string,"sort_order"?: number,"updated_at"?: string
                  }
                  Update: {
                    "alt_text"?: string,"created_at"?: string,"id"?: string,"object_path"?: string,"product_id"?: string,"sort_order"?: number,"updated_at"?: string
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
                    "color": string | null,"created_at": string,"id": string,"is_active": boolean,"label": string,"price_centavos": number,"product_id": string,"reserved_qty": number,"size": string | null,"sku": string,"stock_on_hand": number,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "color"?: string | null,"created_at"?: string,"id"?: string,"is_active"?: boolean,"label": string,"price_centavos": number,"product_id": string,"reserved_qty"?: number,"size"?: string | null,"sku": string,"stock_on_hand"?: number,"updated_at"?: string
                  }
                  Update: {
                    "color"?: string | null,"created_at"?: string,"id"?: string,"is_active"?: boolean,"label"?: string,"price_centavos"?: number,"product_id"?: string,"reserved_qty"?: number,"size"?: string | null,"sku"?: string,"stock_on_hand"?: number,"updated_at"?: string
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
                },"production_capacity": {
                  Row: {
                    "booked_units": number,"created_at": string,"date": string,"max_units": number,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "booked_units"?: number,"created_at"?: string,"date": string,"max_units": number,"updated_at"?: string
                  }
                  Update: {
                    "booked_units"?: number,"created_at"?: string,"date"?: string,"max_units"?: number,"updated_at"?: string
                  }
                  Relationships: [

                  ]
                },"products": {
                  Row: {
                    "category_id": string,"created_at": string,"description": string | null,"featured": boolean,"fulfillment_mode": string,"id": string,"lead_time_days": number,"name": string,"occasion_tags": (string)[],"published_at": string | null,"slug": string,"status": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "category_id": string,"created_at"?: string,"description"?: string | null,"featured"?: boolean,"fulfillment_mode": string,"id"?: string,"lead_time_days": number,"name": string,"occasion_tags"?: (string)[],"published_at"?: string | null,"slug": string,"status"?: string,"updated_at"?: string
                  }
                  Update: {
                    "category_id"?: string,"created_at"?: string,"description"?: string | null,"featured"?: boolean,"fulfillment_mode"?: string,"id"?: string,"lead_time_days"?: number,"name"?: string,"occasion_tags"?: (string)[],"published_at"?: string | null,"slug"?: string,"status"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "products_category_id_fkey"
      columns: ["category_id"]
isOneToOne: false
      referencedRelation: "categories"
      referencedColumns: ["id"]
    }
                  ]
                },"profiles": {
                  Row: {
                    "avatar_url": string | null,"created_at": string,"display_name": string | null,"id": string,"phone": string | null,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "avatar_url"?: string | null,"created_at"?: string,"display_name"?: string | null,"id": string,"phone"?: string | null,"updated_at"?: string
                  }
                  Update: {
                    "avatar_url"?: string | null,"created_at"?: string,"display_name"?: string | null,"id"?: string,"phone"?: string | null,"updated_at"?: string
                  }
                  Relationships: [

                  ]
                },"standard_costs": {
                  Row: {
                    "created_at": string,"created_by": string | null,"effective_from": string,"id": string,"labor_cost_centavos": number,"material_cost_centavos": number,"note": string | null,"option_id": string | null,"variant_id": string | null,"wrap_cost_centavos": number
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"created_by"?: string | null,"effective_from": string,"id"?: string,"labor_cost_centavos"?: number,"material_cost_centavos"?: number,"note"?: string | null,"option_id"?: string | null,"variant_id"?: string | null,"wrap_cost_centavos"?: number
                  }
                  Update: {
                    "created_at"?: string,"created_by"?: string | null,"effective_from"?: string,"id"?: string,"labor_cost_centavos"?: number,"material_cost_centavos"?: number,"note"?: string | null,"option_id"?: string | null,"variant_id"?: string | null,"wrap_cost_centavos"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "standard_costs_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "standard_costs_option_id_fkey"
      columns: ["option_id"]
isOneToOne: false
      referencedRelation: "customization_options"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "standard_costs_variant_id_fkey"
      columns: ["variant_id"]
isOneToOne: false
      referencedRelation: "product_variants"
      referencedColumns: ["id"]
    }
                  ]
                },"store_settings": {
                  Row: {
                    "created_at": string,"key": string,"updated_at": string,"value": NonNullable<Json>
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"key": string,"updated_at"?: string,"value": NonNullable<Json>
                  }
                  Update: {
                    "created_at"?: string,"key"?: string,"updated_at"?: string,"value"?: NonNullable<Json>
                  }
                  Relationships: [

                  ]
                },"transfer_reconciliations": {
                  Row: {
                    "amount_centavos": number,"correction_of": string | null,"created_at": string,"id": string,"idempotency_key": string,"merchant_account": string,"normalized_reference": string,"note": string | null,"payment_id": string | null,"receipt_date": string,"recorded_by": string | null,"status": string
                  }
                  ComputedFields: never
                  Insert: {
                    "amount_centavos": number,"correction_of"?: string | null,"created_at"?: string,"id"?: string,"idempotency_key": string,"merchant_account": string,"normalized_reference": string,"note"?: string | null,"payment_id"?: string | null,"receipt_date": string,"recorded_by"?: string | null,"status": string
                  }
                  Update: {
                    "amount_centavos"?: number,"correction_of"?: string | null,"created_at"?: string,"id"?: string,"idempotency_key"?: string,"merchant_account"?: string,"normalized_reference"?: string,"note"?: string | null,"payment_id"?: string | null,"receipt_date"?: string,"recorded_by"?: string | null,"status"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "transfer_reconciliations_correction_of_fkey"
      columns: ["correction_of"]
isOneToOne: true
      referencedRelation: "transfer_reconciliations"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "transfer_reconciliations_payment_id_fkey"
      columns: ["payment_id"]
isOneToOne: false
      referencedRelation: "payments"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "transfer_reconciliations_recorded_by_fkey"
      columns: ["recorded_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "adjust_inventory":
{ Args: { "change": number,"command_key": string,"reason_input": string,"variant": string }; Returns: undefined
                           },
"advance_order":
{ Args: { "order_id_input": string,"target": Database["public"]['Enums']["order_state"] }; Returns: undefined
                           },
"finance_activity":
{ Args: { "channel_filter"?: string,"from_day": string,"method_filter"?: string,"to_day": string }; Returns: Json
                           },
"order_quote":
{ Args: { "payload": Json }; Returns: Json
                           },
"place_order":
{ Args: { "command_key": string,"expected": Json,"payload": Json }; Returns: string
                           },
"post_finance":
{ Args: { "command_key_input": string,"operation_input": string,"payload": Json }; Returns: string
                           },
"preview_drawer_cash":
{ Args: { "business_date_input": string,"opening_float_input"?: number }; Returns: Json
                           },
"record_cash_movement":
{ Args: { "amount_input": number,"business_date_input": string,"command_key": string,"direction_input": string,"reason_input": string }; Returns: string
                           },
"record_daily_close":
{ Args: { "business_date_input": string,"command_key"?: string,"correction_of_input"?: string,"counted_cash_input": number,"note_input"?: string,"opening_float_input": number }; Returns: string
                           },
"record_expense":
{ Args: { "amount_input": number,"category_input": string,"command_key": string,"description_input": string,"expense_date_input": string,"from_drawer": boolean,"order_id_input": string,"payment_method_input": string }; Returns: string
                           },
"record_payment":
{ Args: { "operation": string,"order_id_input": string,"proof"?: string,"reference_input"?: string }; Returns: undefined
                           },
"record_standard_cost":
{ Args: { "effective_from_input": string,"labor_input": number,"material_input": number,"note_input"?: string,"option_id_input": string,"variant_id_input": string,"wrap_input": number }; Returns: string
                           },
"record_transfer_reconciliation":
{ Args: { "amount_input": number,"command_key"?: string,"merchant_account_input": string,"note_input"?: string,"receipt_date_input": string,"reference_input": string }; Returns: string
                           },
"transfer_review":
{ Args: { "business_day": string }; Returns: Json
                           }
          }
          Enums: {
            "order_state": "pending"|"confirmed"|"in_production"|"ready"|"out_for_delivery"|"completed"|"cancelled"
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
  "public": {
          Enums: {
            "order_state": ["pending", "confirmed", "in_production", "ready", "out_for_delivery", "completed", "cancelled"]
          }
        }
} as const
