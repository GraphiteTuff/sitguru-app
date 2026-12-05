"use server";
import {redirect} from "next/navigation";
import {createClient} from "@/lib/supabase/server";
import {supabaseAdmin as db} from "@/lib/supabase/admin";
export async function requestCreatorSignIn(form:FormData){
 const email=String(form.get("email")||"").trim().toLowerCase();
 const path="/reads/creators/sign-in";
 if(email.length>254||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))redirect(path+"?result=invalid");
 // Supabase Auth provides the configured email rate limits. Do not reveal the invitation list.
 const {data,error}=await db.from("creator_network_profiles").select("slug").eq("owner_email",email).eq("active",true).maybeSingle();
 if(!error&&data){
  const supabase=await createClient();
  const {error:authError}=await supabase.auth.signInWithOtp({email,options:{shouldCreateUser:true,emailRedirectTo:"https://www.sitguru.com/auth/callback?next=%2Freads%2Fcreators%2Fstudio"}});
  if(authError)console.warn("[creator sign in]",authError.code);
 }
 redirect(path+"?result=sent");
}
