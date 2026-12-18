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
  const iconDims = size === "sm" ? "w-7 h-7" : size === "lg" ? "w-10 h-10" : "w-8 h-8";
  const textCls = size === "sm" ? "text-base" : size === "lg" ? "text-2xl" : "text-lg";
  const primaryText = darkSurface ? "text-white" : "text-[#111111]";
  const pillarFill = darkSurface ? "#FFFFFF" : "#111111";
  const subText = darkSurface ? "text-white/60" : "text-[#666B75]";

  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      {/* Monogramme N mathématique : 2 piliers parallèles (A et B) reliés par l'axe Cobalt #1B4BFF */}
      <svg viewBox="0 0 64 64" fill="none" className={`${iconDims} shrink-0`} aria-hidden="true">
        <rect x="10" y="10" width="14" height="44" rx="7" fill={pillarFill} />
        <rect x="40" y="10" width="14" height="44" rx="7" fill={pillarFill} />
        <path d="M17 17L47 47" stroke="#1B4BFF" strokeWidth="14" strokeLinecap="round" />
      </svg>

      <div className="leading-none">
        <div
          className={`font-display font-extrabold tracking-[-0.04em] ${textCls} ${primaryText}`}
        >
          NO BLUFF
        </div>
        {showTagline && (
          <div className={`text-[9px] font-bold uppercase tracking-[0.2em] mt-1 ${subText}`}>
            CARTE SUR TABLE
          </div>
        )}
      </div>
    </div>
  );
}
