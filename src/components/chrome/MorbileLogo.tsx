export function MorbileLogo({ className = "size-6" }: { readonly className?: string }) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={className}
    >
      <rect
        x="1.5"
        y="1.5"
        width="29"
        height="29"
        rx="8"
        fill="#060B0F"
        stroke="url(#morbile-ring)"
        strokeWidth="1.5"
      />
      <path
        d="M8.5 22V10.5L16 17.5L23.5 10.5V22"
        stroke="#FFFFFF"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M16 7L17.8 11.2L16 13L14.2 11.2L16 7Z"
        fill="#22D3EE"
      />
      <defs>
        <linearGradient id="morbile-ring" x1="2" y1="2" x2="30" y2="30" gradientUnits="userSpaceOnUse">
          <stop stopColor="#22D3EE" stopOpacity="0.85" />
          <stop offset="0.5" stopColor="#FFFFFF" stopOpacity="0.18" />
          <stop offset="1" stopColor="#06B6D4" stopOpacity="0.6" />
        </linearGradient>
      </defs>
    </svg>
  );
}
