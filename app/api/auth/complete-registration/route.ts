import { NextRequest, NextResponse } from "next/server";
import sharp from "sharp";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { mobileCorsHeaders, resolveRequestUser } from "@/lib/supabase/request-auth";
import { lookupZipLocation } from "@/lib/location/zip-lookup";
import { normalizeRegistrationPhone, validRegistrationEmail, validRegistrationName } from "@/lib/auth/registration-policy";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
export function OPTIONS(request: NextRequest) { return new Response(null, {status:204, headers:{...mobileCorsHeaders(request), "Access-Control-Allow-Headers":"Authorization, Content-Type, X-SitGuru-Client, X-SitGuru-Platform, X-Requested-With"}}); }

function respond(request: NextRequest, data: unknown, status = 200) {
  return NextResponse.json(data, { status, headers: { ...mobileCorsHeaders(request),
    "Access-Control-Allow-Headers": "Authorization, Content-Type, X-SitGuru-Client, X-SitGuru-Platform, X-Requested-With",
    "Cache-Control": "no-store" } });
}
async function getStatus(request: NextRequest) {
  const resolved = await resolveRequestUser(request);
  if (!resolved) return null;
  const { user } = resolved;
  const { data: pending, error } = await supabaseAdmin.rpc("sitguru_registration_pending_for", { p_user_id: user.id });
  if (error) throw new Error("Registration status is temporarily unavailable.");
  return { user, pending: pending === true };
}
function clean(value: unknown) { return typeof value === "string" ? value.trim() : ""; }

export async function GET(request: NextRequest) {
  try {
    const status = await getStatus(request);
    if (!status) return respond(request, { error: "Sign in to continue your registration." }, 401);
    if (!status.pending) return respond(request, { pending: false });
    const { user } = status;
    const { data: profile } = await supabaseAdmin.from("profiles")
      .select("full_name,first_name,last_name,zip_code,phone,email,avatar_url")
      .eq("id", user.id).maybeSingle();
    const m = user.user_metadata || {};
    return respond(request, { pending: true,
      fullName: clean(profile?.full_name) || clean(m.full_name) || clean(m.name) ||
        [clean(profile?.first_name || m.first_name || m.given_name), clean(profile?.last_name || m.last_name || m.family_name)].filter(Boolean).join(" "),
      zipCode: clean(profile?.zip_code) || clean(m.zip_code || m.postal_code || m.service_zip),
      email: clean(user.email) || clean(profile?.email) || clean(m.email),
      phone: normalizeRegistrationPhone(clean(user.phone) || clean(profile?.phone) || clean(m.phone)),
      emailVerified: Boolean(user.email_confirmed_at && validRegistrationEmail(user.email || "")),
      phoneVerified: Boolean(user.phone_confirmed_at && normalizeRegistrationPhone(user.phone || "")),
      hasPhoto: Boolean(clean(profile?.avatar_url) || clean(m.avatar_url) || clean(m.picture)) });
  } catch { return respond(request, { error: "Registration status is temporarily unavailable. Please retry." }, 503); }
}

export async function POST(request: NextRequest) {
  try {
    const status = await getStatus(request);
    if (!status) return respond(request, { error: "Sign in to continue your registration." }, 401);
    if (!status.pending) return respond(request, { pending: false });
    if (request.headers.get("content-type")?.includes("multipart/form-data")) {
      const form = await request.formData();
      const photo = form.get("photo");
      if (!(photo instanceof File) || photo.size === 0 || photo.size > 3 * 1024 * 1024 ||
          !["image/jpeg", "image/png", "image/webp", "image/jpg"].includes(photo.type)) {
        return respond(request, { error: "Choose a JPG, PNG or WEBP image under 3 MB." }, 400);
      }
      let image: Buffer;
      try {
        image = await sharp(Buffer.from(await photo.arrayBuffer()), { limitInputPixels: 16000000 })
          .rotate().resize(640, 640, { fit: "inside", withoutEnlargement: true }).jpeg({ quality: 82 }).toBuffer();
      } catch { return respond(request, { error: "That image could not be read. Choose another photo." }, 400); }
      const id = status.user.id;
      const path = id + "/avatar/registration-" + crypto.randomUUID() + ".jpg";
      const bucket = supabaseAdmin.storage.from("profile-photos");
      const { error: uploadError } = await bucket.upload(path, image, {contentType:"image/jpeg",upsert:false});
      if (uploadError) return respond(request, {error:"Could not upload your photo. Try again."},503);
      const { data: { publicUrl } } = bucket.getPublicUrl(path);
      const { error: profileError } = await supabaseAdmin.from("profiles")
        .update({avatar_url:publicUrl,profile_photo_url:publicUrl,photo_url:publicUrl}).eq("id",id);
      if (profileError) { await bucket.remove([path]); return respond(request,{error:"Could not save your photo."},503); }
      // Existing new-role rows receive the member-selected photo too; no
      // approval or public eligibility is changed here.
      const [guru,customer] = await Promise.all([
        supabaseAdmin.from("gurus").update({avatar_url:publicUrl,profile_photo_url:publicUrl,photo_url:publicUrl})
          .or("user_id.eq."+id+",profile_id.eq."+id+",id.eq."+id),
        supabaseAdmin.from("customers").update({avatar_url:publicUrl}).or("user_id.eq."+id+",id.eq."+id),
      ]);
      if (guru.error || customer.error) console.error("Registration photo role sync failed",guru.error?.code,customer.error?.code);
      return respond(request,{pending:true,hasPhoto:true});
    }
    const body = await request.json();
    const fullName = clean(body.fullName);
    const zip = clean(body.zipCode);
    if (!validRegistrationName(fullName) || !/^\d{5}$/.test(zip) || body.acceptedTerms !== true)
      return respond(request, { error: "Enter your first and last name, valid ZIP code and accept the terms." }, 400);
    const { user } = status;
    if (!user.email_confirmed_at || !validRegistrationEmail(user.email || "") ||
        !user.phone_confirmed_at || !normalizeRegistrationPhone(user.phone || ""))
      return respond(request, { error: "Verify both your email and mobile number before completing registration." }, 422);
    const location = await lookupZipLocation(zip);
    if (!location?.city || !location?.state)
      return respond(request, { error: "We could not verify that ZIP code. Check the ZIP or try again." }, 422);
    const { data, error } = await supabaseAdmin.rpc("complete_sitguru_registration", {
      p_user_id: user.id, p_full_name: fullName, p_city: location.city,
      p_state: location.state.toUpperCase(), p_zip: location.zip, p_terms_accepted: true,
      p_latitude: location.latitude ?? null, p_longitude: location.longitude ?? null,
    });
    if (error || data !== true) {
      console.error("Registration completion failed", error?.code);
      return respond(request, { error: "We could not securely save your registration. Please retry." }, 503);
    }
    return respond(request, { pending: false, city: location.city, state: location.state, zipCode: location.zip });
  } catch { return respond(request, { error: "Registration could not be saved. Please retry." }, 503); }
}
