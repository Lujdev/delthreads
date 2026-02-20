import { refreshLongLivedToken } from "@/lib/meta/threads-api";
import { createAdminClient } from "@/lib/supabase/admin";

function tokenNearExpiry(expiresAt?: string | null) {
  if (!expiresAt) {
    return false;
  }

  const expiryTime = Date.parse(expiresAt);
  if (Number.isNaN(expiryTime)) {
    return false;
  }

  return expiryTime - Date.now() <= 5 * 60 * 1000;
}

export async function resolveAccessTokenForAccount(accountId: string) {
  const admin = createAdminClient();
  const { data: tokenRow, error } = await admin
    .from("oauth_tokens")
    .select("access_token, expires_at")
    .eq("account_id", accountId)
    .single();

  if (error || !tokenRow) {
    throw new Error("Threads token not found for this account.");
  }

  let accessToken = tokenRow.access_token;
  let expiresAt = tokenRow.expires_at;

  if (tokenNearExpiry(tokenRow.expires_at)) {
    try {
      const refreshed = await refreshLongLivedToken(tokenRow.access_token);
      accessToken = refreshed.access_token;
      expiresAt = refreshed.expires_in
        ? new Date(Date.now() + refreshed.expires_in * 1000).toISOString()
        : tokenRow.expires_at;

      await admin
        .from("oauth_tokens")
        .update({
          access_token: accessToken,
          token_type: refreshed.token_type ?? "bearer",
          expires_at: expiresAt,
          updated_at: new Date().toISOString(),
        })
        .eq("account_id", accountId);
    } catch {
      accessToken = tokenRow.access_token;
    }
  }

  return {
    accessToken,
    expiresAt,
  };
}

