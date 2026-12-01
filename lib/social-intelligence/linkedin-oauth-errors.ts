/**
 * LinkedIn OAuth errors returned on the callback are untrusted provider input.
 * Only a fixed, safe status code may reach SitGuru's admin dashboard.
 * Do not forward error_description, codes, access tokens, or provider messages.
 */
export type LinkedInOAuthFailure =
  | "cancelled"
  | "scope_unavailable"
  | "access_denied"
  | "app_not_authorized"
  | "provider_unavailable"
  | "authorization_failed";

export function classifyLinkedInOAuthFailure(error: string | null): LinkedInOAuthFailure {
  switch (error?.trim().toLowerCase()) {
    case "user_cancelled_authorize":
    case "user_cancelled_login":
    case "user_cancelled":
      return "cancelled";
    case "unauthorized_scope_error":
    case "unauthorized_scope":
    case "invalid_scope":
    case "scope_not_authorized":
      return "scope_unavailable";
    case "access_denied":
      // This is not always a deliberate cancellation; policy or app approval
      // can also deny access. Do not tell the user that they pressed Cancel.
      return "access_denied";
    case "unauthorized_client":
    case "invalid_client":
    case "invalid_request":
    case "redirect_uri_mismatch":
      return "app_not_authorized";
    case "temporarily_unavailable":
    case "server_error":
      return "provider_unavailable";
    default:
      return "authorization_failed";
  }
}
