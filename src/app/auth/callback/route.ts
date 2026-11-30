import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

// Email confirmation links land here with a one-time code. `next` sends them
// back to where they started (e.g. Premium), as long as it's on this site.
export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const nextValue = searchParams.get("next") ?? "";
  const next = nextValue.startsWith("/") && !nextValue.startsWith("//") && !nextValue.startsWith("/\\") ? nextValue : "/";

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      return NextResponse.redirect(`${origin}${next}`);
    }
  }

  const error = "Couldn't confirm your email. Try signing in, or create your account again.";
  return NextResponse.redirect(`${origin}/login?error=${encodeURIComponent(error)}`);
}
