import { ArrowRight } from "lucide-react";
import { BeamLink } from "../ui/BeamLink";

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
  "inline-flex bg-gradient-to-b from-white via-white to-white/50 bg-clip-text text-transparent opacity-60";
const easing = "transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]";

const leading = ["Refuel"] as const;
const rolling = ["0-gas", "wallets"] as const;
const trailing = ["with", "proof."] as const;

function RollingWord({ word, offset }: { readonly word: string; readonly offset: number }) {
  return (
    <span className="inline-flex">
      {Array.from(word).map((letter, index) => {
        const delay = `${String((offset + index) * 25)}ms`;
        return (
          <span
            key={index}
            className="relative inline-block h-[1.3em] -mb-[0.18em] overflow-hidden align-baseline"
          >
            <span
              data-char={letter}
              style={{ transitionDelay: delay }}
              className={`relative block h-full bg-gradient-to-b from-white via-white to-white/60 bg-clip-text text-transparent after:absolute after:left-0 after:top-full after:block after:h-full after:text-cyan-400 after:content-[attr(data-char)] group-hover:-translate-y-full ${easing}`}
            >
              {letter}
            </span>
          </span>
        );
      })}
    </span>
  );
}

const marks = ["Aevum", "tUSD8", "EIP-3009", "tQDAY", "Blockscout"] as const;

function MarkRow({ hidden }: { readonly hidden: boolean }) {
  return (
    <ul aria-hidden={hidden} className="flex items-center">
      {marks.map((mark) => (
        <li key={mark} className="mx-8 flex items-center gap-2">
          <span className="size-1.5 rounded-full bg-cyan-400/70" />
          <span className="font-sans text-lg font-medium tracking-tight text-white">{mark}</span>
        </li>
      ))}
    </ul>
  );
}

export function Hero() {
  return (
    <section
      aria-labelledby="hero-title"
      className="fade-bottom-95 relative isolate flex min-h-screen w-full flex-col items-center justify-center overflow-hidden pt-32 md:pt-20"
    >
      {/* Hero Curtain (7-column architectural backdrop with deep cyan/teal glow) */}
      <div aria-hidden="true" className="absolute inset-0 -z-20">
        <div className="absolute left-1/2 top-[-12%] h-[85%] w-[125%] -translate-x-1/2 bg-[radial-gradient(ellipse_85%_65%_at_50%_0%,rgba(6,182,212,0.36),rgba(14,116,144,0.22)_42%,rgba(8,47,73,0.12)_68%,transparent_90%)]" />
        <div className="absolute left-1/2 top-[8%] h-72 w-[42rem] -translate-x-1/2 rounded-full bg-cyan-500/20 blur-[140px]" />
        <div className="grain absolute inset-0 opacity-20 mix-blend-overlay" />
      </div>
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 grid h-full w-full grid-cols-1 md:grid-cols-7"
      >
        {columns.map((column, index) => (
          <div
            key={index}
            className={`column-in relative h-full border-cyan-400/10 ${
              column.mobile ? "" : "hidden md:block"
            } ${column.edge} ${column.delay}`}
          >
            <div
              className={`absolute bottom-0 left-0 right-0 border-t border-cyan-300/20 bg-black shadow-[0_-20px_60px_-10px_rgba(6,182,212,0.16)] ${column.height}`}
            />
          </div>
        ))}
      </div>

      {/* Centered Hero Copy (zero extra cards) */}
      <div className="relative z-10 mx-auto my-24 max-w-5xl px-6 text-center">
        <a
          href="#release-gate"
          className="enter edge edge-pill group mb-10 inline-flex items-center gap-2 rounded-full bg-gradient-to-br from-white/10 to-white/0 px-3 py-1.5 backdrop-blur-xs transition-transform [animation-delay:0.8s] hover:scale-105"
        >
          <span className="flex size-1.5 rounded-full bg-cyan-400 shadow-[0_0_10px_rgba(34,211,238,0.6)] group-hover:animate-pulse" />
          <span className="font-sans text-xs font-medium tracking-wide text-cyan-100/80 transition-colors group-hover:text-white">
            Atomic EOA refuel · Live on Aevum Testnet
          </span>
          <ArrowRight
            aria-hidden="true"
            className="size-3 text-cyan-200/70 transition-transform group-hover:translate-x-0.5"
          />
        </a>

        <h1
          id="hero-title"
          aria-label="Refuel 0-gas wallets with proof."
          className="enter group mb-8 cursor-default font-manrope text-6xl font-medium leading-[1.15] tracking-tighter [animation-delay:1s] md:text-8xl"
        >
          <span aria-hidden="true" className="flex flex-wrap justify-center gap-x-[0.25em] gap-y-2">
            {leading.map((word) => (
              <span key={word} className={staticWord}>
                {word}
              </span>
            ))}
            {" "}
            {rolling.map((word, idx) => (
              <span key={word} className="inline-flex">
                <RollingWord word={word} offset={idx * 6} />
                {idx < rolling.length - 1 ? " " : ""}
              </span>
            ))}
            {" "}
            {trailing.map((word, idx) => (
              <span key={word} className={staticWord}>
                {word}{idx < trailing.length - 1 ? " " : ""}
              </span>
            ))}
          </span>
        </h1>

        <p className="enter mx-auto mb-12 max-w-3xl font-manrope text-xl font-medium leading-relaxed tracking-normal text-gray-400 [animation-delay:1.2s] md:text-2xl">
          Morbile lets any EOA holding tUSD8 with zero tQDAY sign one gasless EIP-3009 message and
          receive native gas in a single atomic transaction.
        </p>

        <div className="enter mb-12 flex flex-col items-center justify-center gap-6 [animation-delay:1.4s] md:flex-row">
          <BeamLink href="/app">Open Refuel Console</BeamLink>
        </div>

        <div className="enter mb-20 mt-32 flex flex-col items-center gap-4 [animation-delay:1.6s]">
          <p className="font-sans text-xs font-medium uppercase tracking-widest text-gray-400">
            Built on
          </p>
          <a
            href="#proof"
            className="group inline-flex items-center gap-1 border-b border-transparent pb-0.5 font-sans text-sm text-gray-400 transition-all hover:border-white hover:text-white"
          >
            Read the proof
            <ArrowRight
              aria-hidden="true"
              className="size-3.5 transition-transform group-hover:translate-x-1"
            />
          </a>
        </div>
      </div>

      {/* BuiltOn Marquee */}
      <div className="enter relative z-20 mx-auto w-full max-w-6xl px-6 pb-12 [animation-delay:1.8s] md:pb-20">
        <div className="marquee-host fade-sides inline-flex w-full flex-nowrap overflow-hidden opacity-40 grayscale transition-all duration-700 hover:grayscale-0">
          <div className="marquee flex w-max items-center">
            <MarkRow hidden={false} />
            <MarkRow hidden />
            <MarkRow hidden />
            <MarkRow hidden />
          </div>
        </div>
      </div>
    </section>
  );
}
