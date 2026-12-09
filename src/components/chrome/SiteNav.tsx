import Link from "next/link";
import { SpinBorderLink } from "../ui/SpinBorderLink";
import { ROUTER_ADDRESS, addressUrl } from "@/lib/chain";

const sections = [
  { label: "Gas gap", href: "/#release-gate" },
  { label: "How it works", href: "/#how-it-works" },
  { label: "Checks", href: "/#checks" },
  { label: "Proof", href: "/#proof" },
] as const;

const linkClass = "font-sans text-xs font-medium text-gray-400 transition-colors hover:text-white";

export function SiteNav() {
  return (
    <div className="fixed left-0 top-0 z-50 flex w-full justify-center px-4 pt-6">
      <nav
        aria-label="Primary"
        className="edge edge-bright flex w-full max-w-5xl items-center justify-between gap-8 rounded-full bg-black/60 py-2 pl-6 pr-2 shadow-2xl shadow-black/50 backdrop-blur-xl md:w-auto md:gap-12"
      >
        <Link href="/" className="flex shrink-0 items-center gap-2" aria-label="Morbile home">
          <span className="flex size-5 items-center justify-center rounded-full border border-cyan-400/40 bg-cyan-500/10">
            <span className="size-1.5 rounded-full bg-cyan-400 shadow-[0_0_8px_#22d3ee]" />
          </span>
          <span className="font-manrope text-base font-semibold tracking-tight text-white">
            Morbile<span className="text-cyan-400">.</span>
          </span>
        </Link>

        <div className="hidden items-center gap-6 md:flex">
          {sections.map((section) => (
            <Link key={section.href} href={section.href} className={linkClass}>
              {section.label}
            </Link>
          ))}
          <a
            href={addressUrl(ROUTER_ADDRESS) + "?tab=contract"}
            target="_blank"
            rel="noreferrer"
            className={linkClass}
          >
            Contract
          </a>
        </div>

        <div className="flex shrink-0 items-center gap-4">
          <SpinBorderLink href="/app">Refuel wallet</SpinBorderLink>
        </div>
      </nav>
    </div>
  );
}
