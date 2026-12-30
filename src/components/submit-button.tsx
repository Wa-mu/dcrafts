"use client";
import { useFormStatus } from "react-dom";
import { Button } from "./ui";
import type { ComponentProps } from "react";
export function SubmitButton({
  children,
  pendingLabel = "Saving…",
  disabled,
  ...props
}: ComponentProps<typeof Button> & { pendingLabel?: string }) {
  const { pending } = useFormStatus();
  return (
    <Button {...props} aria-busy={pending} disabled={pending || disabled}>
      {pending ? pendingLabel : children}
    </Button>
  );
}
