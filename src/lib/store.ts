import "server-only";
import {notFound} from "next/navigation";
import {serverClient,requireUser} from "./supabase/server";
export async function database(){
 const client=await serverClient(); if(!client)throw new Error("The shop database is unavailable."); return client;
}
export async function requireAdmin(){
 const session=await requireUser();
 const {data,error}=await session.client.from("admin_memberships").select("user_id").eq("user_id",session.user.id).maybeSingle();
 if(error)throw new Error("Unable to verify access."); if(!data)notFound(); return session;
}
export async function catalog(slug?:string){
 const db=await database();
 let query=db.from("products").select("id,name,slug,description,fulfillment_mode,lead_time_days,occasion_tags,featured,categories!inner(name,slug,is_active),product_variants(id,label,sku,color,price_centavos,stock_on_hand,reserved_qty,is_active),product_images(object_path,alt_text,sort_order),customization_options(id,group_key,label,price_delta_centavos,active)")
 .eq("status","active").eq("categories.is_active",true).eq("product_variants.is_active",true).eq("customization_options.active",true).order("featured",{ascending:false}).order("name");
 if(slug)query=query.eq("slug",slug);
 else query=query.neq("slug","bouquet-finishing");
 const {data,error}=await query;if(error)throw new Error("Unable to load the catalog.");
 return data.map(p=>({...p,product_images:p.product_images.sort((a,b)=>a.sort_order-b.sort_order).map(img=>({...img,url:db.storage.from("product-photos").getPublicUrl(img.object_path).data.publicUrl}))}));
}
export type Product=Awaited<ReturnType<typeof catalog>>[number];
export async function publicSettings(){const db=await database();const {data,error}=await db.from("store_settings").select("key,value").in("key",["fulfillment","payment_instructions","privacy","terms","refund_policy"]);if(error)throw new Error("Settings unavailable.");return Object.fromEntries(data.map(row=>[row.key,row.value]));}
