/**
 * ============================================================
 * StrangerLink™ — Production-Ready Realtime Web Application
 * ============================================================
 * Features:
 *  - Public URL strictly mounted at /strangelink
 *  - Secret Administrative Route (/adminconsole)
 *  - Light / Dark Theme for both Public and Admin pages
 *  - Trademark Emblem & Wordmark (<Logo />)
 *  - 100% Free & Open-Source (No paid Stripe / subscription held for future)
 *  - Real Ad Engine: Admin can post ads live to the public chat
 *  - WebRTC P2P zero-cost media + Socket.io signaling
 * ============================================================
 */
import { useState, useCallback, useEffect, useRef } from "react";
import {
  Radio,
  Video,
  MessageSquare,
  AlertTriangle,
  Filter,
  Globe,
  Users,
  Shield,
  ArrowLeft,
  Home,
  Crown,
  Sparkles,
  Sun,
  Moon,
  Megaphone,
} from "lucide-react";

// Components
import AgeVerificationModal from "./components/AgeVerificationModal";
import { RemoteVideo, LocalVideo } from "./components/VideoPanel";
import TextChat from "./components/TextChat";
import Controls from "./components/Controls";
import AdBanner from "./components/AdBanner";
import InterstitialAd from "./components/InterstitialAd";
import AdPopup from "./components/AdPopup";
import PremiumModal from "./components/PremiumModal";
import GiftPanel from "./components/GiftPanel";
import ReportModal from "./components/ReportModal";
import Logo, { WatermarkBadge } from "./components/Logo";
import AdvertiseModal from "./components/AdvertiseModal";
import { API_BASE } from "./config";

// Admin Route
import AdminPanel from "./routes/AdminPanel";

// Hooks
import { useSignaling } from "./hooks/useSignaling";
import { useWebRTC } from "./hooks/useWebRTC";
import { getFingerprint } from "./utils/fingerprint";

// ── App States ────────────────────────────────────────────────
const STATE = {
  GATE: "gate",           // Age verification
  IDLE: "idle",           // Landed, camera not started
  STARTING: "starting",   // Getting camera/mic access
  SEARCHING: "searching", // In queue, waiting for match
  CONNECTED: "connected", // P2P session active
  BANNED: "banned",       // User is banned
};

const SKIP_INTERSTITIAL_EVERY = 4;

