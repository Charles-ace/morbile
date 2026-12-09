import Link from "next/link";
import type { ReactNode } from "react";

export function SpinBorderLink({ href, children }: { readonly href: string; readonly children: ReactNode }) {
  return (
    <Link
      href={href}
      className="group relative inline-flex items-center justify-center overflow-hidden rounded-full p-px transition-transform duration-300 hover:scale-[1.03]"
    >
      <span
        aria-hidden="true"
        className="beam absolute inset-[-100%] bg-[conic-gradient(from_0deg,transparent_0_290deg,#22d3ee_360deg)]"
      />
      <span className="relative z-10 rounded-full bg-zinc-950 px-5 py-2 font-sans text-xs font-medium text-white transition-colors group-hover:bg-zinc-900">
        {children}
      </span>
    </Link>
  );
}
