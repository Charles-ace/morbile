import type { ReactNode } from "react";

export const primaryButtonClass =
  "group inline-flex items-center justify-center gap-3 bg-white px-8 py-4 font-manrope text-xs font-semibold uppercase tracking-widest text-black transition-all duration-300 hover:bg-zinc-200 disabled:cursor-not-allowed disabled:opacity-50";

interface PrimaryButtonProps {
  readonly children: ReactNode;
  readonly pending?: boolean;
  readonly disabled?: boolean;
  readonly onClick?: () => void;
  readonly type?: "button" | "submit";
}

export function PrimaryButton({
  children,
  pending = false,
  disabled = false,
  onClick,
  type = "button",
}: PrimaryButtonProps) {
  return (
    <button
      type={type}
      disabled={pending || disabled}
      onClick={onClick}
      className={primaryButtonClass}
    >
      {children}
    </button>
  );
}
