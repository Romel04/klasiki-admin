interface StatCardProps {
  label: string;
  value: string;
  hint?: string;
  tone?: "default" | "warning";
}

export function StatCard({ label, value, hint, tone = "default" }: StatCardProps) {
  return (
    <div className="bg-card border border-border rounded-md p-4">
      <div className={tone === "warning" ? "text-destructive text-xs" : "text-muted-foreground text-xs"}>
        {label}
      </div>
      <div className={tone === "warning" ? "text-destructive text-xl font-semibold mt-1" : "text-xl font-semibold mt-1"}>
        {value}
      </div>
      {hint && <div className="text-[11px] text-muted-foreground mt-0.5">{hint}</div>}
    </div>
  );
}