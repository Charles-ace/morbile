type TagKind = "REAL" | "SEEDED" | "FIXED QUOTE" | "SERVER POLICY" | "SCRIPT" | "REAL ON-CHAIN REVERT";

const styles: Record<TagKind, string> = {
  REAL: "border-emerald-500/30 bg-emerald-500/10 text-emerald-300",
  "REAL ON-CHAIN REVERT": "border-rose-500/30 bg-rose-500/10 text-rose-300",
  SEEDED: "border-cyan-500/30 bg-cyan-500/10 text-cyan-300",
  "FIXED QUOTE": "border-amber-500/30 bg-amber-500/10 text-amber-300",
  "SERVER POLICY": "border-zinc-500/30 bg-zinc-500/10 text-zinc-300",
  SCRIPT: "border-violet-500/30 bg-violet-500/10 text-violet-300",
};

export function TagBadge({ kind, label }: { readonly kind: TagKind; readonly label?: string }) {
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider ${styles[kind]}`}
    >
      {label ?? kind}
    </span>
  );
}
