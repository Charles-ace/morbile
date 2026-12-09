"use client";

import type { ReactNode } from "react";
import { useScrollReveal } from "@/lib/use-scroll-reveal";

export function ScrollRevealProvider({ children }: { readonly children: ReactNode }) {
  useScrollReveal();
  return <>{children}</>;
}
