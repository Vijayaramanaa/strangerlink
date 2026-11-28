/**
 * AdBanner — Real-Time Live Advertisement Banner
 * ONLY displays advertisements that are actively posted by the Admin in /adminconsole.
 * If 0 ads exist or all ads are paused/deleted, NOTHING is displayed (returns null).
 */
import { useState, useEffect, useCallback } from "react";
import { ExternalLink, Megaphone } from "lucide-react";
import { API_BASE } from "../config";

export default function AdBanner({ type = "leaderboard", hidden = false, onOpenVIP, theme = "dark" }) {
  const [liveAds, setLiveAds] = useState([]);
  const [activeIdx, setActiveIdx] = useState(0);

  // Core fetch function with cache-busting
  const fetchAds = useCallback(async (providedAds = null) => {
    if (providedAds && Array.isArray(providedAds)) {
      const banners = providedAds.filter((a) => a.type === "banner" || a.type === "both");
      setLiveAds(banners);
      setActiveIdx(0);
      return;
    }

    try {
      const res = await fetch(`${API_BASE}/api/ads?_t=${Date.now()}`, {
        cache: "no-store",
        headers: { "Cache-Control": "no-cache", Pragma: "no-cache" },
      });
      if (!res.ok) {
        setLiveAds([]);
        return;
      }
      const data = await res.json();
      const adsList = Array.isArray(data.ads) ? data.ads : [];
      const banners = adsList.filter((a) => a.type === "banner" || a.type === "both");
      setLiveAds(banners);
      setActiveIdx(0);
    } catch (err) {
      setLiveAds([]);
    }
  }, []);

  // Real-time synchronization listeners
  useEffect(() => {
    fetchAds();

    // 1. Listen for instant WebSocket / Local sl_ads_updated events
    const handleAdUpdateEvent = (e) => {
      const socketAds = e?.detail?.ads;
      fetchAds(socketAds);
    };

    // 2. Listen for cross-tab storage sync
    const handleStorageEvent = (e) => {
      if (e.key === "sl_ads_sync") {
        fetchAds();
      }
    };

    window.addEventListener("sl_ads_updated", handleAdUpdateEvent);
    window.addEventListener("storage", handleStorageEvent);

    // 3. Fallback polling
    const interval = setInterval(() => fetchAds(), 4000);

    return () => {
      window.removeEventListener("sl_ads_updated", handleAdUpdateEvent);
      window.removeEventListener("storage", handleStorageEvent);
      clearInterval(interval);
    };
  }, [fetchAds]);

  const currentAd = liveAds && liveAds.length > 0 ? (liveAds[activeIdx % liveAds.length] || liveAds[0]) : null;

  // Track real impression when ad is displayed (unconditional hook execution)
  useEffect(() => {
    if (!hidden && currentAd?.id) {
      try {
        fetch(`${API_BASE}/api/ads/impression/${currentAd.id}`, { method: "POST" }).catch(() => {});
      } catch {}
    }
  }, [hidden, currentAd?.id]);

  // ALL HOOKS CALLED UNCONDITIONALLY ABOVE. NOW SAFE TO RETURN EARLY.
  if (hidden || !liveAds || liveAds.length === 0 || !currentAd) {
    return null;
  }

  const isLight = theme === "light";

  const handleClick = async () => {
    if (!currentAd) return;
    if (currentAd.id) {
      try {
        fetch(`${API_BASE}/api/ads/click/${currentAd.id}`, { method: "POST" }).catch(() => {});
      } catch {}
    }

    if (currentAd.linkUrl) {
      if (currentAd.linkUrl.startsWith("mailto:")) {
        window.location.href = currentAd.linkUrl;
      } else {
        window.open(currentAd.linkUrl, "_blank", "noopener,noreferrer");
      }
    } else if (onOpenVIP) {
      onOpenVIP();
    }
  };

  return (
    <div
      onClick={handleClick}
      role="banner"
      aria-label="Sponsored Advertisement"
      className={`w-full rounded-2xl border transition-all duration-300 px-4 py-3 cursor-pointer group shadow-md hover:shadow-xl relative overflow-hidden ${
        isLight
          ? "bg-gradient-to-r from-blue-50 via-indigo-50 to-emerald-50 border-blue-200/80 hover:border-blue-300"
          : "bg-gradient-to-r from-slate-900 via-slate-900 to-indigo-950/60 border-slate-800 hover:border-slate-700"
      }`}
    >
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 relative z-10">
        <div className="flex items-center gap-3 min-w-0">
          {currentAd.imageUrl ? (
            <div className="w-14 h-10 sm:w-20 sm:h-12 rounded-xl overflow-hidden flex-shrink-0 border border-inherit shadow-sm bg-black/10">
              <img
                src={currentAd.imageUrl}
                alt={currentAd.headline}
                className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                onError={(e) => { e.currentTarget.style.display = "none"; }}
              />
            </div>
          ) : (
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-brand-500 to-indigo-500 flex items-center justify-center flex-shrink-0 text-white shadow-md shadow-brand-500/20 group-hover:scale-105 transition-transform">
              <Megaphone className="w-4 h-4" />
            </div>
          )}

          <div className="min-w-0">
            <div className="flex items-center gap-2 mb-0.5 flex-wrap">
              <span className={`text-[9px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full border ${
                isLight
                  ? "bg-brand-100 text-brand-700 border-brand-200"
                  : "bg-brand-500/15 text-brand-400 border-brand-500/30"
              }`}>
                {currentAd.badge || "Sponsored"}
              </span>
              <h4 className={`text-xs sm:text-sm font-black leading-tight truncate ${isLight ? "text-slate-900" : "text-white"}`}>
                {currentAd.headline}
              </h4>
            </div>
            <p className={`text-[11px] leading-tight line-clamp-1 max-w-2xl ${isLight ? "text-slate-600" : "text-gray-400"}`}>
              {currentAd.description}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 self-end sm:self-center">
          <button
            type="button"
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-sm transition-all group-hover:scale-105 ${
              isLight
                ? "bg-brand-600 hover:bg-brand-700 text-white"
                : "bg-brand-600 hover:bg-brand-500 text-white"
            }`}
          >
            <span>{currentAd.ctaText || "Learn More"}</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
