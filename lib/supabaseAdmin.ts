/**
 * Legacy path for service-role Supabase — SERVER ONLY.
 * Re-exports the lazy admin client so module evaluation does not crash
 * during builds when env vars are not present at import time.
 *
 * Prefer `@/lib/supabase/admin` for new code.
 */

export {
  createSupabaseAdminClient,
  getBearerToken,
  requireAuthenticatedUser,
  supabaseAdmin,
} from "@/lib/supabase/admin";
export { requireAdminUser } from "@/lib/admin/request-access";
