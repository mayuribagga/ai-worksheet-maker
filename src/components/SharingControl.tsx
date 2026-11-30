"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { setSharing } from "@/app/worksheets/actions";
import { Switch } from "./Switch";

export function SharingControl({ id, shared: initial, what = "worksheet" }: { id: string; shared: boolean; what?: string }) {
  const [shared, setShared] = useState(initial);
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();

  function toggle(next: boolean) {
    setError("");
    startTransition(async () => {
      const result = await setSharing(id, next);
      if ("error" in result) setError(result.error);
      else setShared(result.shared);
    });
  }

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 border-line bg-white px-4 py-3">
      <div className="flex min-w-0 items-center gap-3">
        <Switch
          checked={shared}
          onChange={toggle}
          disabled={pending}
          aria-labelledby={`share-${id}`}
          aria-describedby={`share-${id}-note`}
        />
        <div className="min-w-0">
          <p id={`share-${id}`} className="text-sm font-medium text-ink">
            Share with the Premium community
          </p>
          <p id={`share-${id}-note`} className="text-xs text-muted">
            {shared ? (
              <>
                Premium members can view and download this {what} in the{" "}
                <Link href="/community" className="link">
                  community library
                </Link>
                . Your name and email aren&apos;t shown.
              </>
            ) : (
              `Only you can see this ${what}.`
            )}
          </p>
        </div>
      </div>
      <p aria-live="polite" className="text-xs text-red-700 empty:hidden">
        {error}
      </p>
    </div>
  );
}
