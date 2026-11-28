/**
 * Logo — Trademark Emblem & Wordmark Component for StrangerLink
 */
export default function Logo({ size = 38, showText = true, subtext = true, className = "" }) {
  const isSmall = size < 24;
  const isMedium = size < 48;
  const radiusClass = isSmall ? "rounded-lg" : isMedium ? "rounded-xl" : "rounded-2xl";
  const paddingClass = isSmall ? "p-0.5" : "p-1";

  return (
    <div className={`flex items-center gap-2.5 select-none ${className}`}>
      {/* Trademark Vector Emblem */}
      <div
        style={{ width: size, height: size }}
        className={`${radiusClass} ${paddingClass} bg-gradient-to-tr from-slate-900 to-slate-950 border border-cyan-500/30 flex items-center justify-center shadow-lg shadow-cyan-500/15 flex-shrink-0 relative overflow-hidden group`}
      >
        <svg viewBox="0 0 120 120" className="w-full h-full" fill="none">
          <defs>
            <linearGradient id="logoGrad" x1="10" y1="10" x2="110" y2="110" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#06B6D4" />
              <stop offset="50%" stopColor="#3B82F6" />
              <stop offset="100%" stopColor="#8B5CF6" />
            </linearGradient>
            <linearGradient id="logoCore" x1="30" y1="30" x2="90" y2="90" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#22D3EE" />
              <stop offset="100%" stopColor="#A855F7" />
            </linearGradient>
          </defs>

          {/* Left P2P Link */}
          <path
            d="M 40 42 C 26 42 18 52 18 60 C 18 68 26 78 40 78 C 54 78 62 66 70 54 C 78 42 86 42 100 42"
            stroke="url(#logoGrad)"
            strokeWidth="9"
            strokeLinecap="round"
          />

          {/* Right P2P Link */}
          <path
            d="M 80 78 C 94 78 102 68 102 60 C 102 52 94 42 80 42 C 66 42 58 54 50 66 C 42 78 34 78 20 78"
            stroke="url(#logoGrad)"
            strokeWidth="9"
            strokeLinecap="round"
          />

          {/* Center Video Lens Aperture */}
          <circle cx="60" cy="60" r="14" fill="#0F172A" stroke="url(#logoCore)" strokeWidth="4.5" />
          <circle cx="60" cy="60" r="6" fill="#38BDF8" className="animate-pulse" />

          {/* Satellite signal nodes */}
          <circle cx="34" cy="60" r="4" fill="#22D3EE" />
          <circle cx="86" cy="60" r="4" fill="#C084FC" />
        </svg>
      </div>

      {showText && (
        <div className="text-left">
          <div className="flex items-center gap-1.5">
            <h1 className="text-base sm:text-lg font-black tracking-tight leading-none bg-gradient-to-r from-cyan-400 via-blue-400 to-indigo-400 bg-clip-text text-transparent">
              StrangerLink
            </h1>
            <span className="text-[9px] font-bold text-cyan-400/80 uppercase border border-cyan-500/30 px-1 py-0.2 rounded font-mono">
              TM
            </span>
          </div>
          {subtext && (
            <p className="text-[10px] text-gray-500 dark:text-gray-400 font-medium tracking-wide hidden sm:block">
              1-on-1 P2P Video Chat
            </p>
          )}
        </div>
      )}
    </div>
  );
}

/**
 * Branded Watermark Badge Overlay
 */
export function WatermarkBadge({ size = 20, className = "" }) {
  return (
    <div
      className={`pointer-events-none select-none flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-black/45 backdrop-blur-md border border-white/10 shadow-lg ${className}`}
    >
      <Logo size={size} showText={false} />
      <span className="text-xs font-black tracking-wider bg-gradient-to-r from-cyan-300 via-blue-300 to-indigo-300 bg-clip-text text-transparent">
        StrangerLink
      </span>
      <span className="text-[8px] font-bold text-cyan-400 font-mono">TM</span>
    </div>
  );
}
