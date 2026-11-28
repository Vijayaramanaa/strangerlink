/**
 * InterstitialAd — Skips-based ad pause
 * ONLY activates if the Admin has created active ads.
 * If 0 ads exist, skips instantly to next stranger without blocking.
 */
import { useState, useEffect } from "react";
import { X, ExternalLink, Megaphone } from "lucide-react";
import { API_BASE } from "../config";

const AD_DURATION = 4; // seconds

export default function InterstitialAd({ onComplete, onSkipVIP, isVIP }) {
  const [ad, setAd] = useState(null);
  const [countdown, setCountdown] = useState(AD_DURATION);
  const [canSkip, setCanSkip] = useState(false);

  // Fetch active ads from server
  useEffect(() => {
    let mounted = true;
    fetch(`${API_BASE}/api/ads?_t=${Date.now()}`)
      .then((r) => r.json())
      .then((data) => {
        if (!mounted) return;
        const adsList = Array.isArray(data.ads) ? data.ads : [];
        if (adsList.length > 0) {
          setAd(adsList[0]);
        } else {
          // No ads configured by admin -> skip immediately!
          onComplete();
        }
      })
      .catch(() => {
        if (mounted) onComplete();
      });

    return () => {
      mounted = false;
    };
  }, [onComplete]);

  // Countdown timer
  useEffect(() => {
    if (!ad) return;

    const interval = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          setCanSkip(true);
          onComplete();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [ad, onComplete]);

  if (isVIP || !ad) return null;

  const handleClick = () => {
    if (ad && ad.id) {
      try {
        fetch(`${API_BASE}/api/ads/click/${ad.id}`, { method: "POST" }).catch(() => {});
      } catch {}
    }
    if (ad && ad.linkUrl) {
      window.open(ad.linkUrl, "_blank", "noopener,noreferrer");
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fade-in" role="dialog" aria-modal="true">
      <div className="bg-slate-900 border border-slate-800 rounded-3xl max-w-md w-full overflow-hidden shadow-2xl animate-slide-up flex flex-col">
        {/* Ad Media Area */}
        <div
          onClick={handleClick}
          className="relative bg-gradient-to-br from-slate-950 via-slate-900 to-indigo-950/80 aspect-video flex flex-col items-center justify-center p-6 text-center cursor-pointer group select-none border-b border-slate-800"
        >
          <div className="w-12 h-12 rounded-2xl bg-brand-500/20 border border-brand-500/30 flex items-center justify-center mb-3 text-brand-400 group-hover:scale-105 transition-transform">
            <Megaphone className="w-6 h-6" />
          </div>

          <span className="text-[10px] font-bold uppercase tracking-wider bg-brand-500/15 text-brand-400 border border-brand-500/30 px-2 py-0.5 rounded-full mb-2">
            {ad.badge || "Sponsored Partner"}
          </span>

          <h3 className="text-base font-black text-white mb-1 group-hover:text-brand-300 transition-colors">
            {ad.headline}
          </h3>
          <p className="text-xs text-gray-400 line-clamp-2 max-w-xs">
            {ad.description}
          </p>

          {/* Countdown badge */}
          <div className="absolute top-3 right-3 w-8 h-8 rounded-full bg-black/70 border border-white/20 flex items-center justify-center">
            <span className="text-xs font-black text-white font-mono">{countdown}</span>
          </div>
        </div>

        {/* Controls */}
        <div className="p-4 flex items-center justify-between gap-3 bg-slate-900">
          <div>
            <p className="text-xs font-bold text-white">Finding next stranger…</p>
            <p className="text-[11px] text-gray-500">
              {countdown > 0 ? `Connecting in ${countdown}s` : "Connected!"}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleClick}
              className="py-2 px-3 rounded-xl bg-brand-600 hover:bg-brand-500 text-white font-bold text-xs flex items-center gap-1 shadow-md transition-all"
            >
              <span>{ad.ctaText || "Visit"}</span>
              <ExternalLink className="w-3 h-3" />
            </button>
            {canSkip && (
              <button
                onClick={onComplete}
                className="py-2 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-gray-300 hover:text-white text-xs font-semibold border border-slate-700 transition-all"
              >
                Skip
              </button>
            )}
          </div>
        </div>

        {/* Progress bar */}
        <div className="h-1 bg-slate-800 w-full overflow-hidden">
          <div
            className="h-full bg-brand-500 transition-all duration-1000 ease-linear"
            style={{ width: `${((AD_DURATION - countdown) / AD_DURATION) * 100}%` }}
          />
        </div>
      </div>
    </div>
  );
}
