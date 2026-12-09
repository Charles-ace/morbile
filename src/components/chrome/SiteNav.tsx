import Link from "next/link";
import { ArrowRight, ExternalLink } from "lucide-react";
import { MorbileLogo } from "./MorbileLogo";
import { ROUTER_ADDRESS, addressUrl } from "@/lib/chain";

const links = [
  { label: "Why Morbile", href: "/#neighbours" },
  { label: "Mechanism", href: "/#mechanism" },
  { label: "Invariants", href: "/#invariants" },
  { label: "Evidence", href: "/#evidence" },
] as const;

export function SiteNav() {
  return (
    <header className="sticky top-0 z-50 w-full border-b border-white/10 bg-black/80 backdrop-blur-xl">
      <nav
        aria-label="Primary"
        className="mx-auto flex h-16 w-full max-w-7xl items-center justify-between gap-4 px-4 sm:px-6"
      >
        <Link href="/" className="flex shrink-0 items-center gap-2.5" aria-label="Morbile home">
          <MorbileLogo className="size-7" />
          <span className="font-manrope text-lg font-semibold tracking-tight text-white">
            Morbile<span className="text-cyan-400">.</span>
          </span>
        </Link>

        <div className="hidden items-center gap-7 md:flex">
          {links.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="font-sans text-xs font-medium text-zinc-400 transition-colors hover:text-white"
            >
              {item.label}
            </Link>
          ))}
          <a
            href={addressUrl(ROUTER_ADDRESS) + "?tab=contract"}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 font-sans text-xs font-medium text-zinc-400 transition-colors hover:text-cyan-300"
          >
            Contract
            <ExternalLink className="size-3" />
          </a>
        </div>

        <div className="flex shrink-0 items-center gap-3">
          <Link
            href="/app"
            className="inline-flex items-center gap-2 rounded-xl bg-cyan-400 px-4 py-2 font-manrope text-xs font-semibold text-black transition-colors hover:bg-cyan-300"
          >
            Open Console
            <ArrowRight className="size-3.5" />
          </Link>
        </div>
      </nav>
    </header>
  );
}
