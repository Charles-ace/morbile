import { ExternalLink } from "lucide-react";
import { txUrl } from "@/lib/chain";

export function TxLink({ txId, label }: { readonly txId: string; readonly label?: string }) {
  return (
    <a
      href={txUrl(txId)}
      target="_blank"
      rel="noopener noreferrer"
      className="group inline-flex items-center gap-1.5 font-mono text-xs text-zinc-300 transition-colors hover:text-cyan-300"
    >
      <span>{label ?? `${txId.slice(0, 10)}...${txId.slice(-6)}`}</span>
      <ExternalLink
        aria-hidden="true"
        className="size-3 text-zinc-500 transition-transform group-hover:translate-x-0.5 group-hover:text-cyan-300"
      />
    </a>
  );
}
