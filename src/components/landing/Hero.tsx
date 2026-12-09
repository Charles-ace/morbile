import { ArrowRight } from "lucide-react";
import { BeamLink } from "../ui/BeamLink";
import { ROUTER_ADDRESS } from "@/lib/chain";

const columns = [
  { height: "h-[75%]", delay: "[animation-delay:0.1s]", edge: "border-r", mobile: false },
  { height: "h-[65%]", delay: "[animation-delay:0.2s]", edge: "border-r", mobile: false },
  { height: "h-[55%]", delay: "[animation-delay:0.3s]", edge: "border-r", mobile: false },
  { height: "h-[45%]", delay: "[animation-delay:0.4s]", edge: "border-r md:border-none", mobile: true },
  { height: "h-[55%]", delay: "[animation-delay:0.5s]", edge: "border-l", mobile: false },
  { height: "h-[65%]", delay: "[animation-delay:0.6s]", edge: "border-l", mobile: false },
  { height: "h-[75%]", delay: "[animation-delay:0.7s]", edge: "border-l", mobile: false },
] as const;

const staticWord =
  "inline-flex bg-gradient-to-b from-white via-white to-white/55 bg-clip-text text-transparent opacity-70";
const easing = "transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]";

function RollingWord({ word, offset }: { readonly word: string; readonly offset: number }) {
  return (
    <span className="inline-flex">
      {Array.from(word).map((letter, index) => {
        const delay = { transitionDelay: `${String((offset + index) * 25)}ms` };
        return (
          <span key={index} className="relative inline-block h-[1.12em] overflow-hidden">
            <span
              style={delay}
              className={`block bg-gradient-to-b from-white via-white to-white/60 bg-clip-text text-transparent group-hover:-translate-y-full ${easing}`}
            >
              {letter}
            </span>
            <span
              style={delay}
              className={`absolute left-0 top-0 block translate-y-full text-cyan-400 group-hover:translate-y-0 ${easing}`}
            >
              {letter}
            </span>
          </span>
        );
      })}
    </span>
  );
}

export function Hero() {
  return (
    <section
      aria-labelledby="hero-title"
      className="fade-bottom-95 relative isolate flex min-h-screen w-full flex-col items-center justify-center overflow-hidden pt-28 md:pt-20"
    >
      <div aria-hidden="true" className="absolute inset-0 -z-20">
        <div className="absolute left-1/2 top-[-10%] h-[80%] w-[120%] -translate-x-1/2 bg-[radial-gradient(ellipse_at_top,rgba(34,211,238,0.14),rgba(24,24,27,0.22)_50%,transparent_80%)]" />
      </div>

      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 grid h-full w-full grid-cols-1 md:grid-cols-7"
      >
        {columns.map((column, index) => (
          <div
            key={index}
            className={`column-in relative h-full border-white/5 ${
              column.mobile ? "" : "hidden md:block"
            } ${column.edge} ${column.delay}`}
          >
            <div
              className={`absolute bottom-0 left-0 right-0 border-t border-white/10 bg-black shadow-[0_-20px_60px_-10px_rgba(0,0,0,0.85)] ${column.height}`}
            />
          </div>
        ))}
      </div>

      <div className="relative z-10 mx-auto my-20 max-w-5xl px-6 text-center">
        <a
          href="#proof"
          className="enter edge edge-pill group mb-10 inline-flex items-center gap-2 rounded-full bg-gradient-to-br from-white/10 to-white/0 px-3.5 py-1.5 backdrop-blur-xs transition-transform [animation-delay:0.5s] hover:scale-105"
        >
          <span className="flex size-1.5 rounded-full bg-cyan-400 shadow-[0_0_10px_rgba(34,211,238,0.75)] group-hover:animate-pulse" />
          <span className="font-sans text-xs font-medium tracking-wide text-cyan-100/85 transition-colors group-hover:text-white">
            Live on Aevum Testnet (Chain 44005) · RefuelRouter Verified
          </span>
          <ArrowRight
            aria-hidden="true"
            className="size-3 text-cyan-200/70 transition-transform group-hover:translate-x-0.5"
          />
        </a>

        <h1
          id="hero-title"
          className="enter group mb-8 cursor-default font-manrope text-5xl font-medium leading-[1.08] tracking-tighter [animation-delay:0.7s] sm:text-6xl md:text-8xl"
        >
          <span className="sr-only">Gasless tQDAY refuels for ordinary wallets.</span>
          <span aria-hidden="true" className="flex flex-wrap justify-center gap-x-[0.25em] gap-y-2">
            <span className={staticWord}>Gasless</span>
            <RollingWord word="tQDAY" offset={0} />
            <RollingWord word="refuels" offset={5} />
            <span className={staticWord}>for</span>
            <span className={staticWord}>ordinary</span>
            <span className={staticWord}>wallets.</span>
          </span>
        </h1>

        <p className="enter mx-auto mb-12 max-w-3xl font-manrope text-lg font-medium leading-relaxed tracking-normal text-zinc-400 [animation-delay:0.9s] md:text-2xl">
          Hold tUSD8 with zero tQDAY? Sign one gasless EIP-3009 message. Anyone can submit it, and{" "}
          <span className="text-white">RefuelRouter</span> atomically trades your signed tUSD8 for
          native tQDAY or reverts cleanly if underpaid.
        </p>

        <div className="enter mb-14 flex flex-col items-center justify-center gap-5 [animation-delay:1.1s] sm:flex-row">
          <BeamLink href="/app">Try 2-Minute Judge Demo</BeamLink>
        </div>

        <div className="enter mx-auto mt-16 grid max-w-3xl grid-cols-1 gap-3 text-left [animation-delay:1.25s] sm:grid-cols-3">
          <div className="edge edge-faint rounded-2xl bg-zinc-950/70 p-4 backdrop-blur-sm">
            <p className="font-mono text-[10px] uppercase tracking-widest text-zinc-500">Contract</p>
            <p className="tabular-mono mt-1 truncate font-mono text-xs text-zinc-200">
              {ROUTER_ADDRESS}
            </p>
          </div>
          <div className="edge edge-faint rounded-2xl bg-zinc-950/70 p-4 backdrop-blur-sm">
            <p className="font-mono text-[10px] uppercase tracking-widest text-zinc-500">
              Fixed Quote
            </p>
            <p className="tabular-mono mt-1 font-mono text-xs text-cyan-300">
              0.40 tUSD8 &rarr; 0.02 tQDAY
            </p>
          </div>
          <div className="edge edge-faint rounded-2xl bg-zinc-950/70 p-4 backdrop-blur-sm">
            <p className="font-mono text-[10px] uppercase tracking-widest text-zinc-500">
              Admin Keys
            </p>
            <p className="mt-1 font-mono text-xs text-emerald-300">
              None · Immutable · Non-Upgradeable
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
