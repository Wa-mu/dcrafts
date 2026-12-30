import { tint } from "@/lib/bouquet";

type Choice = { id: string; label: string; color?: string | null };
export function ColorSelect({
  label,
  value,
  items,
  onChange,
  placeholder,
  compact = false,
}: {
  label: string;
  value: string;
  items: Choice[];
  onChange: (id: string) => void;
  placeholder?: string;
  compact?: boolean;
}) {
  const selected = items.find((item) => item.id === value);
  return (
    <label className="color-select">
      <span className={compact ? "sr-only" : ""}>{label}</span>
      <span className="shade-picker">
        <span
          aria-hidden="true"
          style={{
            background: selected
              ? tint(selected.color || selected.label)
              : "transparent",
          }}
        />
        <select
          required
          value={value}
          onChange={(e) => onChange(e.target.value)}
        >
          {placeholder && <option value="">{placeholder}</option>}
          {items.map((o) => (
            <option key={o.id} value={o.id}>
              {o.label}
            </option>
          ))}
        </select>
      </span>
    </label>
  );
}
