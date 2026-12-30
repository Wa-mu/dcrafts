"use client";
import { Minus, Plus } from "lucide-react";
import { useState } from "react";
export function Quantity({
  name,
  value,
  max = 99,
  onChange,
}: {
  name: string;
  value: number;
  max?: number;
  onChange: (value: number) => void;
}) {
  const [draft, setDraft] = useState<string | null>(null);
  return (
    <div className="quantity">
      <button
        type="button"
        disabled={value <= 1}
        aria-label={"Decrease quantity for " + name}
        onClick={() => onChange(value - 1)}
      >
        <Minus size={16} aria-hidden="true" />
      </button>
      <input
        type="number"
        min={1}
        max={max}
        required
        inputMode="numeric"
        aria-label={"Quantity for " + name}
        value={draft ?? value}
        onChange={(e) => {
          const input = e.target;
          setDraft(input.value);
          if (input.validity.valid) onChange(input.valueAsNumber);
        }}
        onBlur={() => setDraft(null)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && e.currentTarget.validity.valid) {
            e.preventDefault();
            e.currentTarget.blur();
          }
        }}
      />
      <button
        type="button"
        disabled={value >= max}
        aria-label={"Increase quantity for " + name}
        onClick={() => onChange(value + 1)}
      >
        <Plus size={16} aria-hidden="true" />
      </button>
    </div>
  );
}
