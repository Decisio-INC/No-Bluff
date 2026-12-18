interface NoBluffLogoProps {
  size?: "sm" | "md" | "lg";
  showTagline?: boolean;
  darkSurface?: boolean;
}

export function NoBluffLogo({
  size = "md",
  showTagline = false,
  darkSurface = false,
}: NoBluffLogoProps) {
  const iconDims = size === "sm" ? "w-7 h-7" : size === "lg" ? "w-11 h-11" : "w-9 h-9";
  const textCls =
    size === "sm" ? "text-base" : size === "lg" ? "text-2xl" : "text-lg";
  const primaryText = darkSurface ? "text-[#F8F7F4]" : "text-[#151515]";
  const subText = darkSurface ? "text-[#D9C6AC]" : "text-[#777777]";

  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      <svg
        viewBox="0 0 64 64"
        fill="none"
        className={`${iconDims} shrink-0`}
        aria-hidden="true"
      >
        <rect
          x="6"
          y="10"
          width="38"
          height="46"
          rx="8"
          fill="#292929"
          stroke="#D9C6AC"
          strokeWidth="2.5"
        />
        <rect
          x="20"
          y="8"
          width="38"
          height="46"
          rx="8"
          fill="#151515"
          stroke={darkSurface ? "#F8F7F4" : "#151515"}
          strokeWidth="2.5"
        />
        <path
          d="M27 42L51 18"
          stroke="#F16C4B"
          strokeWidth="4.2"
          strokeLinecap="round"
        />
        <circle cx="31" cy="21" r="4" fill="#F8F7F4" />
        <circle cx="47" cy="39" r="4" fill="#D9C6AC" />
      </svg>

      <div className="leading-none">
        <div className={`font-display font-extrabold tracking-tight ${textCls} ${primaryText}`}>
          NO BLUFF<span className="text-[#F16C4B]">.</span>
        </div>
        {showTagline && (
          <div className={`text-[10px] font-semibold uppercase tracking-[0.16em] mt-1 ${subText}`}>
            CARTE SUR TABLE
          </div>
        )}
      </div>
    </div>
  );
}
