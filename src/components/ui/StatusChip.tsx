export type CheckStatus = "PASS" | "FAIL" | "REVERT" | "REAL" | "SEEDED";

const styles: Record<CheckStatus, string> = {
  PASS: "border-emerald-500/25 bg-emerald-500/10 text-emerald-400",
  REAL: "border-emerald-500/25 bg-emerald-500/10 text-emerald-400",
  SEEDED: "border-cyan-500/25 bg-cyan-500/10 text-cyan-300",
  FAIL: "border-red-500/25 bg-red-500/10 text-red-400",
  REVERT: "border-red-500/25 bg-red-500/10 text-red-400",
};

export function StatusChip({ status }: { readonly status: CheckStatus }) {
  return (
    <span
      className={`inline-flex items-center rounded-sm border px-1.5 py-0.5 font-mono text-[9px] font-semibold uppercase tracking-wider ${styles[status]}`}
    >
      {status}
    </span>
  );
}
