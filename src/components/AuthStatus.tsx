import Link from "next/link";
import { formatDate, planFrom, type SubscriptionRow } from "@/lib/billing/plan";
import { createClient } from "@/lib/supabase/server";
import { AccountMenu } from "./AccountMenu";

export async function AuthStatus() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const email = data?.claims.email;
  const savedName = data?.claims.user_metadata?.full_name;

  if (!email) {
    return (
      <div className="flex items-center gap-4">
        <Link href="/login" className="link inline-block py-1 text-sm">
          Sign in
        </Link>
        <Link href="/signup" className="btn-primary text-sm">
          Create account
        </Link>
      </div>
    );
  }

  const { data: subscription } = await supabase
    .from("subscriptions")
    .select("status, stripe_customer_id, current_period_end, cancel_at")
    .maybeSingle<SubscriptionRow>();
  const plan = planFrom(subscription ?? null);

  return (
    <div className="flex items-center gap-3">
      <Link href="/generate" className="btn-primary text-sm">
        Make a worksheet
      </Link>
      <AccountMenu
        email={email}
        name={displayName(savedName, email)}
        plan={{
          premium: plan.premium,
          state: plan.state,
          date: plan.periodEnd ? formatDate(plan.periodEnd) : null,
        }}
      />
    </div>
  );
}

// Older accounts have no saved name, so fall back to the start of the email.
function displayName(savedName: unknown, email: string): string {
  if (typeof savedName === "string" && savedName.trim()) return savedName.trim();
  return email.split("@")[0];
}
