"use client";

import { useState, useTransition, type ReactNode } from "react";
import { Button } from "@/components/ui";
import { money } from "@/lib/basket";
import { parsePesos } from "@/lib/finance";
import { saveFinance, type Operation } from "./actions";

export function Entry({
  op,
  command,
  label,
  children,
  original,
}: {
  op: Operation;
  command: string;
  label: string;
  children: ReactNode;
  original?: string;
}) {
  const [error, setError] = useState("");
  const [pending, start] = useTransition();
  return (
    <form
      method="post"
      className="fields entry"
      aria-label={label}
      onSubmit={(event) => {
        event.preventDefault();
        if (pending) return;
        const data = new FormData(event.currentTarget);
        setError("");
        start(async () => {
          const message = await saveFinance(op, command, data);
          if (message) setError(message);
        });
      }}
    >
      {original && <input type="hidden" name="original" value={original} />}
      {children}
      {error && <p role="alert">{error}</p>}
      <Button
        disabled={pending}
        aria-busy={pending}
        tone={op.startsWith("reverse") ? "danger" : "primary"}
      >
        {pending ? "Saving…" : label}
      </Button>
    </form>
  );
}

export function Pesos({
  name,
  label,
  initial,
  onValue,
  positive = false,
}: {
  name: string;
  label: string;
  initial?: number;
  onValue?: (value: string) => void;
  positive?: boolean;
}) {
  return (
    <label>
      {label} (₱)
      <input
        required
        type="number"
        step="0.01"
        name={name}
        min={positive ? "0.01" : "0"}
        inputMode="decimal"
        placeholder="0.00"
        defaultValue={initial === undefined ? "" : (initial / 100).toFixed(2)}
        onChange={(e) => onValue?.(e.target.value)}
      />
    </label>
  );
}

export function CountCash({ net, initial }: { net: number; initial: number }) {
  const [opening, setOpening] = useState(String(initial / 100));
  const [counted, setCounted] = useState("");
  const float = parsePesos(opening),
    count = parsePesos(counted);
  const expected = float === null ? null : float + net;
  const variance =
    count === null || expected === null ? null : count - expected;
  return (
    <>
      <div className="pair">
        <Pesos
          label="Opening float"
          name="opening"
          initial={initial}
          onValue={setOpening}
        />
        <Pesos label="Counted cash" name="counted" onValue={setCounted} />
      </div>
      <output
        className={variance !== null && variance !== 0 ? "notice" : "success"}
        aria-live="polite"
      >
        Expected cash{" "}
        <strong>{expected === null ? "—" : money(expected)}</strong>
        {variance !== null && (
          <>
            {" "}
            ·{" "}
            {variance === 0
              ? "Balanced"
              : variance < 0
                ? "Short by " + money(-variance)
                : "Over by " + money(variance)}
          </>
        )}
      </output>
    </>
  );
}
