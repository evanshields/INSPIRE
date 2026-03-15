"use client";

// ─── Metrics Bar ─────────────────────────────────────────────────────────────
// Horizontal progress bar showing a value against a maximum with color zones.

export function MetricsBar({
  value,
  max,
  label,
  format = "percent",
  showLimit = true,
}: {
  value: number;
  max: number;
  label: string;
  format?: "percent" | "currency";
  showLimit?: boolean;
}) {
  const pct = max > 0 ? Math.min((value / max) * 100, 100) : 0;
  // Color based on how close to the limit:
  // At or over limit = red, 90-99% of limit = amber, under 90% = green
  const color =
    pct >= 100 ? "bg-red-500" : pct >= 90 ? "bg-amber-500" : "bg-green-500";

  const displayValue =
    format === "percent"
      ? `${value.toFixed(1)}%`
      : `$${value.toLocaleString()}`;

  const displayMax =
    format === "percent" ? `${max.toFixed(1)}%` : `$${max.toLocaleString()}`;

  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between text-xs">
        <span className="text-muted-foreground font-medium">{label}</span>
        <span className="text-foreground font-semibold">
          {displayValue}
          {showLimit && (
            <span className="text-muted-foreground font-normal">
              {" "}
              / {displayMax}
            </span>
          )}
        </span>
      </div>
      <div className="h-2 rounded-full bg-muted overflow-hidden">
        <div
          className={`h-full rounded-full transition-all duration-500 ${color}`}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}

// ─── Metric Card ─────────────────────────────────────────────────────────────

export function MetricCard({
  label,
  value,
  sublabel,
  variant = "default",
  className = "",
}: {
  label: string;
  value: string;
  sublabel?: string;
  variant?: "default" | "success" | "warning" | "danger" | "primary";
  className?: string;
}) {
  const variantStyles = {
    default: "border-border",
    success: "border-green-500/30 bg-green-500/5",
    warning: "border-amber-500/30 bg-amber-500/5",
    danger: "border-red-500/30 bg-red-500/5",
    primary: "border-primary/30 bg-primary/5",
  };

  const textStyles = {
    default: "text-foreground",
    success: "text-green-500",
    warning: "text-amber-500",
    danger: "text-red-500",
    primary: "text-primary",
  };

  return (
    <div
      className={`rounded-lg border p-4 ${variantStyles[variant]} ${className}`}
    >
      <p className="text-xs text-muted-foreground font-medium uppercase tracking-wider">
        {label}
      </p>
      <p className={`text-2xl font-bold mt-1 ${textStyles[variant]}`}>
        {value}
      </p>
      {sublabel && (
        <p className="text-xs text-muted-foreground mt-1">{sublabel}</p>
      )}
    </div>
  );
}
