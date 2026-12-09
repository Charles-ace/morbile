import { Lock } from "lucide-react";

const pipeline = [
  {
    step: "01",
    title: "Fixed Quote",
    detail: "Solver quotes 0.40 tUSD8 for 0.02 tQDAY (20:1, matching RingiPaymaster).",
  },
  {
    step: "02",
    title: "Nonce Binding",
    detail: "User signs EIP-3009 with nonce = keccak256(chainId, router, user, in, minOut, salt).",
  },
  {
    step: "03",
    title: "Pull & Forward",
    detail: "RefuelRouter calls tUSD8.receiveWithAuthorization and forwards tUSD8 to msg.sender.",
  },
  {
    step: "04",
    title: "Deliver or Revert",
    detail: "Low-level call delivers msg.value tQDAY to user, or reverts UnderDelivered().",
  },
] as const;

export function MechanismSection() {
  return (
    <section id="mechanism" aria-labelledby="mechanism-title" className="mx-auto w-full max-w-7xl px-4 py-20 sm:px-6">
      <div className="reveal-up mb-12 max-w-3xl">
        <p className="font-mono text-xs font-semibold uppercase tracking-widest text-cyan-400">
          Immutable Contract Mechanism
        </p>
        <h2
          id="mechanism-title"
          className="mt-2 font-manrope text-3xl font-semibold tracking-tighter text-white sm:text-5xl"
        >
          Four steps, one transaction, zero trust in the solver.
        </h2>
      </div>

      {/* 4-Stage Pipeline Row */}
      <div className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {pipeline.map((p, idx) => (
          <div
            key={p.step}
            style={{ ["--reveal-delay" as string]: `${idx * 70}ms` }}
            className="reveal-up edge edge-soft rounded-2xl bg-zinc-950/90 p-5"
          >
            <span className="font-mono text-xs font-semibold text-cyan-400">{p.step}</span>
            <h3 className="mt-2 font-manrope text-base font-semibold text-white">{p.title}</h3>
            <p className="mt-1.5 text-xs leading-relaxed text-zinc-400">{p.detail}</p>
          </div>
        ))}
      </div>

      {/* Contract Source Panel */}
      <div className="reveal-up edge edge-bright overflow-hidden rounded-3xl bg-zinc-950/95">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 px-6 py-4 font-mono text-xs">
          <span className="flex items-center gap-2 text-zinc-200">
            <Lock className="size-3.5 text-cyan-400" />
            contracts/RefuelRouter.sol · solc 0.8.24 · shanghai · 1,250 bytes
          </span>
          <span className="text-emerald-400">No owner · No pause · No upgrade proxy</span>
        </div>
        <pre className="overflow-x-auto p-6 font-mono text-xs leading-relaxed text-zinc-300">
          <code>{`function refuel(
    address user, uint256 tusd8In, uint256 minTqdayOut,
    uint256 validAfter, uint256 validBefore, bytes32 salt,
    uint8 v, bytes32 r, bytes32 s
) external payable nonReentrant {
    if (user == address(0)) revert ZeroAddress();
    if (minTqdayOut == 0 || msg.value < minTqdayOut) revert UnderDelivered();
    if (tusd8In == 0) revert ZeroAmount();
    if (tusd8In > MAX_IN) revert ExceedsMaxIn();

    bytes32 nonce = keccak256(abi.encode(
        block.chainid, address(this), user, tusd8In, minTqdayOut, salt
    ));

    ITUSD8(TUSD8).receiveWithAuthorization(user, address(this), tusd8In, validAfter, validBefore, nonce, v, r, s);
    if (!ITUSD8(TUSD8).transfer(msg.sender, tusd8In)) revert TransferFailed();

    (bool okNative, ) = payable(user).call{value: msg.value}("");
    if (!okNative) revert NativeTransferFailed();
    emit Refueled(user, msg.sender, tusd8In, msg.value, nonce);
}`}</code>
        </pre>
      </div>
    </section>
  );
}
