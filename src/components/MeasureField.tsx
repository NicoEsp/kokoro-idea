"use client";

export function MeasureField({
  label,
  hint,
  value,
  min,
  max,
  step = 0.5,
  unit = "cm",
  onChange,
}: {
  label: string;
  hint?: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  unit?: string;
  onChange: (value: number) => void;
}) {
  const id = `f-${label.replace(/\s+/g, "-").toLowerCase()}`;

  return (
    <div className="space-y-1.5">
      <div className="flex items-baseline justify-between gap-3">
        <label htmlFor={id} className="text-sm font-medium">
          {label}
        </label>
        <span className="font-display text-lg tabular-nums">
          {value.toString().replace(".", ",")}
          <span className="ml-1 text-xs font-normal" style={{ color: "var(--muted)" }}>
            {unit}
          </span>
        </span>
      </div>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full accent-[var(--accent)]"
        style={{ accentColor: "var(--accent)" }}
      />
      {hint && (
        <p className="text-xs leading-snug" style={{ color: "var(--muted)" }}>
          {hint}
        </p>
      )}
    </div>
  );
}

export function Chip({
  active,
  children,
  onClick,
}: {
  active: boolean;
  children: React.ReactNode;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="rounded-full border px-3 py-1.5 text-sm transition-colors"
      style={{
        background: active ? "var(--accent)" : "transparent",
        borderColor: active ? "var(--accent)" : "var(--line-strong)",
        color: active ? "var(--accent-ink)" : "var(--ink-soft)",
        fontWeight: active ? 600 : 400,
      }}
    >
      {children}
    </button>
  );
}
