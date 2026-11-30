import Link from "next/link";
import { Suspense } from "react";
import { AuthForm } from "@/components/AuthForm";
import { AuthLayout } from "@/components/AuthLayout";
import { StatusMessage, type StatusSearchParams } from "@/components/StatusMessage";
import { signup } from "../login/actions";

type SignupSearchParams = Promise<Awaited<StatusSearchParams> & { next?: string }>;

export default function SignupPage({ searchParams }: { searchParams: SignupSearchParams }) {
  return (
    <AuthLayout title="Create an account">
      <Suspense>
        <StatusMessage searchParams={searchParams} />
      </Suspense>

      <Suspense fallback={<AuthForm action={signup} submitLabel="Create account" pendingLabel="Creating account…" isNewPassword />}>
        <SignupForm searchParams={searchParams} />
      </Suspense>

      <p className="text-sm text-muted">
        Already have an account?{" "}
        <Link href="/login" className="link">
          Sign in
        </Link>
      </p>
    </AuthLayout>
  );
}

// Keeps the page to return to after confirming the account, like Premium.
async function SignupForm({ searchParams }: { searchParams: SignupSearchParams }) {
  const { next } = await searchParams;
  return <AuthForm action={signup} submitLabel="Create account" pendingLabel="Creating account…" isNewPassword next={next} />;
}
