/**
 * GiftPanel — 100% Free Virtual Coins & Sticker System
 * No paid subscriptions or paid coin packs (subscription mode held for future release).
 * Fully equipped with clear "Back to Chat" and "Cancel" buttons.
 */
import { useState, useEffect } from "react";
import { Coins, Sparkles, X, ArrowLeft, CheckCircle2 } from "lucide-react";

const STICKERS = [
  { id: "wave", emoji: "👋", cost: 5, label: "Wave" },
  { id: "heart", emoji: "❤️", cost: 5, label: "Heart" },
  { id: "fire", emoji: "🔥", cost: 10, label: "Fire" },
  { id: "laugh", emoji: "😂", cost: 5, label: "LOL" },
  { id: "crown", emoji: "👑", cost: 20, label: "Crown" },
  { id: "star", emoji: "⭐", cost: 15, label: "Star" },
  { id: "rocket", emoji: "🚀", cost: 25, label: "Rocket" },
  { id: "gift", emoji: "🎁", cost: 30, label: "Gift" },
];

export default function GiftPanel({ coins, onUpdateCoins, onSendSticker, isConnected }) {
  const [showShop, setShowShop] = useState(false);
  const [recentSend, setRecentSend] = useState(null);
  const [claimedNotice, setClaimedNotice] = useState(false);

  // Close on Escape key
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === "Escape" && showShop) {
        setShowShop(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [showShop]);

  const handleSendSticker = (sticker) => {
    if (!isConnected) return;
    if (coins < sticker.cost) {
      setShowShop(true);
      return;
    }
    onUpdateCoins(-sticker.cost);
    onSendSticker(sticker);
    setRecentSend(sticker.id);
    setTimeout(() => setRecentSend(null), 1500);
  };

  const handleClaimFreeCoins = () => {
    onUpdateCoins(50);
    setClaimedNotice(true);
    setTimeout(() => {
      setClaimedNotice(false);
      setShowShop(false);
    }, 1200);
  };

  return (
    <div className="bg-slate-900/90 dark:bg-slate-900/90 bg-white/90 rounded-2xl border border-slate-800 dark:border-slate-800 border-slate-200 p-3 shadow-md">
      {/* Coin balance & Recharge */}
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-amber-500/20 border border-amber-500/30 flex items-center justify-center">
            <span className="text-sm">🪙</span>
          </div>
          <span className="text-sm font-bold text-amber-500 dark:text-amber-300">{coins} Coins</span>
        </div>
        <button
          onClick={() => setShowShop(true)}
          className="px-2.5 py-1 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/40 text-amber-600 dark:text-amber-300 font-bold text-xs flex items-center gap-1 transition-all active:scale-95"
          title="Refill Free Coins"
        >
          <Sparkles className="w-3.5 h-3.5" />
          <span>+ Free Coins</span>
        </button>
      </div>

      {/* Sticker grid */}
      <div className="grid grid-cols-4 gap-2">
        {STICKERS.map((s) => (
          <button
            key={s.id}
            onClick={() => handleSendSticker(s)}
            disabled={!isConnected}
            title={`${s.label} — ${s.cost} coins`}
            className={`flex flex-col items-center gap-1 p-2 rounded-xl border transition-all ${
              recentSend === s.id
                ? "bg-brand-600/30 border-brand-500/50 scale-110"
                : "bg-slate-800/60 dark:bg-slate-800/60 bg-slate-100 border-slate-700/60 dark:border-slate-700/60 border-slate-200 hover:border-brand-500 hover:scale-105"
            } disabled:opacity-40 disabled:cursor-not-allowed active:scale-95`}
          >
            <span className="text-xl">{s.emoji}</span>
            <span className="text-[10px] text-gray-400 font-semibold">{s.cost}🪙</span>
          </button>
        ))}
      </div>

      {!isConnected && (
        <p className="text-[10px] text-center text-gray-500 mt-2">
          Connect to a stranger to send sticker gifts
        </p>
      )}

      {/* ── Coin Modal (With clear Close and Cancel buttons) ── */}
      {showShop && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4 animate-fade-in"
          onClick={() => setShowShop(false)}
          role="dialog"
          aria-modal="true"
        >
          <div
            className="bg-slate-900 dark:bg-slate-900 bg-white border border-slate-800 dark:border-slate-800 border-slate-200 rounded-3xl max-w-sm w-full p-6 shadow-2xl relative animate-slide-up"
            onClick={(e) => e.stopPropagation()}
          >
            {/* High-Contrast Close Button */}
            <button
              onClick={() => setShowShop(false)}
              className="absolute top-4 right-4 p-2 rounded-xl text-gray-400 hover:text-white dark:hover:text-white hover:text-slate-900 bg-slate-800/80 dark:bg-slate-800/80 bg-slate-100 hover:bg-slate-700 transition-colors"
              aria-label="Close"
              title="Close modal"
            >
              <X className="w-5 h-5" />
            </button>

            {/* Header */}
            <div className="text-center mb-5">
              <div className="w-14 h-14 rounded-2xl bg-amber-500/20 border border-amber-500/40 flex items-center justify-center mx-auto mb-3 text-3xl">
                🪙
              </div>
              <h3 className="text-xl font-black text-slate-900 dark:text-white mb-1">StrangerLink Coins</h3>
              <p className="text-xs text-gray-500 dark:text-gray-400">
                Current balance: <strong className="text-amber-500 dark:text-amber-300 font-bold">{coins} coins</strong>
              </p>
            </div>

            {/* 100% Free Announcement (No paid purchases) */}
            <div className="bg-amber-500/10 border border-amber-500/30 rounded-2xl p-4 mb-5 text-center space-y-1.5">
              <div className="flex items-center justify-center gap-1.5 text-xs font-bold text-amber-500 dark:text-amber-400">
                <Sparkles className="w-4 h-4" />
                <span>100% Free For All Users</span>
              </div>
              <p className="text-[11px] text-gray-600 dark:text-gray-400 leading-relaxed">
                Paid coin packs are on hold and will release later. You can claim free refill coins anytime to send gifts to strangers!
              </p>
            </div>

            {/* Claim Free Coins Button */}
            <button
              onClick={handleClaimFreeCoins}
              className="w-full py-3.5 px-4 rounded-2xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-black text-sm shadow-lg shadow-amber-500/25 transition-all active:scale-95 flex items-center justify-center gap-2 mb-3"
            >
              {claimedNotice ? (
                <>
                  <CheckCircle2 className="w-5 h-5 text-emerald-950" />
                  <span>+50 Coins Added!</span>
                </>
              ) : (
                <>
                  <span>Claim +50 Free Coins</span>
                  <Sparkles className="w-4 h-4" />
                </>
              )}
            </button>

            {/* Back to Chat / Cancel Button */}
            <button
              onClick={() => setShowShop(false)}
              className="w-full py-2.5 px-4 rounded-xl text-xs font-semibold text-gray-500 dark:text-gray-400 hover:text-slate-900 dark:hover:text-white bg-slate-100 dark:bg-slate-800/60 hover:bg-slate-200 dark:hover:bg-slate-800 transition-colors flex items-center justify-center gap-1.5"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to Chat</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
