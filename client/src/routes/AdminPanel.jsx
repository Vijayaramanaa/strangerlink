/**
 * AdminPanel — Dedicated Administration Console (100% Real Live Data)
 * Route: /adminconsole (Secret route, no mock data, password protected)
 *
 * Provides real-time metrics, live socket monitoring, P2P call status,
 * advertisement posting & management, and user moderation.
 */
import { useState, useEffect, useCallback } from "react";
import {
  Users,
  Video,
  Clock,
  ShieldAlert,
  Crown,
  Activity,
  LogOut,
  ArrowLeft,
  RefreshCw,
  PlusCircle,
  Trash2,
  CheckCircle2,
  AlertTriangle,
  Lock,
  Megaphone,
  ExternalLink,
  Sun,
  Moon,
  MousePointerClick,
  PauseCircle,
  PlayCircle,
  Sparkles,
  BarChart2,
  Calendar,
  Download,
  Eye,
  TrendingUp,
  Plus,
  Sliders,
  Image as ImageIcon,
} from "lucide-react";
import Swal from "sweetalert2";

import Logo from "../components/Logo";
import AdReportModal from "../components/AdReportModal";
import { API_BASE } from "../config";

export default function AdminPanel({ onBackToApp, theme = "dark", onToggleTheme }) {
  const [token, setToken] = useState(() => sessionStorage.getItem("sl_admin_token") || "");
  const [passInput, setPassInput] = useState("");
  const [loginError, setLoginError] = useState("");

  const [activeTab, setActiveTab] = useState("overview"); // 'overview' | 'ads' | 'moderation' | 'vips'
  const [stats, setStats] = useState(null);
  const [ads, setAds] = useState([]);
  const [vips, setVips] = useState([]);
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(false);
  const [actionMsg, setActionMsg] = useState("");

  // Post Ad Form State
  const [adHeadline, setAdHeadline] = useState("");
  const [adDescription, setAdDescription] = useState("");
  const [adLinkUrl, setAdLinkUrl] = useState("");
  const [adImageUrl, setAdImageUrl] = useState("");
  const [adCtaText, setAdCtaText] = useState("Visit Site");
  const [adBadge, setAdBadge] = useState("Sponsor");
  const [adType, setAdType] = useState("both"); // 'banner' | 'popup' | 'both'
  const [adDuration, setAdDuration] = useState("1_month"); // '1_day' | '3_days' | '1_week' | '2_weeks' | '1_month' | '3_months' | '6_months' | '1_year' | 'custom' | 'permanent'
  const [adCustomDays, setAdCustomDays] = useState(30);

  // Dynamic Popup Timer Settings State
  const [popupSettings, setPopupSettings] = useState({
    initialDelaySec: 6,
    repeatIntervalSec: 35,
    autoCloseSec: 15,
    enabled: true,
  });
  const [savingSettings, setSavingSettings] = useState(false);

  // Ad Reporting & Extension States
  const [selectedReportAd, setSelectedReportAd] = useState(null);
  const [extendingAdId, setExtendingAdId] = useState(null);
  const [extendingDays, setExtendingDays] = useState(7);

  // Grant VIP form state
  const [grantFp, setGrantFp] = useState("");
  const [grantEmail, setGrantEmail] = useState("");
  const [grantDays, setGrantDays] = useState(30);

  // Manual ban form state
  const [banFp, setBanFp] = useState("");
  const [banHours, setBanHours] = useState(24);
  const [banReason, setBanReason] = useState("Inappropriate video conduct");

  // ── Fetch All Admin Real Data ─────────────────────────────────
  const fetchAllData = useCallback(async (authToken) => {
    const t = authToken || token;
    if (!t) return;
    setLoading(true);
    setActionMsg("");

    try {
      const headers = { "x-admin-token": t };

      const [resStats, resAds, resVips, resReports, resSettings] = await Promise.all([
        fetch(`${API_BASE}/api/admin/stats`, { headers }),
        fetch(`${API_BASE}/api/admin/ads`, { headers }),
        fetch(`${API_BASE}/api/admin/vips`, { headers }),
        fetch(`${API_BASE}/api/admin/reports`, { headers }),
        fetch(`${API_BASE}/api/ad-settings`),
      ]);

      if (resStats.status === 401) {
        setToken("");
        sessionStorage.removeItem("sl_admin_token");
        setLoginError("Session expired or invalid passcode.");
        setLoading(false);
        return;
      }

      const dataStats = await resStats.json();
      const dataAds = await resAds.json();
      const dataVips = await resVips.json();
      const dataReports = await resReports.json();

      setStats(dataStats);
      setAds(dataAds.ads || []);
      setVips(dataVips.vips || []);
      setReports(dataReports.reports || []);

      if (resSettings.ok) {
        const dataSettings = await resSettings.json();
        if (dataSettings.settings) {
          setPopupSettings(dataSettings.settings);
        }
      }
    } catch (err) {
      console.error("Admin fetch error:", err);
      setActionMsg("Could not connect to server at " + API_BASE);
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    if (token) {
      fetchAllData(token);
      const interval = setInterval(() => fetchAllData(token), 5000);
      return () => clearInterval(interval);
    }
  }, [token, fetchAllData]);

  // ── Handle Login ─────────────────────────────────────────────
  const handleLogin = (e) => {
    e.preventDefault();
    if (!passInput) return;
    setToken(passInput);
    sessionStorage.setItem("sl_admin_token", passInput);
    setLoginError("");
    fetchAllData(passInput);
  };

  const handleLogout = () => {
    setToken("");
    sessionStorage.removeItem("sl_admin_token");
  };

  // ── Ad Management Actions ────────────────────────────────────
  const triggerSync = () => {
    try {
      localStorage.setItem("sl_ads_sync", Date.now().toString());
      window.dispatchEvent(new CustomEvent("sl_ads_updated"));
    } catch {}
  };

  // Dynamic Popup Timer Settings Save
  const handleSavePopupSettings = async (e) => {
    e.preventDefault();
    setSavingSettings(true);
    try {
      const res = await fetch(`${API_BASE}/api/admin/ad-settings`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-admin-token": token },
        body: JSON.stringify(popupSettings),
      });
      const data = await res.json();
      if (data.success) {
        triggerSync();
        Swal.fire({
          toast: true,
          position: "top-end",
          icon: "success",
          title: "Popup Timer settings saved!",
          showConfirmButton: false,
          timer: 3000,
          background: isLight ? "#ffffff" : "#0f172a",
          color: isLight ? "#1e293b" : "#f8fafc",
        });
      }
    } catch (err) {
      Swal.fire({
        icon: "error",
        title: "Failed to save timer settings",
        text: err.message,
        background: isLight ? "#ffffff" : "#0f172a",
        color: isLight ? "#1e293b" : "#f8fafc",
      });
    } finally {
      setSavingSettings(false);
    }
  };

  const handlePostAd = async (e) => {
    e.preventDefault();
    if (!adHeadline || !adLinkUrl) return;

    try {
      const daysMap = {
        "1_day": 1,
        "3_days": 3,
        "1_week": 7,
        "2_weeks": 14,
        "1_month": 30,
        "3_months": 90,
        "6_months": 180,
        "1_year": 365,
      };

      const durationDays =
        adDuration === "permanent"
          ? null
          : adDuration === "custom"
          ? Number(adCustomDays) || 30
          : daysMap[adDuration] || 30;

      const res = await fetch(`${API_BASE}/api/admin/ads`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-admin-token": token },
        body: JSON.stringify({
          headline: adHeadline,
          description: adDescription,
          linkUrl: adLinkUrl,
          imageUrl: adImageUrl,
          ctaText: adCtaText,
          badge: adBadge,
          type: adType,
          duration: adDuration,
          durationDays,
        }),
      });

      const data = await res.json();
      if (data.success) {
        Swal.fire({
          toast: true,
          position: "top-end",
          icon: "success",
          title: `Advertisement "${adHeadline}" published live!`,
          showConfirmButton: false,
          timer: 3000,
          background: isLight ? "#ffffff" : "#0f172a",
          color: isLight ? "#1e293b" : "#f8fafc",
        });
        setAdHeadline("");
        setAdDescription("");
        setAdLinkUrl("");
        setAdImageUrl("");
        triggerSync();
        fetchAllData(token);
      } else {
        Swal.fire({
          icon: "error",
          title: "Failed to publish",
          text: data.error || "Failed to post advertisement",
          background: isLight ? "#ffffff" : "#0f172a",
          color: isLight ? "#1e293b" : "#f8fafc",
        });
      }
    } catch (err) {
      Swal.fire({
        icon: "error",
        title: "Error posting ad",
        text: err.message,
        background: isLight ? "#ffffff" : "#0f172a",
        color: isLight ? "#1e293b" : "#f8fafc",
      });
    }
  };

  const handleExtendAd = async (id, days = 7) => {
    try {
      const res = await fetch(`${API_BASE}/api/admin/ads/${id}/extend`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json", "x-admin-token": token },
        body: JSON.stringify({ addDays: Number(days) || 7 }),
      });
      const data = await res.json();
      if (data.success) {
        Swal.fire({
          toast: true,
          position: "top-end",
          icon: "success",
          title: `Campaign extended by ${days} days!`,
          showConfirmButton: false,
          timer: 2500,
          background: isLight ? "#ffffff" : "#0f172a",
          color: isLight ? "#1e293b" : "#f8fafc",
        });
        setExtendingAdId(null);
        triggerSync();
        fetchAllData(token);
      }
    } catch (err) {
      Swal.fire({
        icon: "error",
        title: "Error extending ad",
        text: err.message,
        background: isLight ? "#ffffff" : "#0f172a",
        color: isLight ? "#1e293b" : "#f8fafc",
      });
    }
  };

  const handleExportAllAdsCSV = () => {
    if (!ads || ads.length === 0) return;
    const rows = [
      ["StrangerLink - All Platform Advertisements Report"],
      ["Generated At", new Date().toISOString()],
      [],
      ["ID", "Headline", "Placement", "Status", "Duration", "Days Remaining", "Impressions", "Clicks", "CTR %", "Link URL"],
    ];
    for (const ad of ads) {
      const isExp = ad.isExpired || (ad.expiresAt && Date.now() >= ad.expiresAt);
      const status = isExp ? "EXPIRED" : ad.active ? "ACTIVE" : "PAUSED";
      rows.push([
        ad.id,
        `"${(ad.headline || "").replace(/"/g, '""')}"`,
        ad.type,
        status,
        ad.duration || "permanent",
        ad.daysRemaining ?? "N/A",
        ad.impressions || 0,
        ad.clicks || 0,
        `${ad.ctr || 0}%`,
        `"${(ad.linkUrl || "").replace(/"/g, '""')}"`,
      ]);
    }
    const csvContent = "data:text/csv;charset=utf-8," + rows.map((e) => e.join(",")).join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `StrangerLink_All_Ads_Report_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleToggleAd = async (id) => {
    try {
      const res = await fetch(`${API_BASE}/api/admin/ads/${id}/toggle`, {
        method: "PATCH",
        headers: { "x-admin-token": token },
      });
      const data = await res.json();
      if (data.success) {
        Swal.fire({
          toast: true,
          position: "top-end",
          icon: "info",
          title: `Ad ${data.active ? "activated" : "paused"}`,
          showConfirmButton: false,
          timer: 2000,
          background: isLight ? "#ffffff" : "#0f172a",
          color: isLight ? "#1e293b" : "#f8fafc",
        });
        triggerSync();
        fetchAllData(token);
      }
    } catch (err) {
      Swal.fire({
        icon: "error",
        title: "Error updating ad",
        text: err.message,
        background: isLight ? "#ffffff" : "#0f172a",
        color: isLight ? "#1e293b" : "#f8fafc",
      });
    }
  };

  const handleDeleteAd = async (id) => {
    const result = await Swal.fire({
      title: "Delete Advertisement?",
      text: "Are you sure you want to remove this campaign? This cannot be undone.",
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#ef4444",
      cancelButtonColor: "#64748b",
      confirmButtonText: "Yes, delete ad",
      background: isLight ? "#ffffff" : "#0f172a",
      color: isLight ? "#1e293b" : "#f8fafc",
    });
    if (!result.isConfirmed) return;

    try {
      const res = await fetch(`${API_BASE}/api/admin/ads/${id}`, {
        method: "DELETE",
        headers: { "x-admin-token": token },
      });
      const data = await res.json();
      if (data.success) {
        Swal.fire({
          toast: true,
          position: "top-end",
          icon: "success",
          title: "Advertisement deleted successfully",
          showConfirmButton: false,
          timer: 2500,
          background: isLight ? "#ffffff" : "#0f172a",
          color: isLight ? "#1e293b" : "#f8fafc",
        });
        triggerSync();
        fetchAllData(token);
      }
    } catch (err) {
      Swal.fire({
        icon: "error",
        title: "Error deleting ad",
        text: err.message,
        background: isLight ? "#ffffff" : "#0f172a",
        color: isLight ? "#1e293b" : "#f8fafc",
      });
    }
  };

  // ── Moderation Actions ───────────────────────────────────────
  const handleUnban = async (fp) => {
    try {
      const res = await fetch(`${API_BASE}/api/admin/unban`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-admin-token": token },
        body: JSON.stringify({ fingerprint: fp }),
      });
      const data = await res.json();
      if (data.success) {
        Swal.fire({
          toast: true,
          position: "top-end",
          icon: "success",
          title: `Unbanned fingerprint: ${fp}`,
          showConfirmButton: false,
          timer: 2500,
          background: isLight ? "#ffffff" : "#0f172a",
          color: isLight ? "#1e293b" : "#f8fafc",
        });
        fetchAllData(token);
      }
    } catch (err) {
      Swal.fire({
        icon: "error",
        title: "Failed to unban",
        text: err.message,
        background: isLight ? "#ffffff" : "#0f172a",
        color: isLight ? "#1e293b" : "#f8fafc",
      });
    }
  };

  const handleManualBan = async (e) => {
    e.preventDefault();
    if (!banFp) return;
    try {
      const res = await fetch(`${API_BASE}/api/admin/ban`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-admin-token": token },
        body: JSON.stringify({ fingerprint: banFp, hours: banHours, reason: banReason }),
      });
      const data = await res.json();
      if (data.success) {
        Swal.fire({
          toast: true,
          position: "top-end",
          icon: "warning",
          title: `User ${banFp} banned for ${banHours} hours`,
          showConfirmButton: false,
          timer: 3000,
          background: isLight ? "#ffffff" : "#0f172a",
          color: isLight ? "#1e293b" : "#f8fafc",
        });
        setBanFp("");
        fetchAllData(token);
      }
    } catch (err) {
      Swal.fire({
        icon: "error",
        title: "Failed to ban",
        text: err.message,
        background: isLight ? "#ffffff" : "#0f172a",
        color: isLight ? "#1e293b" : "#f8fafc",
      });
    }
  };

  // ── VIP Actions ──────────────────────────────────────────────
  const handleGrantVIP = async (e) => {
    e.preventDefault();
    if (!grantFp) return;
    try {
      const res = await fetch(`${API_BASE}/api/admin/grant-vip`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-admin-token": token },
        body: JSON.stringify({ fingerprint: grantFp, email: grantEmail, days: grantDays }),
      });
      const data = await res.json();
      if (data.success) {
        Swal.fire({
          toast: true,
          position: "top-end",
          icon: "success",
          title: `VIP granted to ${grantFp} for ${grantDays} days!`,
          showConfirmButton: false,
          timer: 3000,
          background: isLight ? "#ffffff" : "#0f172a",
          color: isLight ? "#1e293b" : "#f8fafc",
        });
        setGrantFp("");
        setGrantEmail("");
        fetchAllData(token);
      }
    } catch (err) {
      Swal.fire({
        icon: "error",
        title: "Failed to grant VIP",
        text: err.message,
        background: isLight ? "#ffffff" : "#0f172a",
        color: isLight ? "#1e293b" : "#f8fafc",
      });
    }
  };

  const handleRevokeVIP = async (fp) => {
    const result = await Swal.fire({
      title: "Revoke VIP Status?",
      text: `Are you sure you want to revoke VIP pass for user ${fp}?`,
      icon: "question",
      showCancelButton: true,
      confirmButtonColor: "#ef4444",
      cancelButtonColor: "#64748b",
      confirmButtonText: "Yes, revoke VIP",
      background: isLight ? "#ffffff" : "#0f172a",
      color: isLight ? "#1e293b" : "#f8fafc",
    });
    if (!result.isConfirmed) return;

    try {
      const res = await fetch(`${API_BASE}/api/admin/revoke-vip`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-admin-token": token },
        body: JSON.stringify({ fingerprint: fp }),
      });
      const data = await res.json();
      if (data.success) {
        Swal.fire({
          toast: true,
          position: "top-end",
          icon: "success",
          title: `VIP revoked for ${fp}`,
          showConfirmButton: false,
          timer: 2500,
          background: isLight ? "#ffffff" : "#0f172a",
          color: isLight ? "#1e293b" : "#f8fafc",
        });
        fetchAllData(token);
      }
    } catch (err) {
      Swal.fire({
        icon: "error",
        title: "Failed to revoke VIP",
        text: err.message,
        background: isLight ? "#ffffff" : "#0f172a",
        color: isLight ? "#1e293b" : "#f8fafc",
      });
    }
  };

  const isLight = theme === "light";

  // ── Login Gate (Zero Password Leak in UI) ────────────────────
  if (!token) {
    return (
      <div className={`min-h-screen flex items-center justify-center p-4 transition-colors ${
        isLight ? "bg-slate-100 text-slate-900" : "bg-slate-950 text-white"
      }`}>
        <div className={`max-w-md w-full border rounded-3xl p-8 shadow-2xl relative ${
          isLight ? "bg-white border-slate-200" : "bg-slate-900 border-slate-800"
        }`}>
          {/* Theme toggle in top right */}
          <div className="absolute top-4 right-4">
            <button
              onClick={onToggleTheme}
              className={`p-2 rounded-xl border transition-colors ${
                isLight ? "bg-slate-100 border-slate-200 text-slate-700" : "bg-slate-800 border-slate-700 text-amber-400"
              }`}
              title="Toggle Theme"
            >
              {isLight ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
            </button>
          </div>

          <div className="flex justify-center mb-6">
            <Logo size={46} showText={true} />
          </div>

          <div className="w-12 h-12 rounded-2xl bg-brand-500/10 border border-brand-500/20 flex items-center justify-center mx-auto mb-4 text-brand-500">
            <Lock className="w-6 h-6" />
          </div>

          <h2 className="text-xl font-black text-center mb-1">Administrative Console</h2>
          <p className="text-xs text-gray-400 text-center mb-6">
            Access real-time platform metrics, live sessions, and the advertisement engine.
          </p>

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-gray-400 mb-1.5">
                Admin Passcode
              </label>
              <input
                type="password"
                value={passInput}
                onChange={(e) => setPassInput(e.target.value)}
                placeholder="Enter administrative passcode"
                className={`w-full border rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-brand-500 transition-colors ${
                  isLight ? "bg-slate-50 border-slate-300 text-slate-900" : "bg-slate-800 border-slate-700 text-white"
                }`}
                autoFocus
              />
            </div>

            {loginError && (
              <p className="text-xs text-red-500 bg-red-500/10 border border-red-500/20 p-2.5 rounded-xl text-center">
                {loginError}
              </p>
            )}

            <button
              type="submit"
              className="w-full py-3 bg-brand-600 hover:bg-brand-500 text-white font-bold text-sm rounded-xl transition-all shadow-lg shadow-brand-600/20 active:scale-98"
            >
              Authenticate & Enter
            </button>

            <button
              type="button"
              onClick={onBackToApp}
              className="w-full py-2.5 text-xs text-gray-400 hover:text-gray-200 flex items-center justify-center gap-1.5 transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Return to Public StrangerLink (/strangelink)</span>
            </button>
          </form>
        </div>
      </div>
    );
  }

  // ── Authenticated Admin Console ──────────────────────────────
  return (
    <div className={`min-h-screen flex flex-col font-sans transition-colors ${
      isLight ? "bg-slate-50 text-slate-900" : "bg-slate-950 text-gray-100"
    }`}>
      {/* Top Navbar */}
      <header className={`border-b sticky top-0 z-40 backdrop-blur-md ${
        isLight ? "bg-white/95 border-slate-200" : "bg-slate-900/90 border-slate-800"
      }`}>
        <div className="max-w-7xl mx-auto px-4 py-3 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              onClick={onBackToApp}
              className={`p-2 rounded-xl border transition-all ${
                isLight ? "bg-slate-100 border-slate-200 text-slate-700 hover:bg-slate-200" : "bg-slate-800 border-slate-700 text-gray-300 hover:text-white"
              }`}
              title="Return to Public StrangerLink (/strangelink)"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>

            <Logo size={36} showText={true} />

            <span className="hidden sm:inline text-[10px] font-bold uppercase tracking-wider bg-brand-500/15 text-brand-500 border border-brand-500/30 px-2 py-0.5 rounded-full">
              Admin Hub
            </span>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            {/* Theme Toggle Button */}
            <button
              onClick={onToggleTheme}
              className={`p-2 rounded-xl border transition-all flex items-center gap-1.5 text-xs font-semibold ${
                isLight
                  ? "bg-slate-100 border-slate-200 text-slate-700 hover:bg-slate-200"
                  : "bg-slate-800 border-slate-700 text-amber-400 hover:bg-slate-700"
              }`}
              title={`Switch to ${isLight ? "Dark" : "Light"} mode`}
            >
              {isLight ? <Moon className="w-4 h-4 text-indigo-600" /> : <Sun className="w-4 h-4 text-amber-400" />}
              <span className="hidden md:inline">{isLight ? "Dark" : "Light"}</span>
            </button>

            <button
              onClick={() => fetchAllData(token)}
              disabled={loading}
              className={`flex items-center gap-1.5 text-xs border px-3 py-1.5 rounded-xl transition-all ${
                isLight ? "bg-slate-100 border-slate-200 text-slate-700 hover:bg-slate-200" : "bg-slate-800 border-slate-700 text-gray-300 hover:text-white"
              }`}
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin text-brand-500" : ""}`} />
              <span className="hidden sm:inline">Refresh</span>
            </button>

            <button
              onClick={handleLogout}
              className="flex items-center gap-1.5 text-xs bg-red-500/10 hover:bg-red-500/20 border border-red-500/30 text-red-500 px-3 py-1.5 rounded-xl transition-all font-semibold"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Exit</span>
            </button>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className={`max-w-7xl mx-auto px-4 flex items-center gap-2 overflow-x-auto border-t pt-1 ${
          isLight ? "border-slate-100" : "border-slate-800/60"
        }`}>
          <button
            onClick={() => setActiveTab("overview")}
            className={`px-4 py-2.5 text-xs font-bold rounded-t-xl transition-all flex items-center gap-2 border-b-2 ${
              activeTab === "overview"
                ? "border-brand-500 text-brand-500 " + (isLight ? "bg-slate-100" : "bg-slate-800/80")
                : "border-transparent text-gray-400 hover:text-gray-200"
            }`}
          >
            <Activity className="w-4 h-4" />
            <span>Overview & Live Telemetry</span>
          </button>

          <button
            onClick={() => setActiveTab("ads")}
            className={`px-4 py-2.5 text-xs font-bold rounded-t-xl transition-all flex items-center gap-2 border-b-2 ${
              activeTab === "ads"
                ? "border-emerald-500 text-emerald-500 " + (isLight ? "bg-slate-100" : "bg-slate-800/80")
                : "border-transparent text-gray-400 hover:text-gray-200"
            }`}
          >
            <Megaphone className="w-4 h-4" />
            <span>Post Advertisements ({ads.length})</span>
          </button>

          <button
            onClick={() => setActiveTab("moderation")}
            className={`px-4 py-2.5 text-xs font-bold rounded-t-xl transition-all flex items-center gap-2 border-b-2 ${
              activeTab === "moderation"
                ? "border-red-500 text-red-500 " + (isLight ? "bg-slate-100" : "bg-slate-800/80")
                : "border-transparent text-gray-400 hover:text-gray-200"
            }`}
          >
            <ShieldAlert className="w-4 h-4" />
            <span>Moderation & Bans ({reports.length})</span>
          </button>

          <button
            onClick={() => setActiveTab("vips")}
            className={`px-4 py-2.5 text-xs font-bold rounded-t-xl transition-all flex items-center gap-2 border-b-2 ${
              activeTab === "vips"
                ? "border-amber-500 text-amber-500 " + (isLight ? "bg-slate-100" : "bg-slate-800/80")
                : "border-transparent text-gray-400 hover:text-gray-200"
            }`}
          >
            <Crown className="w-4 h-4" />
            <span>VIP Access ({vips.length})</span>
          </button>
        </div>
      </header>

      {/* Action Notification */}
      {actionMsg && (
        <div className={`border-b px-4 py-2 text-xs text-center font-bold animate-fade-in ${
          isLight ? "bg-amber-50 border-amber-200 text-amber-800" : "bg-amber-500/10 border-amber-500/20 text-amber-300"
        }`}>
          {actionMsg}
        </div>
      )}

      {/* Main Container */}
      <main className="max-w-7xl mx-auto w-full px-4 py-6 flex-1 space-y-6">
        {/* ── TAB 1: REAL OVERVIEW & TELEMETRY ── */}
        {activeTab === "overview" && (
          <div className="space-y-6">
            {/* Live Metrics Grid (100% Real Socket / Call Data) */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {/* Online Users */}
              <div className={`border rounded-2xl p-4 shadow-sm ${
                isLight ? "bg-white border-slate-200" : "bg-slate-900 border-slate-800"
              }`}>
                <div className="flex items-center justify-between text-gray-400 mb-2">
                  <span className="text-xs font-bold uppercase tracking-wider">Live Online</span>
                  <Activity className="w-4 h-4 text-emerald-500" />
                </div>
                <div className="text-3xl font-black text-emerald-500 flex items-center gap-2">
                  <span>{stats?.activeOnline || 0}</span>
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
                </div>
                <p className="text-[11px] text-gray-400 mt-1">Real connected browser sockets</p>
              </div>

              {/* Active P2P Calls */}
              <div className={`border rounded-2xl p-4 shadow-sm ${
                isLight ? "bg-white border-slate-200" : "bg-slate-900 border-slate-800"
              }`}>
                <div className="flex items-center justify-between text-gray-400 mb-2">
                  <span className="text-xs font-bold uppercase tracking-wider">Active Calls</span>
                  <Video className="w-4 h-4 text-indigo-500" />
                </div>
                <div className="text-3xl font-black text-indigo-500">
                  {stats?.activeCalls || 0}
                </div>
                <p className="text-[11px] text-gray-400 mt-1">Direct WebRTC P2P sessions</p>
              </div>

              {/* Waiting Queue */}
              <div className={`border rounded-2xl p-4 shadow-sm ${
                isLight ? "bg-white border-slate-200" : "bg-slate-900 border-slate-800"
              }`}>
                <div className="flex items-center justify-between text-gray-400 mb-2">
                  <span className="text-xs font-bold uppercase tracking-wider">In Queue</span>
                  <Clock className="w-4 h-4 text-amber-500" />
                </div>
                <div className="text-3xl font-black text-amber-500">
                  {stats?.queueCount || 0}
                </div>
                <p className="text-[11px] text-gray-400 mt-1">Awaiting stranger pairing</p>
              </div>

              {/* Total Lifetime Visitors */}
              <div className={`border rounded-2xl p-4 shadow-sm ${
                isLight ? "bg-white border-slate-200" : "bg-slate-900 border-slate-800"
              }`}>
                <div className="flex items-center justify-between text-gray-400 mb-2">
                  <span className="text-xs font-bold uppercase tracking-wider">Visitors</span>
                  <Users className="w-4 h-4 text-brand-500" />
                </div>
                <div className="text-3xl font-black">
                  {stats?.totalVisitors || 0}
                </div>
                <p className="text-[11px] text-gray-400 mt-1">Real visitor connection count</p>
              </div>
            </div>

            {/* Performance, Ad Metrics & Resource Monitoring */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {/* Ad Monetization Performance */}
              <div className={`border rounded-2xl p-5 space-y-3 ${
                isLight ? "bg-white border-slate-200" : "bg-slate-900 border-slate-800"
              }`}>
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-black uppercase tracking-wider text-emerald-500 flex items-center gap-1.5">
                    <Megaphone className="w-4 h-4" />
                    <span>Ad Monetization Hub</span>
                  </h3>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-500 border border-emerald-500/20">
                    Live
                  </span>
                </div>
                <div className="flex justify-between items-center text-sm">
                  <span className="text-gray-400">Active Advertisements:</span>
                  <span className="font-bold">{stats?.activeAdsCount || 0} of {stats?.totalAds || 0}</span>
                </div>
                <div className="flex justify-between items-center text-sm">
                  <span className="text-gray-400">Total Ad Clicks:</span>
                  <span className="font-bold text-emerald-500 text-base">{stats?.totalAdClicks || 0} clicks</span>
                </div>
                <p className="text-[11px] text-gray-400 leading-relaxed">
                  Ads post directly to the public /strangelink view as banners and floating popups.
                </p>
              </div>

              {/* Free Tier Server Memory */}
              <div className={`border rounded-2xl p-5 space-y-3 ${
                isLight ? "bg-white border-slate-200" : "bg-slate-900 border-slate-800"
              }`}>
                <h3 className="text-xs font-black uppercase tracking-wider text-gray-400">
                  Node.js Memory Usage
                </h3>
                <div className="flex justify-between items-center text-sm">
                  <span className="text-gray-400">RAM Heap:</span>
                  <span className="font-mono font-bold text-emerald-500">{stats?.memoryMB || "—"} MB</span>
                </div>
                <div className="flex justify-between items-center text-sm">
                  <span className="text-gray-400">Free Tier Limit:</span>
                  <span className="font-mono text-gray-400">512 MB</span>
                </div>
                <div className={`w-full rounded-full h-2 overflow-hidden ${isLight ? "bg-slate-100" : "bg-slate-800"}`}>
                  <div
                    className="bg-emerald-500 h-full rounded-full"
                    style={{ width: `${Math.min(100, ((stats?.memoryMB || 12) / 512) * 100)}%` }}
                  />
                </div>
                <p className="text-[11px] text-gray-400">
                  Zero video relay cost. Audio & video stream pure peer-to-peer!
                </p>
              </div>

              {/* Uptime & Health */}
              <div className={`border rounded-2xl p-5 space-y-3 ${
                isLight ? "bg-white border-slate-200" : "bg-slate-900 border-slate-800"
              }`}>
                <h3 className="text-xs font-black uppercase tracking-wider text-gray-400">
                  Server Uptime
                </h3>
                <div className="flex justify-between items-center text-sm">
                  <span className="text-gray-400">Heartbeat:</span>
                  <span className="text-emerald-500 font-bold flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-emerald-500" />
                    Healthy & Operational
                  </span>
                </div>
                <div className="flex justify-between items-center text-sm">
                  <span className="text-gray-400">Uptime:</span>
                  <span className="font-mono font-bold">
                    {Math.floor((stats?.uptimeSeconds || 0) / 60)} minutes ({stats?.uptimeSeconds || 0}s)
                  </span>
                </div>
                <p className="text-[11px] text-gray-400">
                  WebSocket signaling engine running on Node.js port 3001.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* ── TAB 2: ADVERTISEMENT POSTING & MANAGEMENT ── */}
        {activeTab === "ads" && (
          <div className="space-y-6">
            {/* Dynamic Popup Timer Controls */}
            <div className={`border rounded-2xl p-5 shadow-sm ${
              isLight ? "bg-white border-slate-200" : "bg-slate-900 border-slate-800"
            }`}>
              <div className="flex items-center justify-between mb-3 flex-wrap gap-2">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-xl bg-blue-500/15 border border-blue-500/30 flex items-center justify-center text-blue-500">
                    <Sliders className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-sm font-black">Popup Timer & Frequency Controls</h3>
                    <p className="text-[11px] text-gray-400">
                      Dynamically configure when and how often advertisement popups trigger on the live website.
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-gray-400">Popups Active:</span>
                  <button
                    type="button"
                    onClick={() => setPopupSettings((prev) => ({ ...prev, enabled: !prev.enabled }))}
                    className={`px-3 py-1 rounded-xl text-xs font-bold border transition-all ${
                      popupSettings.enabled
                        ? "bg-emerald-500/15 text-emerald-500 border-emerald-500/30"
                        : "bg-red-500/15 text-red-500 border-red-500/30"
                    }`}
                  >
                    {popupSettings.enabled ? "Enabled" : "Disabled"}
                  </button>
                </div>
              </div>

              <form onSubmit={handleSavePopupSettings} className="grid grid-cols-1 sm:grid-cols-4 gap-3.5 pt-2">
                <div>
                  <label className="block text-[11px] font-bold text-gray-400 mb-1">
                    Initial Delay (Seconds)
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="300"
                    value={popupSettings.initialDelaySec}
                    onChange={(e) => setPopupSettings((prev) => ({ ...prev, initialDelaySec: Number(e.target.value) || 1 }))}
                    className={`w-full border rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-blue-500 transition-colors ${
                      isLight ? "bg-slate-50 border-slate-300 text-slate-900" : "bg-slate-800 border-slate-700 text-white"
                    }`}
                    required
                  />
                  <p className="text-[10px] text-gray-400 mt-1">Seconds before 1st popup appears</p>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-gray-400 mb-1">
                    Repeat Interval (Seconds)
                  </label>
                  <input
                    type="number"
                    min="5"
                    max="600"
                    value={popupSettings.repeatIntervalSec}
                    onChange={(e) => setPopupSettings((prev) => ({ ...prev, repeatIntervalSec: Number(e.target.value) || 5 }))}
                    className={`w-full border rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-blue-500 transition-colors ${
                      isLight ? "bg-slate-50 border-slate-300 text-slate-900" : "bg-slate-800 border-slate-700 text-white"
                    }`}
                    required
                  />
                  <p className="text-[10px] text-gray-400 mt-1">Time between recurring popups</p>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-gray-400 mb-1">
                    Auto-Close Timer (Seconds)
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="60"
                    value={popupSettings.autoCloseSec}
                    onChange={(e) => setPopupSettings((prev) => ({ ...prev, autoCloseSec: Number(e.target.value) || 0 }))}
                    className={`w-full border rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-blue-500 transition-colors ${
                      isLight ? "bg-slate-50 border-slate-300 text-slate-900" : "bg-slate-800 border-slate-700 text-white"
                    }`}
                    required
                  />
                  <p className="text-[10px] text-gray-400 mt-1">0 = stays until user closes</p>
                </div>

                <div className="flex items-end">
                  <button
                    type="submit"
                    disabled={savingSettings}
                    className="w-full py-2 bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs rounded-xl shadow-md transition-all active:scale-95 disabled:opacity-50"
                  >
                    {savingSettings ? "Saving..." : "Save Timer Settings"}
                  </button>
                </div>
              </form>
            </div>

            {/* Post New Advertisement Form */}
            <div className={`border rounded-2xl p-5 shadow-sm ${
              isLight ? "bg-white border-slate-200" : "bg-slate-900 border-slate-800"
            }`}>
              <div className="flex items-center gap-2 mb-3">
                <div className="w-8 h-8 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-500">
                  <PlusCircle className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-black">Post New Advertisement</h3>
                  <p className="text-[11px] text-gray-400">
                    Create sponsor ads with optional image banners that immediately display on the public /strangelink view.
                  </p>
                </div>
              </div>

              <form onSubmit={handlePostAd} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
                <div>
                  <label className="block text-[11px] font-bold text-gray-400 mb-1">
                    Headline / Brand Name *
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. CyberShield VPN, Apex Audio"
                    value={adHeadline}
                    onChange={(e) => setAdHeadline(e.target.value)}
                    className={`w-full border rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-emerald-500 transition-colors ${
                      isLight ? "bg-slate-50 border-slate-300 text-slate-900" : "bg-slate-800 border-slate-700 text-white"
                    }`}
                    required
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-gray-400 mb-1">
                    Destination URL *
                  </label>
                  <input
                    type="url"
                    placeholder="https://example.com/deal"
                    value={adLinkUrl}
                    onChange={(e) => setAdLinkUrl(e.target.value)}
                    className={`w-full border rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-emerald-500 transition-colors ${
                      isLight ? "bg-slate-50 border-slate-300 text-slate-900" : "bg-slate-800 border-slate-700 text-white"
                    }`}
                    required
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-gray-400 mb-1 flex items-center gap-1">
                    <ImageIcon className="w-3.5 h-3.5 text-brand-500" />
                    <span>Banner / Creative Image URL</span>
                  </label>
                  <input
                    type="url"
                    placeholder="https://example.com/banner.jpg"
                    value={adImageUrl}
                    onChange={(e) => setAdImageUrl(e.target.value)}
                    className={`w-full border rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-emerald-500 transition-colors ${
                      isLight ? "bg-slate-50 border-slate-300 text-slate-900" : "bg-slate-800 border-slate-700 text-white"
                    }`}
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-gray-400 mb-1">
                    Call To Action Button Text
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Claim 70% Off, Visit Website"
                    value={adCtaText}
                    onChange={(e) => setAdCtaText(e.target.value)}
                    className={`w-full border rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-emerald-500 transition-colors ${
                      isLight ? "bg-slate-50 border-slate-300 text-slate-900" : "bg-slate-800 border-slate-700 text-white"
                    }`}
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-gray-400 mb-1">
                    Badge / Tag
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Sponsor, Partner, Special Offer"
                    value={adBadge}
                    onChange={(e) => setAdBadge(e.target.value)}
                    className={`w-full border rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-emerald-500 transition-colors ${
                      isLight ? "bg-slate-50 border-slate-300 text-slate-900" : "bg-slate-800 border-slate-700 text-white"
                    }`}
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-gray-400 mb-1">
                    Placement Format
                  </label>
                  <select
                    value={adType}
                    onChange={(e) => setAdType(e.target.value)}
                    className={`w-full border rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-emerald-500 transition-colors ${
                      isLight ? "bg-slate-50 border-slate-300 text-slate-900" : "bg-slate-800 border-slate-700 text-white"
                    }`}
                  >
                    <option value="both">Both Top Banner & Floating Popup</option>
                    <option value="banner">Header Leaderboard Banner Only</option>
                    <option value="popup">Floating Page Popup Only</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-gray-400 mb-1">
                    Campaign Display Range / Duration *
                  </label>
                  <select
                    value={adDuration}
                    onChange={(e) => setAdDuration(e.target.value)}
                    className={`w-full border rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-emerald-500 transition-colors ${
                      isLight ? "bg-slate-50 border-slate-300 text-slate-900" : "bg-slate-800 border-slate-700 text-white"
                    }`}
                  >
                    <option value="1_day">1 Day (24 Hours)</option>
                    <option value="3_days">3 Days</option>
                    <option value="1_week">1 Week (7 Days)</option>
                    <option value="2_weeks">2 Weeks (14 Days)</option>
                    <option value="1_month">1 Month (30 Days) - Recommended</option>
                    <option value="3_months">3 Months (90 Days)</option>
                    <option value="6_months">6 Months (180 Days)</option>
                    <option value="1_year">1 Year (365 Days)</option>
                    <option value="custom">Custom Days...</option>
                    <option value="permanent">Permanent / Unlimited (No Expiry)</option>
                  </select>
                </div>

                {adDuration === "custom" && (
                  <div>
                    <label className="block text-[11px] font-bold text-gray-400 mb-1">
                      Custom Duration (Days) *
                    </label>
                    <input
                      type="number"
                      min="1"
                      max="1000"
                      value={adCustomDays}
                      onChange={(e) => setAdCustomDays(Math.max(1, parseInt(e.target.value) || 1))}
                      className={`w-full border rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-emerald-500 transition-colors ${
                        isLight ? "bg-slate-50 border-slate-300 text-slate-900" : "bg-slate-800 border-slate-700 text-white"
                      }`}
                    />
                  </div>
                )}

                <div className={adDuration === "custom" ? "md:col-span-2 lg:col-span-2" : "md:col-span-2 lg:col-span-2"}>
                  <label className="block text-[11px] font-bold text-gray-400 mb-1">
                    Short Description
                  </label>
                  <input
                    type="text"
                    placeholder="Brief description or discount offer"
                    value={adDescription}
                    onChange={(e) => setAdDescription(e.target.value)}
                    className={`w-full border rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-emerald-500 transition-colors ${
                      isLight ? "bg-slate-50 border-slate-300 text-slate-900" : "bg-slate-800 border-slate-700 text-white"
                    }`}
                  />
                </div>

                {/* Live Image Preview Banner */}
                {adImageUrl && (
                  <div className="md:col-span-2 lg:col-span-3 p-3 rounded-xl border border-dashed border-emerald-500/40 bg-emerald-500/5 flex items-center gap-3">
                    <img
                      src={adImageUrl}
                      alt="Creative Preview"
                      className="w-24 h-14 object-cover rounded-lg border border-inherit shadow-sm bg-black/10"
                      onError={(e) => { e.currentTarget.style.display = "none"; }}
                    />
                    <div>
                      <p className="text-xs font-bold text-emerald-500">Live Image Creative Preview</p>
                      <p className="text-[10px] text-gray-400">
                        This visual ad creative will appear prominently on user banners, popups, and the CSV/modal analytics report.
                      </p>
                    </div>
                  </div>
                )}

                <div className="md:col-span-2 lg:col-span-3 flex justify-end pt-2">
                  <button
                    type="submit"
                    className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-xl shadow-lg shadow-emerald-600/20 transition-all flex items-center gap-1.5 active:scale-95"
                  >
                    <Megaphone className="w-4 h-4" />
                    <span>Publish Advertisement Live</span>
                  </button>
                </div>
              </form>
            </div>

            {/* List of Live Advertisements */}
            <div className={`border rounded-2xl overflow-hidden shadow-sm ${
              isLight ? "bg-white border-slate-200" : "bg-slate-900 border-slate-800"
            }`}>
              <div className="px-5 py-4 border-b flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 border-inherit">
                <div>
                  <h3 className="text-sm font-black">Active Platform Advertisements</h3>
                  <p className="text-[11px] text-gray-400">
                    Manage all sponsor campaigns and view real-time per-advertisement analytics.
                  </p>
                </div>
                <div className="flex items-center gap-2.5">
                  <button
                    onClick={handleExportAllAdsCSV}
                    disabled={ads.length === 0}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-bold transition-all bg-emerald-500/10 border-emerald-500/30 text-emerald-500 hover:bg-emerald-500/20 disabled:opacity-50"
                    title="Export all ads performance to CSV file"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Export All (CSV)</span>
                  </button>
                  <span className="text-xs font-bold text-gray-400">{ads.length} total ads</span>
                </div>
              </div>

              {ads.length === 0 ? (
                <div className="p-8 text-center text-gray-400 text-xs">
                  No advertisements created yet. Use the form above to post your first ad!
                </div>
              ) : (
                <div className="divide-y divide-inherit">
                  {ads.map((ad) => (
                    <div key={ad.id} className="p-4 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-3">
                      <div className="flex items-start gap-3 min-w-0 max-w-2xl">
                        {ad.imageUrl && (
                          <div className="w-16 h-12 rounded-xl overflow-hidden flex-shrink-0 border border-inherit shadow-sm bg-black/10 mt-0.5">
                            <img
                              src={ad.imageUrl}
                              alt={ad.headline}
                              className="w-full h-full object-cover"
                              onError={(e) => { e.currentTarget.style.display = "none"; }}
                            />
                          </div>
                        )}
                        <div className="space-y-1.5 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            {/* Active / Paused / Expired Badge */}
                            <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                              ad.isExpired
                                ? "bg-red-500/15 text-red-500 border-red-500/30"
                                : ad.active
                                ? "bg-emerald-500/15 text-emerald-500 border-emerald-500/30"
                                : "bg-gray-500/15 text-gray-400 border-gray-500/30"
                            }`}>
                              {ad.isExpired ? "EXPIRED" : ad.active ? "ACTIVE" : "PAUSED"}
                            </span>

                            <span className="text-[10px] font-semibold text-gray-400 uppercase px-2 py-0.5 rounded-full bg-slate-500/10">
                              {ad.type?.toUpperCase()}
                            </span>

                            {/* Duration Range badge */}
                            <span className="text-[10px] font-medium text-blue-500 px-2 py-0.5 rounded-full bg-blue-500/10 border border-blue-500/20 flex items-center gap-1">
                              <Calendar className="w-3 h-3" />
                              <span className="capitalize">{ad.duration?.replace("_", " ") || "Permanent"}</span>
                            </span>

                            {/* Days remaining badge */}
                            {ad.isExpired ? (
                              <span className="text-[10px] font-bold text-red-500 px-2 py-0.5 rounded-full bg-red-500/10">
                                Expired
                              </span>
                            ) : ad.expiresAt ? (
                              <span className="text-[10px] font-bold text-amber-500 px-2 py-0.5 rounded-full bg-amber-500/10">
                                ⏱️ {ad.daysRemaining}d left
                              </span>
                            ) : (
                              <span className="text-[10px] font-bold text-emerald-500 px-2 py-0.5 rounded-full bg-emerald-500/10">
                                ⏱️ Permanent
                              </span>
                            )}

                            <span className="text-xs font-bold break-words">{ad.headline}</span>
                          </div>

                          <p className="text-xs text-gray-400 line-clamp-2 break-words">{ad.description}</p>

                          <div className="flex items-center gap-2.5 text-[11px] text-gray-400 flex-wrap">
                            <a
                              href={ad.linkUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-brand-500 hover:underline flex items-center gap-1 font-mono max-w-[220px] sm:max-w-xs md:max-w-sm truncate break-all"
                              title={ad.linkUrl}
                            >
                              <span className="truncate">{ad.linkUrl}</span>
                              <ExternalLink className="w-3 h-3 flex-shrink-0" />
                            </a>
                            <span>•</span>
                            <span className="flex items-center gap-1 font-bold text-brand-500">
                              <Eye className="w-3.5 h-3.5" />
                              <span>{ad.impressions || 0} Views</span>
                            </span>
                            <span>•</span>
                            <span className="flex items-center gap-1 font-bold text-emerald-500">
                              <MousePointerClick className="w-3.5 h-3.5" />
                              <span>{ad.clicks || 0} Clicks</span>
                            </span>
                            <span>•</span>
                            <span className="flex items-center gap-1 font-bold text-indigo-500">
                              <TrendingUp className="w-3.5 h-3.5" />
                              <span>{ad.ctr || 0}% CTR</span>
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Actions Toolbar */}
                      <div className="flex items-center gap-2 flex-wrap sm:flex-nowrap flex-shrink-0 self-start lg:self-center mt-2 lg:mt-0">
                        {/* Per-Ad Report Button */}
                        <button
                          onClick={() => setSelectedReportAd(ad)}
                          className="px-2.5 py-1.5 rounded-xl border text-xs font-bold flex items-center gap-1 bg-indigo-500/10 border-indigo-500/30 text-indigo-500 hover:bg-indigo-500/20 transition-all shadow-sm active:scale-95"
                          title="View Per-Advertisement Analytics Report"
                        >
                          <BarChart2 className="w-3.5 h-3.5" />
                          <span>Report</span>
                        </button>

                        {/* Extend Campaign */}
                        {extendingAdId === ad.id ? (
                          <div className="flex items-center gap-1 bg-slate-800 border border-slate-700 p-1 rounded-xl">
                            <select
                              value={extendingDays}
                              onChange={(e) => setExtendingDays(Number(e.target.value))}
                              className="bg-slate-900 text-white text-[11px] rounded-lg px-2 py-1 focus:outline-none"
                            >
                              <option value={7}>+7d</option>
                              <option value={14}>+14d</option>
                              <option value={30}>+30d</option>
                              <option value={90}>+90d</option>
                            </select>
                            <button
                              onClick={() => handleExtendAd(ad.id, extendingDays)}
                              className="px-2 py-1 rounded-lg bg-emerald-600 text-white text-[11px] font-bold hover:bg-emerald-500"
                            >
                              Save
                            </button>
                            <button
                              onClick={() => setExtendingAdId(null)}
                              className="px-1.5 py-1 text-gray-400 hover:text-white text-[11px]"
                            >
                              ✕
                            </button>
                          </div>
                        ) : (
                          <button
                            onClick={() => {
                              setExtendingAdId(ad.id);
                              setExtendingDays(7);
                            }}
                            className="px-2.5 py-1.5 rounded-xl border text-xs font-bold flex items-center gap-1 bg-blue-500/10 border-blue-500/30 text-blue-500 hover:bg-blue-500/20 transition-all"
                            title="Extend Campaign Duration Range"
                          >
                            <Plus className="w-3.5 h-3.5" />
                            <span>Extend</span>
                          </button>
                        )}

                        {/* Toggle Active / Pause */}
                        <button
                          onClick={() => handleToggleAd(ad.id)}
                          className={`px-2.5 py-1.5 rounded-xl border text-xs font-bold flex items-center gap-1 transition-all ${
                            ad.active && !ad.isExpired
                              ? "bg-amber-500/10 border-amber-500/30 text-amber-500 hover:bg-amber-500/20"
                              : "bg-emerald-500/10 border-emerald-500/30 text-emerald-500 hover:bg-emerald-500/20"
                          }`}
                          title={ad.active ? "Pause Ad" : "Activate Ad"}
                        >
                          {ad.active && !ad.isExpired ? <PauseCircle className="w-3.5 h-3.5" /> : <PlayCircle className="w-3.5 h-3.5" />}
                          <span>{ad.active && !ad.isExpired ? "Pause" : "Resume"}</span>
                        </button>

                        {/* Delete Ad */}
                        <button
                          onClick={() => handleDeleteAd(ad.id)}
                          className="p-1.5 rounded-xl border border-red-500/30 bg-red-500/10 hover:bg-red-500/20 text-red-500 transition-all"
                          title="Delete Advertisement"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* ── TAB 3: MODERATION & BANS ── */}
        {activeTab === "moderation" && (
          <div className="space-y-6">
            {/* Manual Ban Form */}
            <div className={`border rounded-2xl p-5 shadow-sm ${
              isLight ? "bg-white border-slate-200" : "bg-slate-900 border-slate-800"
            }`}>
              <h3 className="text-sm font-black mb-3 flex items-center gap-2 text-red-500">
                <ShieldAlert className="w-4 h-4" />
                <span>Issue Moderation Suspension</span>
              </h3>
              <form onSubmit={handleManualBan} className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-gray-400 mb-1">User Fingerprint *</label>
                  <input
                    type="text"
                    placeholder="e.g. fp_xyz987"
                    value={banFp}
                    onChange={(e) => setBanFp(e.target.value)}
                    className={`w-full border rounded-xl px-3 py-2 text-xs ${
                      isLight ? "bg-slate-50 border-slate-300 text-slate-900" : "bg-slate-800 border-slate-700 text-white"
                    }`}
                    required
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-gray-400 mb-1">Duration (Hours)</label>
                  <input
                    type="number"
                    min="1"
                    max="8760"
                    value={banHours}
                    onChange={(e) => setBanHours(e.target.value)}
                    className={`w-full border rounded-xl px-3 py-2 text-xs ${
                      isLight ? "bg-slate-50 border-slate-300 text-slate-900" : "bg-slate-800 border-slate-700 text-white"
                    }`}
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-gray-400 mb-1">Reason</label>
                  <input
                    type="text"
                    value={banReason}
                    onChange={(e) => setBanReason(e.target.value)}
                    className={`w-full border rounded-xl px-3 py-2 text-xs ${
                      isLight ? "bg-slate-50 border-slate-300 text-slate-900" : "bg-slate-800 border-slate-700 text-white"
                    }`}
                  />
                </div>
                <div className="flex items-end">
                  <button
                    type="submit"
                    className="w-full py-2 bg-red-600 hover:bg-red-500 text-white font-bold text-xs rounded-xl shadow-md transition-all active:scale-95"
                  >
                    Ban User
                  </button>
                </div>
              </form>
            </div>

            {/* Banned Users Table */}
            <div className={`border rounded-2xl overflow-hidden shadow-sm ${
              isLight ? "bg-white border-slate-200" : "bg-slate-900 border-slate-800"
            }`}>
              <div className="px-5 py-4 border-b flex items-center justify-between border-inherit">
                <h3 className="text-sm font-black">Reported / Suspended Accounts</h3>
                <span className="text-xs text-gray-400">{reports.length} total</span>
              </div>
              {reports.length === 0 ? (
                <div className="p-8 text-center text-gray-400 text-xs">
                  Clean state: No active user suspensions.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className={`uppercase text-[10px] tracking-wider ${isLight ? "bg-slate-100 text-slate-600" : "bg-slate-800/60 text-gray-400"}`}>
                      <tr>
                        <th className="px-5 py-3">Fingerprint</th>
                        <th className="px-5 py-3">Reports</th>
                        <th className="px-5 py-3">Status</th>
                        <th className="px-5 py-3">Until</th>
                        <th className="px-5 py-3 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-inherit">
                      {reports.map((r) => (
                        <tr key={r.fingerprint}>
                          <td className="px-5 py-3 font-mono">{r.fingerprint}</td>
                          <td className="px-5 py-3">{r.count}</td>
                          <td className="px-5 py-3">
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-red-500/10 text-red-500 border border-red-500/20">
                              Banned
                            </span>
                          </td>
                          <td className="px-5 py-3 text-gray-400">{r.bannedUntil ? new Date(r.bannedUntil).toLocaleString() : "Permanent"}</td>
                          <td className="px-5 py-3 text-right">
                            <button
                              onClick={() => handleUnban(r.fingerprint)}
                              className="px-2.5 py-1 rounded-lg text-xs bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-500 border border-emerald-500/30 font-bold transition-all"
                            >
                              Unban
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ── TAB 4: VIP GRANTS ── */}
        {activeTab === "vips" && (
          <div className="space-y-6">
            {/* Manual Grant VIP Form */}
            <div className={`border rounded-2xl p-5 shadow-sm ${
              isLight ? "bg-white border-slate-200" : "bg-slate-900 border-slate-800"
            }`}>
              <h3 className="text-sm font-black mb-3 flex items-center gap-2 text-amber-500">
                <Crown className="w-4 h-4" />
                <span>Grant VIP Access Manually</span>
              </h3>
              <form onSubmit={handleGrantVIP} className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-gray-400 mb-1">Fingerprint / User ID *</label>
                  <input
                    type="text"
                    placeholder="e.g. fp_user_abc123"
                    value={grantFp}
                    onChange={(e) => setGrantFp(e.target.value)}
                    className={`w-full border rounded-xl px-3 py-2 text-xs ${
                      isLight ? "bg-slate-50 border-slate-300 text-slate-900" : "bg-slate-800 border-slate-700 text-white"
                    }`}
                    required
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-gray-400 mb-1">Email (Optional)</label>
                  <input
                    type="email"
                    placeholder="user@example.com"
                    value={grantEmail}
                    onChange={(e) => setGrantEmail(e.target.value)}
                    className={`w-full border rounded-xl px-3 py-2 text-xs ${
                      isLight ? "bg-slate-50 border-slate-300 text-slate-900" : "bg-slate-800 border-slate-700 text-white"
                    }`}
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-gray-400 mb-1">Duration (Days)</label>
                  <select
                    value={grantDays}
                    onChange={(e) => setGrantDays(e.target.value)}
                    className={`w-full border rounded-xl px-3 py-2 text-xs ${
                      isLight ? "bg-slate-50 border-slate-300 text-slate-900" : "bg-slate-800 border-slate-700 text-white"
                    }`}
                  >
                    <option value={7}>7 Days</option>
                    <option value={30}>30 Days (1 Month)</option>
                    <option value={90}>90 Days (3 Months)</option>
                    <option value={365}>365 Days (1 Year)</option>
                    <option value={3650}>Lifetime Pass</option>
                  </select>
                </div>
                <div className="flex items-end">
                  <button
                    type="submit"
                    className="w-full py-2 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-bold text-xs rounded-xl shadow-md transition-all active:scale-95"
                  >
                    Grant VIP
                  </button>
                </div>
              </form>
            </div>

            {/* VIP Users Table */}
            <div className={`border rounded-2xl overflow-hidden shadow-sm ${
              isLight ? "bg-white border-slate-200" : "bg-slate-900 border-slate-800"
            }`}>
              <div className="px-5 py-4 border-b flex items-center justify-between border-inherit">
                <h3 className="text-sm font-black">Active VIP Users</h3>
                <span className="text-xs text-gray-400">{vips.length} total</span>
              </div>
              {vips.length === 0 ? (
                <div className="p-8 text-center text-gray-400 text-xs">
                  No VIP accounts granted yet.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className={`uppercase text-[10px] tracking-wider ${isLight ? "bg-slate-100 text-slate-600" : "bg-slate-800/60 text-gray-400"}`}>
                      <tr>
                        <th className="px-5 py-3">Fingerprint</th>
                        <th className="px-5 py-3">Email</th>
                        <th className="px-5 py-3">Plan</th>
                        <th className="px-5 py-3">Expires</th>
                        <th className="px-5 py-3 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-inherit">
                      {vips.map((v) => (
                        <tr key={v.fingerprint}>
                          <td className="px-5 py-3 font-mono">{v.fingerprint}</td>
                          <td className="px-5 py-3">{v.email || "—"}</td>
                          <td className="px-5 py-3 font-bold text-amber-500">{v.plan}</td>
                          <td className="px-5 py-3 text-gray-400">{v.expiresAt ? new Date(v.expiresAt).toLocaleDateString() : "Never"}</td>
                          <td className="px-5 py-3 text-right">
                            <button
                              onClick={() => handleRevokeVIP(v.fingerprint)}
                              className="px-2.5 py-1 rounded-lg text-xs bg-red-500/10 hover:bg-red-500/20 text-red-500 border border-red-500/30 font-bold transition-all"
                            >
                              Revoke
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}
      </main>

      {/* ── Per-Advertisement Performance Report Modal ─────── */}
      {selectedReportAd && (
        <AdReportModal
          ad={selectedReportAd}
          token={token}
          onClose={() => setSelectedReportAd(null)}
          theme={theme}
        />
      )}
    </div>
  );
}
