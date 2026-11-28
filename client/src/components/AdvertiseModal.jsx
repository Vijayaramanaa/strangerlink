/**
 * AdvertiseModal — Advertising & Custom Development Hub
 * Allows sponsors to book ad space on StrangerLink and clients to request custom web app development.
 * Contact: stangerlink.official@gmail.com
 */
import { useState } from "react";
import { X, Megaphone, Code, Mail, Check, ExternalLink } from "lucide-react";

export default function AdvertiseModal({ onClose, theme = "dark" }) {
  const [copied, setCopied] = useState(false);
  const isLight = theme === "light";
  const email = "stangerlink.official@gmail.com";

  const handleCopyEmail = () => {
    navigator.clipboard.writeText(email);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/80 backdrop-blur-md animate-fade-in">
      <div
        className={`w-full max-w-2xl max-h-[92vh] overflow-y-auto rounded-3xl border shadow-2xl p-5 sm:p-7 relative transition-all ${
          isLight
            ? "bg-white border-slate-200 text-slate-800 shadow-slate-300/50"
            : "bg-slate-900 border-slate-800 text-white shadow-black/80"
        }`}
      >
        {/* Close Button */}
        <button
          onClick={onClose}
          className={`absolute top-4 right-4 p-2 rounded-full transition-colors ${
            isLight
              ? "text-slate-400 hover:text-slate-700 hover:bg-slate-100"
              : "text-gray-400 hover:text-white hover:bg-slate-800"
          }`}
          aria-label="Close advertising options"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Modal Header */}
        <div className="text-center mb-6">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-gradient-to-tr from-brand-500 to-indigo-500 text-white shadow-lg shadow-brand-500/25 mb-3">
            <Megaphone className="w-7 h-7" />
          </div>
          <h2 className="text-xl sm:text-2xl font-black tracking-tight">
            Partner & Advertise with StrangerLink
          </h2>
          <p className={`text-xs sm:text-sm mt-1.5 max-w-md mx-auto ${isLight ? "text-slate-500" : "text-gray-400"}`}>
            Direct advertising on our high-traffic live video portal and custom full-stack web engineering solutions.
          </p>
        </div>

        {/* Two Primary Services Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
          {/* Card 1: Advertise On This Portal */}
          <div
            className={`p-4 sm:p-5 rounded-2xl border flex flex-col justify-between transition-all ${
              isLight
                ? "bg-brand-50/50 border-brand-200 hover:border-brand-400"
                : "bg-gradient-to-b from-brand-950/20 to-slate-900/60 border-brand-500/30 hover:border-brand-500/60"
            }`}
          >
            <div>
              <div className="flex items-center justify-between mb-3">
                <span className="p-2 rounded-xl bg-brand-500/10 text-brand-500 border border-brand-500/20">
                  <Megaphone className="w-5 h-5" />
                </span>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-brand-500 text-white uppercase tracking-wider">
                  Live Traffic
                </span>
              </div>
              <h3 className="font-bold text-base mb-1.5 flex items-center gap-1.5">
                <span>Advertise On This Portal</span>
              </h3>
              <p className={`text-xs leading-relaxed mb-3 ${isLight ? "text-slate-600" : "text-gray-300"}`}>
                Promote your brand, website, or product directly to thousands of active 1-on-1 video chat users daily.
              </p>
              <ul className={`text-[11px] space-y-1.5 mb-4 ${isLight ? "text-slate-500" : "text-gray-400"}`}>
                <li className="flex items-center gap-1.5">
                  <Check className="w-3.5 h-3.5 text-brand-500 flex-shrink-0" />
                  <span>728×90 Top & Bottom Leaderboard Banners</span>
                </li>
                <li className="flex items-center gap-1.5">
                  <Check className="w-3.5 h-3.5 text-brand-500 flex-shrink-0" />
                  <span>High-CTR Floating Interactive Popups</span>
                </li>
                <li className="flex items-center gap-1.5">
                  <Check className="w-3.5 h-3.5 text-brand-500 flex-shrink-0" />
                  <span>Real-time click & impression tracking</span>
                </li>
              </ul>
            </div>

            <a
              href={`mailto:${email}?subject=Advertise%20on%20StrangerLink%20Portal%20Inquiry&body=Hi%2C%0A%0AI%20am%20interested%20in%20advertising%20on%20the%20StrangerLink%20portal.%0A%0ACompany%20%2F%20Brand%20Name%3A%0AWebsite%20URL%3A%0APreferred%20Placement%20(Banner%20%2F%20Popup%20%2F%20Both)%3A%0ACampaign%20Duration%3A%0AEstimated%20Budget%3A%0A%0AThanks!`}
              className="w-full py-2.5 px-3 rounded-xl bg-gradient-to-r from-brand-600 to-indigo-600 hover:from-brand-500 hover:to-indigo-500 text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-md shadow-brand-500/20 transition-all text-center"
            >
              <span>Book Ad Space</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>

          {/* Card 2: Custom Web Application Development */}
          <div
            className={`p-4 sm:p-5 rounded-2xl border flex flex-col justify-between transition-all ${
              isLight
                ? "bg-indigo-50/50 border-indigo-200 hover:border-indigo-400"
                : "bg-gradient-to-b from-indigo-950/20 to-slate-900/60 border-indigo-500/30 hover:border-indigo-500/60"
            }`}
          >
            <div>
              <div className="flex items-center justify-between mb-3">
                <span className="p-2 rounded-xl bg-indigo-500/10 text-indigo-500 border border-indigo-500/20">
                  <Code className="w-5 h-5" />
                </span>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-indigo-500 text-white uppercase tracking-wider">
                  Best Price
                </span>
              </div>
              <h3 className="font-bold text-base mb-1.5 flex items-center gap-1.5">
                <span>Custom Web Development</span>
              </h3>
              <p className={`text-xs leading-relaxed mb-3 ${isLight ? "text-slate-600" : "text-gray-300"}`}>
                Need a custom web app, SaaS platform, or real-time P2P system like StrangerLink built for your business?
              </p>
              <ul className={`text-[11px] space-y-1.5 mb-4 ${isLight ? "text-slate-500" : "text-gray-400"}`}>
                <li className="flex items-center gap-1.5">
                  <Check className="w-3.5 h-3.5 text-indigo-500 flex-shrink-0" />
                  <span>Custom engineering tailored to your requirements</span>
                </li>
                <li className="flex items-center gap-1.5">
                  <Check className="w-3.5 h-3.5 text-indigo-500 flex-shrink-0" />
                  <span>100% Free / $0 hosting architectures available</span>
                </li>
                <li className="flex items-center gap-1.5">
                  <Check className="w-3.5 h-3.5 text-indigo-500 flex-shrink-0" />
                  <span>Fast delivery with clean, production-grade code</span>
                </li>
              </ul>
            </div>

            <a
              href={`mailto:${email}?subject=Custom%20Web%20Application%20Development%20Inquiry&body=Hi%2C%0A%0AI%20would%20like%20to%20develop%20a%20custom%20web%20application.%0A%0AProject%20Overview%3A%0AKey%20Features%20Needed%3A%0ATarget%20Deadline%3A%0AEstimated%20Budget%3A%0A%0AThanks!`}
              className="w-full py-2.5 px-3 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-md shadow-indigo-500/20 transition-all text-center"
            >
              <span>Get Free Quote</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>

        {/* Direct Email Contact Box */}
        <div
          className={`p-4 rounded-2xl border flex flex-col sm:flex-row items-center justify-between gap-3 text-center sm:text-left ${
            isLight ? "bg-slate-50 border-slate-200" : "bg-slate-800/50 border-slate-700/60"
          }`}
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-brand-500/10 text-brand-500 flex items-center justify-center flex-shrink-0 border border-brand-500/20">
              <Mail className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-bold">Direct Official Contact</p>
              <a
                href={`mailto:${email}`}
                className="text-xs font-mono text-brand-500 hover:underline font-bold"
              >
                {email}
              </a>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleCopyEmail}
              className={`px-3 py-1.5 rounded-xl border text-xs font-bold transition-all flex items-center gap-1.5 ${
                copied
                  ? "bg-emerald-500 text-white border-emerald-500"
                  : isLight
                  ? "bg-white border-slate-300 text-slate-700 hover:bg-slate-100"
                  : "bg-slate-800 border-slate-700 text-gray-300 hover:bg-slate-700"
              }`}
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5" />
                  <span>Email Copied!</span>
                </>
              ) : (
                <span>Copy Email</span>
              )}
            </button>
            <a
              href={`mailto:${email}`}
              className="px-3 py-1.5 rounded-xl bg-brand-500 hover:bg-brand-600 text-white text-xs font-bold transition-all"
            >
              Compose Email
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
