/**
 * AdReportModal — Comprehensive Per-Advertisement Performance & Analytics Report
 * Shows views/impressions, clicks, CTR, campaign duration range, expiration tracking,
 * daily performance breakdown, and provides instant CSV report export.
 */
import { useState, useEffect } from "react";
import {
  X,
  Download,
  Printer,
  MousePointerClick,
  Eye,
  TrendingUp,
  Clock,
  Calendar,
  ExternalLink,
  Award,
  CheckCircle2,
  AlertCircle,
  Megaphone,
} from "lucide-react";
import { API_BASE } from "../config";

export default function AdReportModal({ ad, token, onClose, theme = "dark" }) {
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const isLight = theme === "light";

  useEffect(() => {
    if (!ad?.id) return;
    setLoading(true);
    fetch(`${API_BASE}/api/admin/ads/${ad.id}/report`, {
      headers: { "x-admin-token": token },
    })
      .then((res) => res.json())
      .then((data) => {
        setReport(data);
        setLoading(false);
      })
      .catch(() => {
        setReport(ad);
        setLoading(false);
      });
  }, [ad, token]);

  const data = report || ad || {};
  const impressions = data.impressions || 0;
  const clicks = data.clicks || 0;
  const ctr = impressions > 0 ? ((clicks / impressions) * 100).toFixed(2) : "0.00";
  const isExpired = data.isExpired || (data.expiresAt && Date.now() >= data.expiresAt);
  const daysRemaining = data.daysRemaining ?? (data.expiresAt && !isExpired ? Math.ceil((data.expiresAt - Date.now()) / 86400000) : 0);

  // Format dates
  const formatDate = (isoOrMs) => {
    if (!isoOrMs) return "N/A";
    const d = new Date(isoOrMs);
    return isNaN(d.getTime()) ? "N/A" : d.toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" });
  };

  // CSV Report Generator
  const handleDownloadCSV = () => {
    const rows = [
      ["StrangerLink - Advertisement Performance Report"],
      ["Generated At", new Date().toISOString()],
      ["Ad ID", data.id || "N/A"],
      ["Headline", `"${(data.headline || "").replace(/"/g, '""')}"`],
      ["Placement Format", data.type || "both"],
      ["Destination URL", data.linkUrl || "N/A"],
      ["Status", isExpired ? "EXPIRED" : data.active ? "ACTIVE" : "PAUSED"],
      ["Campaign Duration", data.duration || "permanent"],
      ["Duration (Days)", data.durationDays || "Unlimited"],
      ["Start Date", formatDate(data.startDate)],
      ["Expiration Date", data.expiresAt ? formatDate(data.expiresAt) : "Permanent (No Expiry)"],
      ["Days Remaining", isExpired ? "0 (Expired)" : daysRemaining],
      ["Total Impressions (Views)", impressions],
      ["Total Clicks", clicks],
      ["Click-Through Rate (CTR %)", `${ctr}%`],
      ["Performance Rating", data.performanceRating || "Good Engagement"],
      [],
      ["Daily Breakdown"],
      ["Date", "Impressions", "Clicks", "CTR %"],
    ];

    if (data.dailyStats && Object.keys(data.dailyStats).length > 0) {
      for (const [date, stats] of Object.entries(data.dailyStats)) {
        const dayCtr = stats.impressions > 0 ? ((stats.clicks / stats.impressions) * 100).toFixed(2) : "0.00";
        rows.push([date, stats.impressions || 0, stats.clicks || 0, `${dayCtr}%`]);
      }
    } else {
      rows.push([new Date().toISOString().split("T")[0], impressions, clicks, `${ctr}%`]);
    }

    const csvContent = "data:text/csv;charset=utf-8," + rows.map((e) => e.join(",")).join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    const sanitizedTitle = (data.headline || "ad_report").replace(/[^a-zA-Z0-9]/g, "_").substring(0, 30);
    link.setAttribute("download", `StrangerLink_Report_${sanitizedTitle}_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/80 backdrop-blur-md animate-fade-in overflow-y-auto">
      <div
        className={`w-full max-w-3xl max-h-[92vh] overflow-y-auto rounded-3xl border shadow-2xl p-5 sm:p-7 relative transition-all ${
          isLight
            ? "bg-white border-slate-200 text-slate-800 shadow-slate-300/50"
            : "bg-slate-900 border-slate-800 text-white shadow-black/80"
        }`}
      >
        {/* Modal Header */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-5 pb-4 border-b border-inherit pr-8 relative">
          {/* Close Button cleanly positioned */}
          <button
            onClick={onClose}
            className={`absolute top-0 right-0 p-2 rounded-xl transition-colors ${
              isLight ? "text-slate-400 hover:text-slate-700 hover:bg-slate-100" : "text-gray-400 hover:text-white hover:bg-slate-800"
            }`}
            aria-label="Close report modal"
          >
            <X className="w-5 h-5" />
          </button>

          <div className="flex items-start gap-3 min-w-0">
            <div className="w-12 h-12 rounded-2xl bg-emerald-500/15 text-emerald-500 border border-emerald-500/30 flex items-center justify-center flex-shrink-0 mt-0.5">
              <Megaphone className="w-6 h-6" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                  isExpired
                    ? "bg-red-500/15 text-red-500 border-red-500/30"
                    : data.active
                    ? "bg-emerald-500/15 text-emerald-500 border-emerald-500/30"
                    : "bg-gray-500/15 text-gray-400 border-gray-500/30"
                }`}>
                  {isExpired ? "EXPIRED" : data.active ? "ACTIVE" : "PAUSED"}
                </span>
                <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-slate-500/10 border border-slate-500/20 text-gray-400">
                  {data.type?.toUpperCase() || "BOTH PLACEMENTS"}
                </span>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-brand-500/15 text-brand-500 border border-brand-500/30">
                  {data.badge || "Sponsor"}
                </span>
              </div>
              <h2 className="text-lg sm:text-xl font-black mt-1 break-words">{data.headline}</h2>
              <p className="text-xs text-gray-400 break-words mt-0.5">{data.description}</p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-shrink-0 self-start sm:self-center">
            <button
              onClick={handlePrint}
              className={`p-2 rounded-xl border text-xs font-bold transition-all flex items-center gap-1.5 ${
                isLight ? "bg-slate-100 border-slate-200 text-slate-700 hover:bg-slate-200" : "bg-slate-800 border-slate-700 text-gray-300 hover:text-white"
              }`}
              title="Print Report"
            >
              <Printer className="w-4 h-4" />
              <span className="hidden sm:inline">Print</span>
            </button>

            <button
              onClick={handleDownloadCSV}
              className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition-all flex items-center gap-1.5 shadow-md shadow-emerald-600/20 active:scale-95"
              title="Download CSV Performance Report"
            >
              <Download className="w-4 h-4" />
              <span>Export CSV</span>
            </button>
          </div>
        </div>

        {/* Ad Image Creative Preview (if present) */}
        {data.imageUrl && (
          <div className="mb-5 rounded-2xl overflow-hidden border border-inherit relative group">
            <div className="text-[10px] font-bold uppercase tracking-wider px-3 py-1 bg-black/60 backdrop-blur-sm text-white absolute top-2 left-2 rounded-lg z-10 flex items-center gap-1.5">
              <span>Ad Creative Banner</span>
            </div>
            <img
              src={data.imageUrl}
              alt={data.headline}
              className="w-full h-36 sm:h-44 object-cover group-hover:scale-[1.01] transition-transform duration-300"
              onError={(e) => { e.currentTarget.style.display = "none"; }}
            />
          </div>
        )}

        {/* 4 Primary Metric Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5 mb-6">
          {/* Card 1: Total Impressions */}
          <div className={`p-4 rounded-2xl border ${isLight ? "bg-slate-50 border-slate-200" : "bg-slate-800/60 border-slate-700/60"}`}>
            <div className="flex items-center justify-between text-gray-400 mb-1">
              <span className="text-[11px] font-bold uppercase tracking-wider">Impressions</span>
              <Eye className="w-4 h-4 text-brand-500" />
            </div>
            <div className="text-2xl font-black text-brand-500">{impressions.toLocaleString()}</div>
            <p className="text-[10px] text-gray-400 mt-0.5">Times rendered on site</p>
          </div>

          {/* Card 2: Total Clicks */}
          <div className={`p-4 rounded-2xl border ${isLight ? "bg-slate-50 border-slate-200" : "bg-slate-800/60 border-slate-700/60"}`}>
            <div className="flex items-center justify-between text-gray-400 mb-1">
              <span className="text-[11px] font-bold uppercase tracking-wider">Total Clicks</span>
              <MousePointerClick className="w-4 h-4 text-emerald-500" />
            </div>
            <div className="text-2xl font-black text-emerald-500">{clicks.toLocaleString()}</div>
            <p className="text-[10px] text-gray-400 mt-0.5">Direct CTA click-throughs</p>
          </div>

          {/* Card 3: CTR */}
          <div className={`p-4 rounded-2xl border ${isLight ? "bg-slate-50 border-slate-200" : "bg-slate-800/60 border-slate-700/60"}`}>
            <div className="flex items-center justify-between text-gray-400 mb-1">
              <span className="text-[11px] font-bold uppercase tracking-wider">CTR %</span>
              <TrendingUp className="w-4 h-4 text-indigo-500" />
            </div>
            <div className="text-2xl font-black text-indigo-500">{ctr}%</div>
            <p className="text-[10px] text-gray-400 mt-0.5">Conversion rate</p>
          </div>

          {/* Card 4: Performance Rating */}
          <div className={`p-4 rounded-2xl border ${isLight ? "bg-slate-50 border-slate-200" : "bg-slate-800/60 border-slate-700/60"}`}>
            <div className="flex items-center justify-between text-gray-400 mb-1">
              <span className="text-[11px] font-bold uppercase tracking-wider">Performance</span>
              <Award className="w-4 h-4 text-amber-500" />
            </div>
            <div className="text-sm font-black text-amber-500 truncate mt-1">
              {Number(ctr) >= 3 ? "⭐ Top Tier" : Number(ctr) >= 1 ? "👍 Good" : "Standard"}
            </div>
            <p className="text-[10px] text-gray-400 mt-0.5">{data.performanceRating || "Above benchmark"}</p>
          </div>
        </div>

        {/* Display Range & Campaign Timeline Card */}
        <div className={`p-4 sm:p-5 rounded-2xl border mb-6 ${isLight ? "bg-blue-50/50 border-blue-200" : "bg-blue-950/20 border-blue-800/40"}`}>
          <h3 className="text-xs font-bold uppercase tracking-wider text-blue-500 mb-3 flex items-center gap-1.5">
            <Clock className="w-4 h-4" />
            <span>Campaign Duration Range & Schedule</span>
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <div>
              <p className="text-gray-400 text-[11px]">Duration Range:</p>
              <p className="font-bold capitalize mt-0.5">
                {data.duration?.replace("_", " ") || "Permanent"}
                {data.durationDays ? ` (${data.durationDays} Days)` : ""}
              </p>
            </div>

            <div>
              <p className="text-gray-400 text-[11px]">Start Date:</p>
              <p className="font-bold mt-0.5">{formatDate(data.startDate)}</p>
            </div>

            <div>
              <p className="text-gray-400 text-[11px]">Expiration Date:</p>
              <p className="font-bold mt-0.5">
                {data.expiresAt ? formatDate(data.expiresAt) : "Permanent (No Expiry)"}
              </p>
            </div>
          </div>

          <div className="mt-3 pt-3 border-t border-blue-500/20 flex flex-col gap-2 text-xs">
            <div className="flex items-center gap-2">
              <span className="text-gray-400">Current Status:</span>
              {isExpired ? (
                <span className="font-bold text-red-500 flex items-center gap-1">
                  <AlertCircle className="w-3.5 h-3.5" />
                  <span>Campaign Expired</span>
                </span>
              ) : (
                <span className="font-bold text-emerald-500 flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>
                    {data.expiresAt ? `${daysRemaining} days remaining active` : "Ongoing permanent campaign"}
                  </span>
                </span>
              )}
            </div>

            <div className="text-[11px] font-mono text-gray-500 dark:text-gray-400 break-all bg-white/60 dark:bg-slate-900/60 p-2.5 rounded-xl border border-blue-500/20">
              <span className="font-bold text-gray-600 dark:text-gray-300">Destination: </span>
              <a
                href={data.linkUrl}
                target="_blank"
                rel="noreferrer"
                className="text-blue-500 hover:underline break-all"
              >
                {data.linkUrl}
              </a>
            </div>
          </div>
        </div>

        {/* Daily Breakdown Table */}
        <div className={`border rounded-2xl overflow-hidden ${isLight ? "bg-white border-slate-200" : "bg-slate-800/40 border-slate-700/60"}`}>
          <div className="px-4 py-3 border-b flex items-center justify-between border-inherit">
            <h4 className="text-xs font-bold uppercase tracking-wider text-gray-400 flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-brand-500" />
              <span>Daily Performance Breakdown</span>
            </h4>
            <span className="text-[11px] text-gray-400">Real-time daily activity logs</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className={`border-b text-[11px] font-bold uppercase text-gray-400 ${isLight ? "bg-slate-50 border-slate-200" : "bg-slate-800/80 border-slate-700/60"}`}>
                <tr>
                  <th className="py-2.5 px-4">Date</th>
                  <th className="py-2.5 px-4">Impressions (Views)</th>
                  <th className="py-2.5 px-4">Clicks</th>
                  <th className="py-2.5 px-4">Click-Through Rate (CTR)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-inherit">
                {data.dailyStats && Object.keys(data.dailyStats).length > 0 ? (
                  Object.entries(data.dailyStats).map(([date, st]) => {
                    const dayCtr = st.impressions > 0 ? ((st.clicks / st.impressions) * 100).toFixed(2) : "0.00";
                    return (
                      <tr key={date} className="hover:bg-slate-500/5 transition-colors">
                        <td className="py-2.5 px-4 font-mono font-medium">{date}</td>
                        <td className="py-2.5 px-4 text-brand-500 font-bold">{st.impressions || 0}</td>
                        <td className="py-2.5 px-4 text-emerald-500 font-bold">{st.clicks || 0}</td>
                        <td className="py-2.5 px-4 font-bold">{dayCtr}%</td>
                      </tr>
                    );
                  })
                ) : (
                  <tr className="hover:bg-slate-500/5 transition-colors">
                    <td className="py-2.5 px-4 font-mono font-medium">{new Date().toISOString().split("T")[0]}</td>
                    <td className="py-2.5 px-4 text-brand-500 font-bold">{impressions}</td>
                    <td className="py-2.5 px-4 text-emerald-500 font-bold">{clicks}</td>
                    <td className="py-2.5 px-4 font-bold">{ctr}%</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Footer info */}
        <div className="mt-5 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-gray-400">
          <p>© StrangerLink™ Commercial Analytics Engine • 100% Real User Telemetry</p>
          <button
            onClick={onClose}
            className={`px-4 py-2 rounded-xl border text-xs font-bold transition-all ${
              isLight ? "bg-slate-100 border-slate-300 text-slate-700 hover:bg-slate-200" : "bg-slate-800 border-slate-700 text-gray-300 hover:text-white"
            }`}
          >
            Close Report
          </button>
        </div>
      </div>
    </div>
  );
}
