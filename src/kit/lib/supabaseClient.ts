import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { AuthKitConfig } from "../types";

export function createAuthKitClient(config: AuthKitConfig["supabase"]): SupabaseClient {
  const options = config.schema === "public" ? undefined : { db: { schema: config.schema } };
  return createClient(config.url, config.anonKey, options);
}
