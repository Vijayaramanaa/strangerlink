/**
 * AdPopup — Dynamic Floating Popup Advertisement
 * Features:
 * - Dynamic admin timer control (initial delay, repeat interval, auto-close countdown)
 * - Visual auto-close countdown bar
 * - Ad creative image banner display (like commercial portals)
 * - 100% Real live data from Admin Console
 */
import { useState, useEffect, useCallback, useRef } from "react";
import { X, ExternalLink, Megaphone, Clock } from "lucide-react";
import { API_BASE } from "../config";

export default function AdPopup({ theme = "dark" }) {
  const [visible, setVisible] = useState(false);
  const [liveAds, setLiveAds] = useState([]);
  const [adIndex, setAdIndex] = useState(0);

  // Dynamic Timer Settings State
  const [settings, setSettings] = useState({
    initialDelaySec: 6,
    repeatIntervalSec: 35,
    autoCloseSec: 15,
    enabled: true,
  });

  // Countdown timer state
  const [secondsLeft, setSecondsLeft] = useState(15);
  const autoCloseTimerRef = useRef(null);

  // 1. Fetch Dynamic Ad Settings
  const fetchSettings = useCallback(async () => {
    try {
      const res = await fetch(`${API_BASE}/api/ad-settings?_t=${Date.now()}`);
      if (res.ok) {
        const data = await res.json();
        if (data.settings) {
          setSettings(data.settings);
        }
      }
    } catch {}
  }, []);

  // 2. Fetch Live Admin-posted Ads with cache-busting
  const fetchAds = useCallback(async (providedAds = null) => {
    if (providedAds && Array.isArray(providedAds)) {
      const popups = providedAds.filter((a) => a.type === "popup" || a.type === "both");
      setLiveAds(popups);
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
      const popups = adsList.filter((a) => a.type === "popup" || a.type === "both");
      setLiveAds(popups);
    } catch (err) {
      setLiveAds([]);
    }
  }, []);

  // Listen for socket events and initial loads
  useEffect(() => {
    fetchSettings();
    fetchAds();

    const handleAdUpdateEvent = (e) => {
      const socketAds = e?.detail?.ads;
      fetchAds(socketAds);
    };

    const handleStorageEvent = (e) => {
      if (e.key === "sl_ads_sync") {
        fetchAds();
        fetchSettings();
      }
    };

    window.addEventListener("sl_ads_updated", handleAdUpdateEvent);
    window.addEventListener("storage", handleStorageEvent);

    const interval = setInterval(() => {
      fetchAds();
      fetchSettings();
    }, 10000);

    return () => {
      window.removeEventListener("sl_ads_updated", handleAdUpdateEvent);
      window.removeEventListener("storage", handleStorageEvent);
      clearInterval(interval);
    };
  }, [fetchAds, fetchSettings]);

  // Initial Delay Popup Trigger
  useEffect(() => {
    if (!settings.enabled) return;
    const timer = setTimeout(() => {
      setVisible(true);
    }, (settings.initialDelaySec || 6) * 1000);

    return () => clearTimeout(timer);
  }, [settings.initialDelaySec, settings.enabled]);

  // Periodic Recurring Popup
  useEffect(() => {
    if (!settings.enabled) return;
    const interval = setInterval(() => {
      setAdIndex((prev) => prev + 1);
      setVisible(true);
    }, (settings.repeatIntervalSec || 35) * 1000);

    return () => clearInterval(interval);
  }, [settings.repeatIntervalSec, settings.enabled]);

  // Handle Auto-Close Countdown when popup becomes visible
  useEffect(() => {
    if (!visible) {
      if (autoCloseTimerRef.current) clearInterval(autoCloseTimerRef.current);
      return;
    }

    const autoClose = settings.autoCloseSec;
    if (!autoClose || autoClose <= 0) return;

    setSecondsLeft(autoClose);
    autoCloseTimerRef.current = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          clearInterval(autoCloseTimerRef.current);
          setVisible(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => {
      if (autoCloseTimerRef.current) clearInterval(autoCloseTimerRef.current);
    };
  }, [visible, settings.autoCloseSec]);

  const currentAd = liveAds && liveAds.length > 0 ? (liveAds[adIndex % liveAds.length] || liveAds[0]) : null;

  // Track real impression when popup becomes visible (unconditional hook execution)
  useEffect(() => {
    if (visible && settings.enabled && currentAd?.id) {
      try {
        fetch(`${API_BASE}/api/ads/impression/${currentAd.id}`, { method: "POST" }).catch(() => {});
      } catch {}
    }
  }, [visible, settings.enabled, currentAd?.id]);

  // ALL HOOKS CALLED UNCONDITIONALLY ABOVE. NOW SAFE TO RETURN EARLY.
  if (!settings.enabled || !liveAds || liveAds.length === 0 || !visible || !currentAd) {
    return null;
  }

  const isLight = theme === "light";

  const handleAction = () => {
    if (currentAd && currentAd.id) {
      try {
        fetch(`${API_BASE}/api/ads/click/${currentAd.id}`, { method: "POST" }).catch(() => {});
      } catch {}
    }
    if (currentAd && currentAd.linkUrl) {
      if (currentAd.linkUrl.startsWith("mailto:")) {
        window.location.href = currentAd.linkUrl;
      } else {
        window.open(currentAd.linkUrl, "_blank", "noopener,noreferrer");
      }
    }
    setVisible(false);
  };

  const progressPercent = settings.autoCloseSec > 0
    ? ((secondsLeft / settings.autoCloseSec) * 100)
    : 100;

  return (
    <div
      className="fixed bottom-5 right-5 z-50 max-w-sm w-[92vw] sm:w-full animate-slide-up shadow-2xl"
      role="complementary"
      aria-label="Sponsored Advertisement"
    >
      <div className={`border rounded-3xl p-4 sm:p-5 shadow-2xl relative overflow-hidden backdrop-blur-xl ${
        isLight
          ? "bg-white/95 border-slate-200 text-slate-900 shadow-blue-900/15"
          : "bg-slate-900/95 border-slate-700/80 text-white shadow-black/80"
      }`}>
        {/* Glow backdrop */}
        <div className="absolute top-0 right-0 w-36 h-36 bg-brand-500/10 rounded-full blur-2xl pointer-events-none" />

        {/* High-Contrast Close Button */}
        <button
          onClick={() => setVisible(false)}
          className={`absolute top-3.5 right-3.5 p-1.5 rounded-xl transition-colors z-20 ${
            isLight
              ? "text-slate-400 hover:text-slate-900 bg-slate-100 hover:bg-slate-200"
              : "text-gray-400 hover:text-white bg-slate-800 hover:bg-slate-700"
          }`}
          aria-label="Close advertisement"
          title="Close ad"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Top Badges & Dynamic Auto-Close Timer */}
        <div className="flex items-center justify-between gap-2 mb-2.5 pr-8">
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className={`text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full border ${
              isLight
                ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                : "bg-emerald-500/15 text-emerald-400 border-emerald-500/30"
            }`}>
              {currentAd.badge || "Sponsored Partner"}
            </span>
            <span className="text-[9px] text-gray-400 uppercase tracking-widest font-mono">
              Ad
            </span>
          </div>

          {settings.autoCloseSec > 0 && (
            <div className="flex items-center gap-1 text-[10px] font-mono font-bold text-amber-500">
              <Clock className="w-3 h-3" />
              <span>{secondsLeft}s</span>
            </div>
          )}
        </div>

        {/* Ad Image Creative (like standard sponsor banner ads) */}
        {currentAd.imageUrl && (
          <div className="w-full h-32 rounded-2xl overflow-hidden mb-3 border border-inherit relative group bg-black/10">
            <img
              src={currentAd.imageUrl}
              alt={currentAd.headline}
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
              onError={(e) => { e.currentTarget.style.display = "none"; }}
            />
          </div>
        )}

        {/* Ad Headline & Copy */}
        <div className="flex items-start gap-2.5 mb-3.5">
          {!currentAd.imageUrl && (
            <div className="w-9 h-9 rounded-xl bg-brand-500/15 border border-brand-500/30 flex items-center justify-center flex-shrink-0 text-brand-500 mt-0.5">
              <Megaphone className="w-4 h-4" />
            </div>
          )}
          <div className="min-w-0">
            <h4 className="text-sm font-black leading-snug mb-1 break-words">
              {currentAd.headline}
            </h4>
            <p className={`text-xs leading-relaxed break-words ${isLight ? "text-slate-600" : "text-gray-400"}`}>
              {currentAd.description}
            </p>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-2 pt-1">
          <button
            onClick={handleAction}
            className="flex-1 py-2.5 px-4 rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 shadow-md transition-all active:scale-95 bg-brand-600 hover:bg-brand-500 text-white"
          >
            <span>{currentAd.ctaText || "Claim Deal"}</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => setVisible(false)}
            className={`py-2.5 px-3 rounded-xl text-xs font-semibold border transition-all ${
              isLight
                ? "bg-slate-100 hover:bg-slate-200 border-slate-200 text-slate-600"
                : "bg-slate-800 hover:bg-slate-700 border-slate-700 text-gray-400 hover:text-white"
            }`}
          >
            Close
          </button>
        </div>

        {/* Animated Auto-Close Countdown Progress Bar */}
        {settings.autoCloseSec > 0 && (
          <div className="w-full h-1 bg-slate-200 dark:bg-slate-800 rounded-full mt-3 overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-brand-500 to-amber-500 transition-all duration-1000 ease-linear rounded-full"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        )}
      </div>
    </div>
  );
}
