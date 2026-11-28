/**
 * PremiumModal — VIP Coming Soon Teaser & Ad-First Support
 * Informs free users that VIP subscription is coming soon,
 * and that the platform is 100% free supported by our sponsor ads.
 */
import { X, Sparkles, Filter, ShieldCheck, Zap, Heart, Bell } from "lucide-react";

export default function PremiumModal({ onClose }) {
  return (
    <div className="modal-overlay z-50 fixed inset-0 bg-black/80 backdrop-blur-md flex items-center justify-center p-4" role="dialog" aria-modal="true">
      <div className="bg-slate-900 border border-slate-800 rounded-3xl max-w-md w-full p-6 shadow-2xl relative animate-slide-up">
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-2 rounded-xl text-gray-400 hover:text-white hover:bg-slate-800 transition-colors"
          aria-label="Close"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Header */}
        <div className="text-center mb-6">
          <div className="w-16 h-16 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center mx-auto mb-3 text-amber-400">
            <Sparkles className="w-8 h-8 animate-pulse" />
          </div>
          <div className="inline-block px-3 py-1 rounded-full bg-amber-500/20 border border-amber-500/30 text-amber-300 text-[10px] font-extrabold uppercase tracking-wider mb-2">
            Coming Soon
          </div>
          <h2 className="text-2xl font-black text-white mb-1">VIP & Gender Filters</h2>
          <p className="text-xs text-gray-400">
            We are preparing our premium tier with gender filters & priority matching.
          </p>
        </div>

        {/* Free Supported Notice */}
        <div className="p-4 rounded-2xl bg-slate-800/60 border border-slate-700/60 mb-5 space-y-2">
          <div className="flex items-center gap-2 text-xs font-bold text-white">
            <Heart className="w-4 h-4 text-rose-400" />
            <span>StrangerLink is 100% Free For All Users</span>
          </div>
          <p className="text-[11px] text-gray-400 leading-relaxed">
            Right now, all video and text matching is completely free and supported by our sponsor banner advertisements. Thank you for supporting our sponsors!
          </p>
        </div>

        {/* Features In Development */}
        <div className="space-y-2 mb-6">
          <p className="text-[11px] font-bold text-gray-400 uppercase tracking-wider">Features In Active Development</p>
          <div className="flex items-center gap-3 p-2.5 rounded-xl bg-slate-800/40 border border-slate-800">
            <Filter className="w-4 h-4 text-brand-400" />
            <span className="text-xs text-gray-300 font-medium">Gender & Country Preference Filters</span>
          </div>
          <div className="flex items-center gap-3 p-2.5 rounded-xl bg-slate-800/40 border border-slate-800">
            <Zap className="w-4 h-4 text-amber-400" />
            <span className="text-xs text-gray-300 font-medium">Zero-Ad Pass (Skip all interstitials)</span>
          </div>
          <div className="flex items-center gap-3 p-2.5 rounded-xl bg-slate-800/40 border border-slate-800">
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
            <span className="text-xs text-gray-300 font-medium">Verified VIP Golden Badge</span>
          </div>
        </div>

        {/* Action Button */}
        <button
          onClick={onClose}
          className="w-full py-3 bg-brand-600 hover:bg-brand-500 text-white font-bold text-xs rounded-xl shadow-lg shadow-brand-600/20 transition-all flex items-center justify-center gap-1.5"
        >
          <Bell className="w-3.5 h-3.5" />
          <span>Got it! Continue Free Video Chat</span>
        </button>
      </div>
    </div>
  );
}
