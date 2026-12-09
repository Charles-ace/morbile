import type { Metadata } from "next";
import { Inter, JetBrains_Mono, Manrope } from "next/font/google";
import type { ReactNode } from "react";
import { DotFieldCanvas } from "@/components/chrome/DotFieldCanvas";
import { ScrollRevealProvider } from "@/components/chrome/ScrollRevealProvider";
import { SiteFooter } from "@/components/chrome/SiteFooter";
import { SiteNav } from "@/components/chrome/SiteNav";
import { TopBlur } from "@/components/chrome/TopBlur";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });
const manrope = Manrope({ subsets: ["latin"], variable: "--font-manrope" });
const jetbrainsMono = JetBrains_Mono({ subsets: ["latin"], variable: "--font-jetbrains-mono" });

export const metadata: Metadata = {
  title: "Morbile · Gasless tQDAY Refuels on Aevum",
  description:
    "Sign one gasless EIP-3009 tUSD8 authorization and receive native tQDAY in a single atomic transaction on Aevum Testnet.",
};

export default function RootLayout({ children }: { readonly children: ReactNode }) {
  return (
    <html
      lang="en"
      className={`${inter.variable} ${manrope.variable} ${jetbrainsMono.variable}`}
    >
      <body className="min-h-screen bg-black text-white antialiased selection:bg-cyan-500/30 selection:text-cyan-100">
        <TopBlur />
        <DotFieldCanvas />
        <SiteNav />
        <ScrollRevealProvider>
          <main className="relative z-10">{children}</main>
        </ScrollRevealProvider>
        <SiteFooter />
      </body>
    </html>
  );
}
