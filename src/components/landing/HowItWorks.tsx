import { ArrowRight, KeyRound, Lock, ShieldCheck } from "lucide-react";

const steps = [
  {
    step: "01",
    title: "Sign off-chain (0 gas)",
    body: "The EOA signs one EIP-712 ReceiveWithAuthorization message for tUSD8. The EIP-3009 nonce is derived from keccak256 of chainId, router, user, tusd8In, minTqdayOut, and salt.",
    icon: KeyRound,
  },
  {
    step: "02",
    title: "Permissionless execution",
    body: "Any solver (our hosted endpoint or any third-party relayer) submits RefuelRouter.refuel(...) with msg.value >= minTqdayOut.",
    icon: ArrowRight,
  },
  {
    step: "03",
    title: "Atomic revert guarantee",
    body: "RefuelRouter pulls tUSD8 via receiveWithAuthorization, forwards it to msg.sender, and sends tQDAY to the signer. If anything underpays or fails, the entire tx reverts.",
    icon: ShieldCheck,
  },
] as const;

export function HowItWorks() {
  return (
    <section
      id="how-it-works"
      aria-labelledby="how-title"
      className="relative z-20 mx-auto my-24 w-full max-w-7xl scroll-mt-28 px-4"
    >
      <div className="reveal-up edge group relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-white/10 via-zinc-950/90 to-black p-8 backdrop-blur-lg md:p-14">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-0 left-0 h-1/2 w-full bg-gradient-to-tr from-cyan-500/10 via-transparent to-transparent opacity-60"
        />

        <div className="relative z-10 grid gap-12 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-6">
            <p className="mb-3 font-mono text-xs font-semibold uppercase tracking-widest text-cyan-400">
              Immutable Mechanism
            </p>
            <h2
              id="how-title"
              className="mb-5 font-manrope text-3xl font-medium tracking-tighter text-white md:text-5xl"
            >
              One immutable contract. Zero custody. Zero trust in the solver.
            </h2>
            <p className="mb-8 font-sans text-base leading-relaxed text-zinc-400">
              A solver cannot alter your minimum tQDAY payout, change the recipient, or steal tUSD8
              without delivering native tQDAY in the exact same transaction.
            </p>

            <div className="space-y-4">
              {steps.map((item, idx) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.step}
                    className="reveal-up edge edge-faint flex items-start gap-4 rounded-2xl bg-black/60 p-4"
                    style={{ ["--reveal-delay" as string]: `${idx * 90}ms` }}
                  >
                    <div className="flex size-9 shrink-0 items-center justify-center rounded-xl border border-cyan-500/30 bg-cyan-500/10 text-cyan-300">
                      <Icon className="size-4" />
                    </div>
                    <div>
                      <p className="font-manrope text-sm font-semibold text-white">
                        {item.step} · {item.title}
                      </p>
                      <p className="mt-1 text-xs leading-relaxed text-zinc-400">{item.body}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div
            className="reveal-up lg:col-span-6"
            style={{ ["--reveal-delay" as string]: "140ms" }}
          >
            <div className="edge edge-bright rounded-2xl bg-black/90 p-6 font-mono text-xs">
              <div className="mb-4 flex items-center justify-between border-b border-white/10 pb-3">
                <span className="flex items-center gap-2 text-zinc-300">
                  <Lock className="size-3.5 text-cyan-400" />
                  RefuelRouter.sol (Shanghai EVM)
                </span>
                <span className="text-[10px] uppercase tracking-wider text-emerald-400">
                  No Admin · No Proxy
                </span>
              </div>
              <pre className="overflow-x-auto leading-relaxed text-zinc-300">
                <code>{`function refuel(
  address user,
  uint256 tusd8In,
  uint256 minTqdayOut,
  uint256 validAfter,
  uint256 validBefore,
  bytes32 salt,
  uint8 v, bytes32 r, bytes32 s
) external payable nonReentrant {
  if (minTqdayOut == 0 || msg.value < minTqdayOut)
    revert UnderDelivered();
  if (tusd8In > MAX_IN) revert ExceedsMaxIn();

  bytes32 nonce = keccak256(abi.encode(
    block.chainid, address(this),
    user, tusd8In, minTqdayOut, salt
  ));

  ITUSD8(TUSD8).receiveWithAuthorization(
    user, address(this), tusd8In,
    validAfter, validBefore, nonce, v, r, s
  );
  ITUSD8(TUSD8).transfer(msg.sender, tusd8In);
  (bool ok,) = payable(user).call{value: msg.value}("");
  if (!ok) revert NativeTransferFailed();
}`}</code>
              </pre>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
