import { createClient } from "@/lib/supabase/server";
import { DAILY_LIMIT_ENABLED } from "@/lib/limits";
import { planFrom, type Plan, type SubscriptionRow } from "./plan";

// The signed-in user's plan, read with their own login (row-level security
// lets them see only their own subscription). Null when signed out.
export async function currentPlan(): Promise<(Plan & { userId: string; email?: string }) | null> {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims) return null;
  const { data: row, error } = await supabase
    .from("subscriptions")
    .select("user_id, stripe_customer_id, stripe_subscription_id, status, price_id, current_period_end, cancel_at")
    .maybeSingle<SubscriptionRow>();
  if (error) console.error("Loading the subscription failed:", error.message);
  return { ...planFrom(row ?? null), userId: data.claims.sub, email: data.claims.email };
}

// How many generations the user has left today: null for Premium (no
// limit) or when the limit is off, undefined if it couldn't be checked.
export async function generationsLeft(): Promise<number | null | undefined> {
  if (!DAILY_LIMIT_ENABLED) return null;
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("generations_left");
  if (error) {
    console.error("Checking generations left failed:", error.message);
    return undefined;
  }
  return data as number | null;
}
