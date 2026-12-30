"use client";
import { useId, useRef, useEffect } from "react";
import { Button } from "./ui";
export function ConfirmDialog({
  title,
  description,
  onConfirm,
  onCancel,
}: {
  title: string;
  description: string;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  useEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      aria-describedby={titleId + "-description"}
      onCancel={onCancel}
    >
      <h2 id={titleId}>{title}</h2>
      <p id={titleId + "-description"}>{description}</p>
      <div className="actions">
        <Button type="button" tone="secondary" onClick={onCancel}>
          Go back
        </Button>
        <Button type="button" tone="danger" onClick={onConfirm}>
          {title}
        </Button>
      </div>
    </dialog>
  );
}
