"use client";

import { useFormStatus } from "react-dom";

type SubmitButtonProps = {
  label: string;
  pendingLabel: string;
  disabled?: boolean;
  className?: string;
};

// A submit button that shows a different label while the form is sending.
export function SubmitButton({ label, pendingLabel, disabled = false, className = "btn-primary" }: SubmitButtonProps) {
  const { pending } = useFormStatus();

  return (
    <button
      type="submit"
      disabled={pending || disabled}
      className={className}
    >
      {pending ? pendingLabel : label}
    </button>
  );
}
