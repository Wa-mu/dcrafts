"use server";
import {requireUser} from "@/lib/supabase/server";
import {revalidatePath} from "next/cache";
export async function favorite(id:string,remove:boolean){
 const {client,user}=await requireUser();const result=remove?await client.from("favorites").delete().eq("user_id",user.id).eq("product_id",id):await client.from("favorites").insert({user_id:user.id,product_id:id});
 if(result.error && result.error.code!=="23505")throw new Error("Unable to update favorites.");revalidatePath("/favorites");revalidatePath("/shop","layout");
}