export default function App() {
  // ── Theme State (Light / Dark) ───────────────────────────────
  const [theme, setTheme] = useState(() => {
    return localStorage.getItem("sl_theme") || "dark";
  });

  useEffect(() => {
    localStorage.setItem("sl_theme", theme);
    if (theme === "dark") {
      document.documentElement.classList.add("dark");
      document.documentElement.classList.remove("light");
    } else {
      document.documentElement.classList.add("light");
      document.documentElement.classList.remove("dark");
    }
  }, [theme]);

  const toggleTheme = () => {
    setTheme((prev) => (prev === "dark" ? "light" : "dark"));
  };

  // ── Route State (Public: /strangelink | Admin: /adminconsole) ─
  const [currentRoute, setCurrentRoute] = useState(() => {
    const path = window.location.pathname;
    const hash = window.location.hash;
    if (path === "/adminconsole" || hash === "#adminconsole") {
      return "admin";
    }
    // Normalize root to /strangelink
    if (path !== "/strangelink") {
      window.history.replaceState(null, "", "/strangelink");
    }
    return "app";
  });

  const navigateTo = (route) => {
    setCurrentRoute(route);
    if (route === "admin") {
      window.history.pushState(null, "", "/adminconsole");
    } else {
      window.history.pushState(null, "", "/strangelink");
    }
  };

  useEffect(() => {
    const handlePop = () => {
      const path = window.location.pathname;
      const hash = window.location.hash;
      if (path === "/adminconsole" || hash === "#adminconsole") {
        setCurrentRoute("admin");
      } else {
        if (path !== "/strangelink") {
          window.history.replaceState(null, "", "/strangelink");
        }
        setCurrentRoute("app");
      }
    };
    window.addEventListener("popstate", handlePop);
    return () => window.removeEventListener("popstate", handlePop);
  }, []);

  // Keep document title & robots meta aligned with active route
  useEffect(() => {
    const robotsMeta = document.querySelector('meta[name="robots"]');
    if (currentRoute === "admin") {
      document.title = "StrangerLink™ Admin Console";
      if (robotsMeta) robotsMeta.setAttribute("content", "noindex, nofollow");
    } else {
      document.title = "StrangerLink™ – Free 1-on-1 Random Video, Voice & Text Chat";
      if (robotsMeta) {
        robotsMeta.setAttribute(
          "content",
          "index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1"
        );
      }
    }
  }, [currentRoute]);

  // ── App State Machine ────────────────────────────────────────
  const [appState, setAppState] = useState(() => {
    try {
      if (localStorage.getItem("sl_age_verified") === "1") {
        return STATE.IDLE;
      }
    } catch {}
    return STATE.GATE;
  });
  const [mode, setMode] = useState("video"); // 'video' | 'text'
  const [messages, setMessages] = useState([]);
  const [mobileTab, setMobileTab] = useState("video"); // 'video' | 'chat'
  const [unreadCount, setUnreadCount] = useState(0);

  // ── Monetization State ───────────────────────────────────────
  const [isVIP, setIsVIP] = useState(false);
  const [coins, setCoins] = useState(50);
  const [showPremium, setShowPremium] = useState(false);
  const [showInterstitial, setShowInterstitial] = useState(false);
  const [skipCount, setSkipCount] = useState(0);

  // ── Modals & Safety ──────────────────────────────────────────
  const [showAdvertiseModal, setShowAdvertiseModal] = useState(false);
  const [showReport, setShowReport] = useState(false);
  const [bannedMessage, setBannedMessage] = useState("");
  const peerFingerprintRef = useRef(null);
  const myFingerprintRef = useRef("");
  const pendingNextRef = useRef(false);

  // ── Initialize Fingerprint & Check VIP status ────────────────
  useEffect(() => {
    const fp = getFingerprint();
    myFingerprintRef.current = fp;

    // Check backend if user has VIP status
    fetch(`${API_BASE}/api/vip/check/${fp}`)
      .then((res) => res.json())
      .then((data) => {
        if (data.isVIP) {
          setIsVIP(true);
        }
      })
      .catch(() => {});
  }, []);

  // ── Message Handler ──────────────────────────────────────────
  const handleMessage = useCallback(
    (msg) => {
      setMessages((prev) => [...prev, { ...msg, from: "remote" }]);
      if (mobileTab !== "chat") {
        setUnreadCount((c) => c + 1);
      }
    },
    [mobileTab]
  );

  // ── WebRTC Hook ──────────────────────────────────────────────
  const {
    localVideoRef,
    remoteVideoRef,
    localStream,
    remoteStream,
    isMuted,
    isCamOff,
    dataChannelOpen,
    mediaError,
    startLocalMedia,
    createOffer,
    handleOffer,
    handleAnswer,
    handleIceCandidate,
    sendMessage: sendDataMessage,
    toggleMute,
    toggleCamera,
    closePeerConnection,
    stopLocalMedia,
  } = useWebRTC({
    sendOffer: (sdp, sId) => signalingRef.current?.sendOffer(sdp, sId),
    sendAnswer: (sdp, sId) => signalingRef.current?.sendAnswer(sdp, sId),
    sendIceCandidate: (c, sId) => signalingRef.current?.sendIceCandidate(c, sId),
    onMessage: handleMessage,
  });

  const signalingRef = useRef(null);

  // ── Signaling Event Handlers ─────────────────────────────────
  const handleMatched = useCallback(
    async ({ role, sessionId }) => {
      setAppState(STATE.CONNECTED);
      setMessages([]);
      setUnreadCount(0);
      setMessages([
        { type: "system", text: "Connected to a stranger! Say hello.", ts: Date.now(), from: "system" },
      ]);

      if (role === "caller") {
        await createOffer(sessionId, role);
      }
    },
    [createOffer]
  );

  const handleOfferCb = useCallback(async (data) => await handleOffer(data), [handleOffer]);
  const handleAnswerCb = useCallback(async (data) => await handleAnswer(data), [handleAnswer]);
  const handleIceCandidateCb = useCallback(async (data) => await handleIceCandidate(data), [handleIceCandidate]);

  const handlePeerDisconnected = useCallback(() => {
    closePeerConnection();
    setAppState(STATE.IDLE);
    setMessages((prev) => [
      ...prev,
      { type: "system", text: "Stranger disconnected. Click Start to match again.", ts: Date.now(), from: "system" },
    ]);
  }, [closePeerConnection]);

  const handleBanned = useCallback(
    ({ reason }) => {
      setBannedMessage(reason || "You have been temporarily suspended.");
      setAppState(STATE.BANNED);
      closePeerConnection();
      stopLocalMedia();
    },
    [closePeerConnection, stopLocalMedia]
  );

  const signaling = useSignaling({
    onMatched: handleMatched,
    onOffer: handleOfferCb,
    onAnswer: handleAnswerCb,
    onIceCandidate: handleIceCandidateCb,
    onPeerDisconnected: handlePeerDisconnected,
    onBanned: handleBanned,
  });

  useEffect(() => {
    signalingRef.current = signaling;
  }, [signaling]);

  // ── Navigation & Actions ─────────────────────────────────────
  const handleStart = useCallback(async () => {
    setAppState(STATE.STARTING);
    const stream = await startLocalMedia(mode);
    if (!stream && mode === "video") {
      setAppState(STATE.IDLE);
      return;
    }
    setAppState(STATE.SEARCHING);
    signaling.joinQueue(mode);
  }, [mode, startLocalMedia, signaling]);

  const handleNext = useCallback(() => {
    const newSkipCount = skipCount + 1;
    setSkipCount(newSkipCount);

    if (!isVIP && newSkipCount % SKIP_INTERSTITIAL_EVERY === 0) {
      closePeerConnection();
      setMessages([]);
      pendingNextRef.current = true;
      setShowInterstitial(true);
      setAppState(STATE.SEARCHING);
      return;
    }

    closePeerConnection();
    setMessages([]);
    setAppState(STATE.SEARCHING);
    signaling.skip(mode);
  }, [skipCount, isVIP, closePeerConnection, signaling, mode]);

  const handleStop = useCallback(() => {
    closePeerConnection();
    stopLocalMedia();
    signaling.stop();
    setAppState(STATE.IDLE);
    setMessages([]);
    setSkipCount(0);
  }, [closePeerConnection, stopLocalMedia, signaling]);

  const handleBackToHome = useCallback(() => {
    handleStop();
    setAppState(STATE.IDLE);
  }, [handleStop]);

  const handleSendMessage = useCallback(
    (text) => {
      const ok = sendDataMessage(text);
      if (ok) {
        setMessages((prev) => [...prev, { text, from: "local", ts: Date.now() }]);
      }
    },
    [sendDataMessage]
  );

  const handleSendSticker = useCallback(
    (sticker) => {
      const msg = `${sticker.emoji} [${sticker.label}]`;
      const ok = sendDataMessage(msg);
      if (ok) {
        setMessages((prev) => [...prev, { text: msg, from: "local", ts: Date.now() }]);
      }
    },
    [sendDataMessage]
  );

  const handleReport = useCallback(
    (reason) => {
      if (peerFingerprintRef.current) {
        signaling.reportUser(peerFingerprintRef.current, reason);
      }
      setShowReport(false);
      handleNext();
    },
    [signaling, handleNext]
  );

  const handleVIPPurchase = useCallback((plan) => {
    setIsVIP(true);
    setCoins((c) => c + 500);
    setShowPremium(false);
  }, []);

  const handleAgeAccepted = useCallback(() => {
    try {
      localStorage.setItem("sl_age_verified", "1");
    } catch {}
    setAppState(STATE.IDLE);
  }, []);

  // ── Render Administration Panel Route (/adminconsole) ────────
  if (currentRoute === "admin") {
    return (
      <AdminPanel
        onBackToApp={() => navigateTo("app")}
        theme={theme}
        onToggleTheme={toggleTheme}
      />
    );
  }

  // ── Banned Screen ────────────────────────────────────────────
  if (appState === STATE.BANNED) {
    return (
      <div className={`min-h-screen flex items-center justify-center p-4 ${
        theme === "light" ? "bg-slate-100 text-slate-900" : "bg-slate-950 text-white"
      }`}>
        <div className={`max-w-md w-full border rounded-3xl p-8 text-center shadow-2xl ${
          theme === "light" ? "bg-white border-slate-200" : "bg-slate-900 border-slate-800"
        }`}>
          <div className="text-5xl mb-4">🚫</div>
          <h2 className="text-2xl font-bold text-red-500 mb-2">Access Restricted</h2>
          <p className="text-gray-400 text-sm mb-6">{bannedMessage}</p>
        </div>
      </div>
    );
  }

  const isConnected = appState === STATE.CONNECTED;
  const isSearching = appState === STATE.SEARCHING;
  const hasLocalStream = !!localStream;
  const inActiveSession = isConnected || isSearching || hasLocalStream;
  const isLight = theme === "light";

  return (
    <div className={`min-h-screen flex flex-col font-sans transition-colors selection:bg-brand-500 selection:text-white ${
      isLight ? "bg-slate-100 text-slate-900" : "bg-slate-950 text-gray-100"
    }`}>
      {/* ── Age Verification Modal ─────────────────────────── */}
      {appState === STATE.GATE && <AgeVerificationModal onAccept={handleAgeAccepted} theme={theme} />}

      {/* ── Top Header Navigation ─────────────────────────── */}
      <header className={`border-b sticky top-0 z-30 backdrop-blur-md ${
        isLight ? "bg-white/95 border-slate-200" : "bg-slate-900/90 border-slate-800/80"
      }`}>
        <div className="max-w-[1700px] mx-auto px-3 sm:px-6 py-2 sm:py-2.5 flex items-center justify-between gap-2 sm:gap-3">
          {/* Left: Trademark Logo & Return Control */}
          <div className="flex items-center gap-2 sm:gap-3">
            <button
              onClick={handleBackToHome}
              className="flex items-center gap-2 group focus:outline-none"
              title="StrangerLink Home (/strangelink)"
            >
              <Logo size={34} showText={true} />
            </button>

            {/* Back to Home Button (visible when actively in call/queue) */}
            {inActiveSession && (
              <button
                onClick={handleBackToHome}
                className={`flex items-center gap-1.5 ml-1 sm:ml-2 px-2.5 sm:px-3 py-1.5 rounded-xl text-xs border transition-all active:scale-95 ${
                  isLight
                    ? "bg-slate-100 border-slate-300 text-slate-700 hover:bg-slate-200"
                    : "bg-slate-800 border-slate-700 text-gray-300 hover:text-white"
                }`}
                title="Leave chat and return to home"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span className="hidden xs:inline">Leave</span>
              </button>
            )}
          </div>

          {/* Center: Mode Selector (Video / Text & Audio) */}
          {!hasLocalStream && (
            <div className={`flex items-center gap-1 rounded-xl p-0.5 sm:p-1 border shadow-inner ${
              isLight ? "bg-slate-100 border-slate-200" : "bg-slate-950 border-slate-800"
            }`}>
              <button
                onClick={() => setMode("video")}
                className={`flex items-center gap-1 sm:gap-1.5 px-2.5 sm:px-3.5 py-1 sm:py-1.5 rounded-lg text-xs font-semibold transition-all ${
                  mode === "video"
                    ? "bg-brand-600 text-white shadow-md shadow-brand-600/30"
                    : isLight
                    ? "text-slate-600 hover:text-slate-900"
                    : "text-gray-400 hover:text-gray-200"
                }`}
              >
                <Video className="w-3.5 h-3.5" />
                <span>Video</span>
              </button>
              <button
                onClick={() => setMode("text")}
                className={`flex items-center gap-1 sm:gap-1.5 px-2.5 sm:px-3.5 py-1 sm:py-1.5 rounded-lg text-xs font-semibold transition-all ${
                  mode === "text"
                    ? "bg-brand-600 text-white shadow-md shadow-brand-600/30"
                    : isLight
                    ? "text-slate-600 hover:text-slate-900"
                    : "text-gray-400 hover:text-gray-200"
                }`}
              >
                <MessageSquare className="w-3.5 h-3.5" />
                <span>Text / Audio</span>
              </button>
            </div>
          )}

          {/* Right Header Group: Theme Toggle & Desktop Status/Action Strip */}
          <div className="flex items-center gap-1.5 sm:gap-2">
            {/* Theme Toggle Button (Always visible) */}
            <button
              onClick={toggleTheme}
              className={`p-1.5 sm:p-2 rounded-xl border transition-all flex items-center justify-center active:scale-95 ${
                isLight
                  ? "bg-slate-100 border-slate-200 text-slate-700 hover:bg-slate-200"
                  : "bg-slate-800 border-slate-700 text-amber-400 hover:bg-slate-700"
              }`}
              title={`Switch to ${isLight ? "Dark" : "Light"} theme`}
              aria-label="Toggle light or dark theme"
            >
              {isLight ? <Moon className="w-4 h-4 text-indigo-600" /> : <Sun className="w-4 h-4 text-amber-400" />}
            </button>

            {/* Desktop Actions (Rendered inline on md+ viewports) */}
            <div className="hidden md:flex items-center gap-2">
              {/* Live Indicator */}
              <div className={`flex items-center gap-1.5 text-[11px] px-2.5 py-1 rounded-xl border font-bold ${
                isLight
                  ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                  : "bg-emerald-950/40 text-emerald-400 border-emerald-800/40"
              }`}>
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                <span>Online</span>
              </div>

              {/* Coins Balance */}
              <button
                onClick={() => setShowPremium(true)}
                className={`flex items-center gap-1 text-xs border px-2.5 py-1 rounded-xl font-bold transition-colors active:scale-95 ${
                  isLight
                    ? "bg-amber-50 border-amber-300 text-amber-800 hover:bg-amber-100"
                    : "bg-amber-950/40 border-amber-800/40 text-amber-300 hover:bg-amber-900/40"
                }`}
                title="Virtual Coins (100% Free)"
              >
                <span>🪙</span>
                <span>{coins}</span>
              </button>

              {/* VIP Pass (Coming Soon) */}
              <button
                onClick={() => setShowPremium(true)}
                className={`flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-xl font-bold border transition-all active:scale-95 ${
                  isLight
                    ? "border-slate-300 bg-slate-100 text-slate-700 hover:border-amber-400 hover:text-amber-800"
                    : "border-slate-700 bg-slate-800 text-gray-300 hover:text-amber-300 hover:border-amber-500/40"
                }`}
                title="VIP Features (Coming Soon)"
              >
                <Crown className="w-3.5 h-3.5 text-amber-400" />
                <span>VIP (Coming Soon)</span>
              </button>

              {/* Advertise on StrangerLink Button */}
              <button
                onClick={() => setShowAdvertiseModal(true)}
                className={`flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-xl font-bold border transition-all cursor-pointer active:scale-95 ${
                  isLight
                    ? "border-brand-300 bg-brand-50 text-brand-700 hover:bg-brand-100 shadow-sm shadow-brand-500/10"
                    : "border-brand-500/30 bg-brand-500/10 text-brand-400 hover:bg-brand-500/20 shadow-sm shadow-brand-500/10"
                }`}
                title="Advertise on StrangerLink or Request Custom Web App Development"
              >
                <Megaphone className="w-3.5 h-3.5 text-brand-500" />
                <span>Advertise Here</span>
              </button>
            </div>
          </div>
        </div>

        {/* ── Mobile Dedicated Quick Action Ribbon (< md screens) ── */}
        {/* Zero Hidden Features: Mobile users have 100% full access to Online, Coins, VIP, and Advertise */}
        <div className={`md:hidden flex items-center justify-between gap-1.5 px-3 py-1.5 border-t overflow-x-auto no-scrollbar transition-colors ${
          isLight ? "border-slate-200/90 bg-slate-50/95" : "border-slate-800/80 bg-slate-900/95"
        }`}>
          {/* Live Status Pill */}
          <div className={`flex items-center gap-1.5 text-[10px] px-2 py-1 rounded-xl border font-bold flex-shrink-0 ${
            isLight
              ? "bg-emerald-50 text-emerald-700 border-emerald-200"
              : "bg-emerald-950/40 text-emerald-400 border-emerald-800/40"
          }`}>
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
            <span>Online</span>
          </div>

          {/* Free Coins Balance Pill */}
          <button
            onClick={() => setShowPremium(true)}
            className={`flex items-center gap-1 text-[11px] border px-2.5 py-1 rounded-xl font-bold transition-all flex-shrink-0 active:scale-95 ${
              isLight
                ? "bg-amber-50 border-amber-300 text-amber-800"
                : "bg-amber-950/40 border-amber-800/40 text-amber-300"
            }`}
            title="Free Virtual Coins"
          >
            <span>🪙</span>
            <span>{coins}</span>
          </button>

          {/* VIP Pass Button */}
          <button
            onClick={() => setShowPremium(true)}
            className={`flex items-center gap-1 text-[11px] px-2.5 py-1 rounded-xl font-bold border transition-all flex-shrink-0 active:scale-95 ${
              isLight
                ? "border-slate-300 bg-white text-slate-700 shadow-sm"
                : "border-slate-700 bg-slate-800 text-gray-300"
            }`}
            title="VIP Features (Coming Soon)"
          >
            <Crown className="w-3.5 h-3.5 text-amber-400" />
            <span>VIP Pass</span>
          </button>

          {/* Advertise Button */}
          <button
            onClick={() => setShowAdvertiseModal(true)}
            className={`flex items-center gap-1 text-[11px] px-2.5 py-1 rounded-xl font-bold border transition-all flex-shrink-0 cursor-pointer active:scale-95 ${
              isLight
                ? "border-brand-300 bg-brand-50 text-brand-700 shadow-sm"
                : "border-brand-500/30 bg-brand-500/10 text-brand-400"
            }`}
            title="Advertise on StrangerLink"
          >
            <Megaphone className="w-3.5 h-3.5 text-brand-500" />
            <span>Advertise</span>
          </button>
        </div>

        {/* 18+ Legal Bar */}
        <div className={`border-t px-3 py-1 flex items-center justify-center gap-2 ${
          isLight ? "bg-red-50 border-red-200 text-red-800" : "bg-red-950/50 border-red-900/30 text-red-300"
        }`}>
          <AlertTriangle className="w-3 h-3 text-red-500 flex-shrink-0" />
          <p className="text-[10px] text-center">
            <strong>18+ Adult Platform</strong> — Strictly 18+. Any minor exploitation is forbidden. Adhere to our{" "}
            <button
              className="underline font-bold transition-colors"
              onClick={() => setAppState(STATE.GATE)}
            >
              Terms of Service
            </button>
            .
          </p>
        </div>
      </header>

      {/* ── Top Sponsor Banner (Dynamic from Admin) ── */}
      {!isVIP && (
        <div className="max-w-[1700px] mx-auto w-full px-3 sm:px-6 pt-3">
          <AdBanner
            type="leaderboard"
            theme={theme}
            onOpenVIP={() => setShowPremium(true)}
          />
        </div>
      )}

      {/* ── Mobile Tab Switcher (Mobile Only) ── */}
      <div className={`lg:hidden flex border-b px-2 sm:px-3 py-1.5 gap-2 ${
        isLight ? "border-slate-200 bg-white" : "border-slate-800 bg-slate-900/80"
      }`}>
        <button
          onClick={() => {
            setMobileTab("video");
            setUnreadCount(0);
          }}
          className={`flex-1 py-2 text-xs font-bold rounded-xl flex items-center justify-center gap-1.5 transition-all active:scale-95 ${
            mobileTab === "video"
              ? isLight ? "bg-slate-200 text-slate-900 shadow-sm" : "bg-slate-800 text-white shadow-sm"
              : "text-gray-400 hover:text-gray-200"
          }`}
        >
          {mode === "video" ? <Video className="w-4 h-4 text-cyan-400" /> : <Radio className="w-4 h-4 text-cyan-400" />}
          <span>{mode === "video" ? "Video Feed" : "Audio Space"}</span>
        </button>
        <button
          onClick={() => {
            setMobileTab("chat");
            setUnreadCount(0);
          }}
          className={`flex-1 py-2 text-xs font-bold rounded-xl flex items-center justify-center gap-1.5 transition-all relative active:scale-95 ${
            mobileTab === "chat"
              ? isLight ? "bg-slate-200 text-slate-900 shadow-sm" : "bg-slate-800 text-white shadow-sm"
              : "text-gray-400 hover:text-gray-200"
          }`}
        >
          <MessageSquare className="w-4 h-4 text-blue-400" />
          <span>Chat & Gifts</span>
          {unreadCount > 0 && (
            <span className="w-4 h-4 rounded-full bg-brand-500 text-white text-[9px] font-black flex items-center justify-center animate-pulse">
              {unreadCount}
            </span>
          )}
        </button>
      </div>

      {/* ── Main Responsive Content Area ──────────────────── */}
      <main className="flex-1 max-w-[1700px] mx-auto w-full px-3 sm:px-6 py-4 flex flex-col min-h-0">
        <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch min-h-0">
          {/* ── Left / Center Column: Video & Controls (8 cols on Desktop) ── */}
          <div
            className={`flex flex-col gap-3 min-w-0 ${
              mobileTab === "video" ? "flex lg:col-span-8" : "hidden lg:flex lg:col-span-8"
            }`}
          >
            {/* Video / Audio Screen Container */}
            <div className={`relative flex-1 w-full rounded-3xl overflow-hidden border shadow-xl flex items-center justify-center min-h-[260px] xs:min-h-[320px] sm:min-h-[420px] lg:min-h-[500px] ${
              isLight ? "bg-slate-900 border-slate-300" : "bg-slate-900 border-slate-800"
            }`}>
              {mode === "video" ? (
                <>
                  {/* Remote Stranger Video Feed */}
                  <RemoteVideo
                    ref={remoteVideoRef}
                    remoteStream={remoteStream}
                    isSearching={isSearching}
                    isConnected={isConnected}
                    peerCamOff={false}
                  />

                  {/* Local Self-Preview PiP Feed */}
                  <div className="absolute bottom-3 right-3 sm:bottom-4 sm:right-4 w-28 xs:w-36 sm:w-44 md:w-52 shadow-2xl rounded-2xl overflow-hidden border-2 border-slate-700/80 z-20 transition-all">
                    <LocalVideo
                      ref={localVideoRef}
                      localStream={localStream}
                      isCamOff={isCamOff}
                      isMuted={isMuted}
                    />
                  </div>
                </>
              ) : (
                /* Dedicated StrangerLink Audio & Text Space with Branded Watermarks */
                <div className="flex flex-col items-center justify-center text-center p-6 sm:p-10 w-full h-full relative overflow-hidden select-none bg-gradient-to-b from-slate-900 via-slate-950 to-slate-900">
                  {/* Corner Watermark Badge */}
                  <div className="absolute top-4 right-4 z-20 pointer-events-none">
                    <WatermarkBadge size={20} />
                  </div>

                  {/* Large Ambient Watermark Motif in Background */}
                  <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none opacity-[0.05] z-0">
                    <Logo size={200} showText={false} />
                  </div>

                  {/* Central Branded Audio/Voice Emblem */}
                  <div className="relative z-10 flex flex-col items-center">
                    <div className="relative mb-4 sm:mb-5">
                      <div className="absolute -inset-4 rounded-full bg-cyan-500/15 blur-xl animate-pulse" />
                      <div className="p-4 sm:p-5 rounded-3xl bg-slate-900/90 border border-cyan-500/30 shadow-2xl shadow-cyan-500/20 relative z-10">
                        <Logo size={60} showText={false} />
                      </div>
                    </div>

                    {/* Soundwave Pulse Indicator */}
                    <div className="flex items-center gap-1.5 h-6 mb-3">
                      <span className="w-1 bg-cyan-400 rounded-full animate-bounce [animation-delay:0.1s] h-3" />
                      <span className="w-1 bg-blue-400 rounded-full animate-bounce [animation-delay:0.3s] h-5" />
                      <span className="w-1 bg-indigo-400 rounded-full animate-bounce [animation-delay:0.2s] h-6" />
                      <span className="w-1 bg-cyan-400 rounded-full animate-bounce [animation-delay:0.4s] h-4" />
                      <span className="w-1 bg-blue-400 rounded-full animate-bounce [animation-delay:0.15s] h-5" />
                    </div>

                    <h3 className="text-base sm:text-xl font-black text-white tracking-tight flex items-center gap-2">
                      <span className="bg-gradient-to-r from-cyan-400 via-blue-400 to-indigo-400 bg-clip-text text-transparent">
                        StrangerLink
                      </span>
                      <span>Audio & Text Mode</span>
                      <span className="text-[9px] font-mono font-bold text-cyan-400/80 border border-cyan-500/30 px-1 py-0.2 rounded">
                        TM
                      </span>
                    </h3>

                    <p className="text-xs text-gray-400 max-w-sm mt-1.5 leading-relaxed">
                      Encrypted browser-to-browser voice audio & instant P2P messaging. Camera disabled for total privacy.
                    </p>

                    <div className="mt-4 flex items-center gap-2 text-[11px] text-gray-500 font-mono">
                      <span className="w-2 h-2 rounded-full bg-cyan-500 animate-ping" />
                      <span>WebRTC P2P Voice Ready</span>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* In-Call & Match Controls Bar */}
            <div className={`border rounded-2xl shadow-md p-1 ${
              isLight ? "bg-white border-slate-200" : "bg-slate-900 border-slate-800"
            }`}>
              <Controls
                isConnected={isConnected}
                isSearching={isSearching}
                isMuted={isMuted}
                isCamOff={isCamOff}
                mode={mode}
                hasLocalStream={hasLocalStream}
                onStart={handleStart}
                onNext={handleNext}
                onStop={handleStop}
                onToggleMute={toggleMute}
                onToggleCamera={toggleCamera}
                onReport={() => setShowReport(true)}
                onVIP={() => setShowPremium(true)}
                isVIP={isVIP}
              />
            </div>

            {/* In-Built Sponsor Advertisement (Visible on all screens) */}
            <div className="w-full">
              <AdBanner
                type="leaderboard"
                theme={theme}
                onOpenVIP={() => setShowPremium(true)}
              />
            </div>
          </div>

          {/* ── Right Column: Chat & Stickers (4 cols on Desktop) ── */}
          <div
            className={`flex flex-col gap-3 min-w-0 ${
              mobileTab === "chat" ? "flex lg:col-span-4" : "hidden lg:flex lg:col-span-4"
            }`}
          >
            {/* Realtime P2P Chat Box */}
            <div className={`flex-1 border rounded-3xl overflow-hidden shadow-xl flex flex-col min-h-[380px] lg:min-h-0 ${
              isLight ? "bg-white border-slate-200" : "bg-slate-900 border-slate-800"
            }`}>
              <TextChat
                messages={messages}
                onSend={handleSendMessage}
                dataChannelOpen={dataChannelOpen}
                mode={mode}
              />
            </div>

            {/* Gifts & Coins Tray */}
            <div className={`border rounded-2xl p-1 shadow-md ${
              isLight ? "bg-white border-slate-200" : "bg-slate-900 border-slate-800"
            }`}>
              <GiftPanel
                coins={coins}
                onUpdateCoins={(c) => setCoins((prev) => Math.max(0, prev + c))}
                onSendSticker={handleSendSticker}
                isConnected={isConnected}
              />
            </div>
          </div>
        </div>
      </main>

      {/* ── Footer ───────────────────────────────────────── */}
      <footer className={`border-t px-4 py-3.5 mt-auto transition-colors ${
        isLight ? "bg-white/90 border-slate-200 text-slate-600" : "bg-slate-900/80 border-slate-800/80 text-gray-400"
      }`}>
        <div className="max-w-[1700px] mx-auto flex flex-col md:flex-row items-center justify-between gap-3 text-xs">
          <div className="flex flex-col sm:flex-row items-center gap-2 sm:gap-4 text-center sm:text-left">
            <p>© 2026 StrangerLink™. Peer-to-Peer 1-on-1 Video Chat. Adults 18+ only.</p>
            <span className="hidden sm:inline text-gray-500">•</span>
            {/* Advertising Contact & Inquiry Button */}
            <button
              onClick={() => setShowAdvertiseModal(true)}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-brand-500/10 hover:bg-brand-500/20 text-brand-500 border border-brand-500/20 font-bold transition-all cursor-pointer"
              title="Click to view advertising options and contact info"
            >
              <Megaphone className="w-3.5 h-3.5 text-brand-500" />
              <span>Place Your Ad / Web App Quote:</span>
              <span className="font-mono text-[11px] underline">stangerlink.official@gmail.com</span>
            </button>
          </div>

          <div className="flex items-center gap-4 text-[11px]">
            <a
              href="mailto:stangerlink.official@gmail.com?subject=General%20Contact%20-%20StrangerLink"
              className="hover:underline transition-colors"
            >
              Contact Support
            </a>
            <button onClick={() => setAppState(STATE.GATE)} className="hover:underline transition-colors">
              Terms of Service
            </button>
            <a href="#" className="hover:underline transition-colors">
              Privacy Policy
            </a>
          </div>
        </div>
      </footer>

      {/* ── Modals & Dialogs ──────────────────────────────── */}
      {showAdvertiseModal && (
        <AdvertiseModal
          onClose={() => setShowAdvertiseModal(false)}
          theme={theme}
        />
      )}

      {showInterstitial && (
        <InterstitialAd
          onComplete={() => {
            setShowInterstitial(false);
            signaling.skip(mode);
          }}
          onSkipVIP={() => {
            setShowInterstitial(false);
            setShowPremium(true);
          }}
          isVIP={isVIP}
        />
      )}

      {showPremium && (
        <PremiumModal
          onClose={() => setShowPremium(false)}
          onPurchase={handleVIPPurchase}
          fingerprint={myFingerprintRef.current}
        />
      )}

      {showReport && (
        <ReportModal
          onReport={handleReport}
          onClose={() => setShowReport(false)}
        />
      )}

      {/* ── In-Page Floating Popup Advertisement ─────────── */}
      {!isVIP && (
        <AdPopup
          initialDelaySec={5}
          repeatIntervalSec={35}
          theme={theme}
        />
      )}
    </div>
  );
}
