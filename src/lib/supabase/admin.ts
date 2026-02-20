import { createClient, type SupabaseClient } from "@supabase/supabase-js";

import type { Database } from "./database.types";
import { getSupabaseCredentials, getSupabaseServiceRoleKey } from "./env";

let adminClient: SupabaseClient<Database> | undefined;

export function createAdminClient() {
  if (adminClient) {
    return adminClient;
  }

  const { supabaseUrl } = getSupabaseCredentials();
  const serviceRoleKey = getSupabaseServiceRoleKey();

  adminClient = createClient<Database>(supabaseUrl, serviceRoleKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });

  return adminClient;
}
