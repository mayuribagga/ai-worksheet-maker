"use client";

import { CheckIcon } from "./Icons";

export function Switch({
  checked,
  onChange,
  disabled = false,
  ...aria
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
  "aria-labelledby"?: string;
  "aria-describedby"?: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      disabled={disabled}
      {...aria}
      className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full border-2 p-0.5 transition-colors disabled:opacity-60 ${
        checked ? "border-royal bg-royal" : "border-field bg-line hover:border-ink"
      }`}
    >
      <span
        aria-hidden
        className={`flex h-5 w-5 items-center justify-center rounded-full bg-white text-royal shadow-sm transition-transform duration-200 motion-reduce:transition-none ${
          checked ? "translate-x-5" : "translate-x-0"
        }`}
      >
        {checked && <CheckIcon className="h-3 w-3" />}
      </span>
    </button>
  );
}
