"use client";

export function PrintButton() {
  return (
    <button
      type="button"
      className="text-button print-hidden"
      onClick={() => window.print()}
    >
      Print receipt
    </button>
  );
}
