import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

// The link in the confirmation email sends users here with a one-time code.
// We swap the code for a login session, then send them to the home page, or
// back to the page they started from (like Premium) if it's on this site.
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
