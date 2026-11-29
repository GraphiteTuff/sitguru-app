import { createClient as createSupabaseClient, type SupabaseClient } from "@supabase/supabase-js";
import { NextRequest, NextResponse } from "next/server";
import { requireAuthenticatedUser } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

const LOCAL_ORIGINS = new Set([
  "http://localhost:8081",
  "http://localhost:8082",
  "http://127.0.0.1:8081",
  "http://127.0.0.1:8082",
  "http://localhost:3000",
  "http://127.0.0.1:3000",
]);

export class GalleryError extends Error {
  status: number;

  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

function normalizeOrigin(value: string) {
  return value.trim().replace(/\/+$/, "");
}

function isAllowedOrigin(origin: string) {
  const normalized = normalizeOrigin(origin);
  if (LOCAL_ORIGINS.has(normalized)) return true;
  try {
    const url = new URL(normalized);
    return url.hostname === "sitguru.com" || url.hostname.endsWith(".sitguru.com");
  } catch {
    return false;
  }
}

export function galleryCors(request: NextRequest) {
  const headers: Record<string, string> = { Vary: "Origin" };
  const origin = request.headers.get("origin") || "";
  if (!origin || !isAllowedOrigin(origin)) return headers;
  headers["Access-Control-Allow-Origin"] = origin;
  headers["Access-Control-Allow-Credentials"] = "true";
  headers["Access-Control-Allow-Headers"] = "Authorization, Content-Type, X-SitGuru-Client, X-SitGuru-Platform";
  headers["Access-Control-Allow-Methods"] = "GET, POST, PATCH, DELETE, OPTIONS";
  return headers;
}

export function galleryOptions(request: NextRequest) {
  return new NextResponse(null, { status: 204, headers: galleryCors(request) });
}

export function galleryJson(request: NextRequest, body: unknown, status = 200) {
  return NextResponse.json(body, { status, headers: galleryCors(request) });
}

export function galleryErrorResponse(request: NextRequest, error: unknown) {
  if (error instanceof GalleryError) {
    return galleryJson(request, { error: error.message }, error.status);
  }
  console.error("Life with Pets gallery request failed", error);
  return galleryJson(request, { error: "We could not update Life with Pets just now." }, 500);
}

function anonKey() {
  const key =
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    "";
  if (!key) throw new GalleryError(500, "SitGuru media is not configured.");
  return key;
}

function supabaseUrl() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
  if (!url) throw new GalleryError(500, "SitGuru media is not configured.");
  return url;
}

export function createBearerUserClient(accessToken: string): SupabaseClient {
  return createSupabaseClient(supabaseUrl(), anonKey(), {
    global: { headers: { Authorization: `Bearer ${accessToken}` } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export async function requireGalleryActor(request: NextRequest) {
  const header = request.headers.get("authorization") || "";
  if (header.toLowerCase().startsWith("bearer ")) {
    try {
      const { user } = await requireAuthenticatedUser(request);
      const token = header.replace(/^Bearer\s+/i, "").trim();
      return {
        userId: user.id,
        email: user.email || null,
        client: createBearerUserClient(token),
      };
    } catch (error) {
      const message = error instanceof Error ? error.message : "Sign in required.";
      throw new GalleryError(401, message);
    }
  }

  const supabase = await createClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();
  if (error || !user) throw new GalleryError(401, "Sign in required.");
  return { userId: user.id, email: user.email || null, client: supabase };
}
