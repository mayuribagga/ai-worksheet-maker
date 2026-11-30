import { createClient } from "@supabase/supabase-js";

// Bypasses RLS. Only for trusted server code not acting as a user (the Stripe
// webhook). Never import this in client code.
export function createAdminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const secretKey = process.env.SUPABASE_SECRET_KEY;
  if (!url || !secretKey) {
    throw new Error("SUPABASE_SECRET_KEY is missing from the environment.");
  }
  if (secretKey.startsWith("sb_publishable_") || secretKey === process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY) {
    throw new Error("SUPABASE_SECRET_KEY is the publishable key. Use the secret key (sb_secret_…) from Project Settings → API Keys.");
  }
  return createClient(url, secretKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
