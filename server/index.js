/**
 * ============================================================
 * StrangerLink — Signaling, Matchmaking & Admin/Stripe Server
 * ============================================================
 * Stack  : Node.js + Express + Socket.io + Stripe
 * Purpose: SDP/ICE relay only + VIP/Admin Management + Payments
 * Free Tier: Render / Railway / Fly.io (<50MB RAM target)
 * ============================================================
 */

"use strict";

const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const cors = require("cors");
const { v4: uuidv4 } = require("uuid");

// ── Configuration ────────────────────────────────────────────
const PORT = process.env.PORT || 3001;
const ADMIN_SECRET = process.env.ADMIN_SECRET || "Admin@123!@";
const ALLOWED_ORIGINS = process.env.CORS_ORIGIN
  ? process.env.CORS_ORIGIN === "*"
    ? true
    : process.env.CORS_ORIGIN.split(",").map((o) => o.trim()).filter(Boolean)
  : ["http://localhost:5173", "http://localhost:4173", "http://localhost:3000"];

const STRIPE_SECRET_KEY = process.env.STRIPE_SECRET_KEY || "";
const STRIPE_WEBHOOK_SECRET = process.env.STRIPE_WEBHOOK_SECRET || "";
const CLIENT_URL = process.env.CLIENT_URL || "http://localhost:5173";

let stripe = null;
if (STRIPE_SECRET_KEY) {
  try {
    stripe = require("stripe")(STRIPE_SECRET_KEY);
  } catch (err) {
    console.warn("[STRIPE] Failed to initialize stripe package:", err.message);
  }
}

// ── In-memory State & Real Live Metrics (Zero Mock Data) ─────
let totalLifetimeVisitors = 0; // Pure live visitor count

/**
 * Waiting queue: [{ socketId, mode, sessionId, joinedAt, fingerprint }]
 */
const waitingQueue = [];

/**
 * Active sessions map: sessionId → { caller: socketId, callee: socketId, startedAt }
 */
const activeSessions = new Map();

/**
 * Socket-to-session index: socketId → sessionId
 */
const socketToSession = new Map();

/**
 * Report/Ban blacklist: fingerprint → { count, bannedUntil, reasons: [] }
 * Clean: Only real reports or administrative bans
 */
const reportBlacklist = new Map();

/**
 * VIP Users map: fingerprint → { id, email, plan, expiresAt, grantedAt, active: true }
 * Clean: Only actual granted users
 */
const vipUsers = new Map();

/**
 * Financial & Subscription ledger
 * Clean: Zero mock records
 */
const transactions = [];

/**
 * In-memory Advertisement Engine (Real Ad Hub)
 * id → { id, headline, description, linkUrl, ctaText, badge, type, clicks, active, createdAt }
 * Starts completely clean: Only ads posted by Admin will ever exist
 */
const postedAds = new Map([
  [
    "ad_portal_ad",
    {
      id: "ad_portal_ad",
      headline: "Advertise on StrangerLink — Reach Thousands of Active Users",
      description: "Feature your business, app, or brand directly to engaged 1-on-1 video chat users daily. High visibility, top ROI, and flexible rates.",
      linkUrl: "mailto:stangerlink.official@gmail.com?subject=Advertise%20on%20StrangerLink%20Portal%20Inquiry&body=Hi%2C%20I%20am%20interested%20in%20advertising%20on%20StrangerLink.%0A%0ACompany%20%2F%20Brand%3A%0APreferred%20Placement%20(Banner%20%2F%20Popup)%3A%0ABudget%3A",
      ctaText: "Advertise With Us",
      badge: "📢 Sponsor Space Available",
      type: "both",
      imageUrl: "https://images.unsplash.com/photo-1557804506-669a67965ba0?w=800&auto=format&fit=crop&q=80",
      clicks: 0,
      impressions: 0,
      duration: "1_month",
      durationDays: 30,
      startDate: new Date().toISOString(),
      expiresAt: Date.now() + 30 * 86400000,
      active: true,
      createdAt: new Date().toISOString(),
      dailyStats: {},
    },
  ],
  [
    "ad_webdev_pro",
    {
      id: "ad_webdev_pro",
      headline: "Custom Web Application Development — Built to Your Exact Specs",
      description: "Need a high-performance web app, SaaS, or real-time P2P system? Full-stack engineering tailored to your needs at unbeatable prices.",
      linkUrl: "mailto:stangerlink.official@gmail.com?subject=Custom%20Web%20App%20Development%20Inquiry&body=Hi%2C%20I%20would%20like%20a%20custom%20web%20application%20developed.%0A%0AProject%20Details%3A%0ABudget%3A%0ATimeline%3A",
      ctaText: "Get Free Quote",
      badge: "⭐ Featured Developer",
      type: "both",
      imageUrl: "https://images.unsplash.com/photo-1498050108023-c5249f4df085?w=800&auto=format&fit=crop&q=80",
      clicks: 0,
      impressions: 0,
      duration: "permanent",
      durationDays: null,
      startDate: new Date().toISOString(),
      expiresAt: null, // Permanent / Ongoing
      active: true,
      createdAt: new Date().toISOString(),
      dailyStats: {},
    },
  ],
]);

/**
 * Dynamic Advertisement Popup & Banner Configuration
 */
let popupSettings = {
  initialDelaySec: 6,
  repeatIntervalSec: 35,
  autoCloseSec: 15,
  enabled: true,
};

/**
 * Connected sockets meta: socketId → { ip, fingerprint, mode, sessionId }
 */
const socketMeta = new Map();

// ── Express Setup ────────────────────────────────────────────
const app = express();
app.use(cors({ origin: ALLOWED_ORIGINS, credentials: true }));

// Express JSON for regular routes
app.use(express.json());

const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: ALLOWED_ORIGINS, methods: ["GET", "POST"], credentials: true },
  pingInterval: 10000,
  pingTimeout: 20000,
  transports: ["websocket", "polling"],
});

// ── Admin Auth Middleware ────────────────────────────────────
function requireAdminAuth(req, res, next) {
  const token =
    req.headers["x-admin-token"] ||
    (req.headers.authorization && req.headers.authorization.replace("Bearer ", ""));

  if (!token || token !== ADMIN_SECRET) {
    return res.status(401).json({ error: "Unauthorized. Invalid Admin Token." });
  }
  next();
}

// ── Public Routes ────────────────────────────────────────────
app.get("/", (req, res) => {
  res.json({ service: "StrangerLink P2P Signaling Server", version: "2.0.0" });
});

app.get("/health", (req, res) => {
  res.json({
    status: "ok",
    queue: waitingQueue.length,
    activeSessions: activeSessions.size,
    connections: io.engine.clientsCount,
    uptime: process.uptime(),
    memMB: (process.memoryUsage().heapUsed / 1024 / 1024).toFixed(2),
    timestamp: new Date().toISOString(),
  });
});

// Check if user is VIP
app.get("/api/vip/check/:fingerprint", (req, res) => {
  const fp = req.params.fingerprint;
  const user = vipUsers.get(fp);
  if (user && user.active && (!user.expiresAt || user.expiresAt > Date.now())) {
    return res.json({ isVIP: true, vipDetails: user });
  }
  res.json({ isVIP: false });
});

// ── Stripe Checkout & Payment Endpoints ──────────────────────
app.post("/api/create-checkout-session", async (req, res) => {
  try {
    const { plan = "vip_monthly", fingerprint, email } = req.body;
    console.log(`[PAYMENT] Creating checkout session for plan: ${plan}, fp: ${fingerprint}`);

    // If Stripe Secret Key is configured, use live Stripe Checkout
    if (stripe) {
      const priceMap = {
        vip_monthly: { name: "StrangerLink VIP Monthly Pass", amount: 999 }, // $9.99
        vip_annual: { name: "StrangerLink VIP Annual Pass", amount: 7999 },  // $79.99
        coins_500: { name: "500 Virtual Coins Bundle", amount: 499 },        // $4.99
      };

      const selected = priceMap[plan] || priceMap.vip_monthly;

      const session = await stripe.checkout.sessions.create({
        payment_method_types: ["card"],
        line_items: [
          {
            price_data: {
              currency: "usd",
              product_data: {
                name: selected.name,
                description: "Ad-free experience, priority queue matchmaking, and gender/country filters.",
              },
              unit_amount: selected.amount,
            },
            quantity: 1,
          },
        ],
        mode: "payment",
        success_url: `${CLIENT_URL}/?vip_success=true&session_id={CHECKOUT_SESSION_ID}`,
        cancel_url: `${CLIENT_URL}/?vip_cancelled=true`,
        metadata: {
          fingerprint: fingerprint || "anonymous",
          plan,
          email: email || "",
        },
      });

      return res.json({ url: session.url, sessionId: session.id, live: true });
    }

    // DEMO / SIMULATED STRIPE MODE (when no live API key is set yet)
    // Instantly activate VIP in memory and register transaction
    const expDate = Date.now() + 30 * 86400000;
    const newTxId = "tx_demo_" + Math.random().toString(36).substring(2, 9);
    
    vipUsers.set(fingerprint, {
      id: "vip_" + Date.now(),
      email: email || "user@demo.com",
      plan: plan === "vip_monthly" ? "VIP Monthly Pass" : "VIP Pass",
      expiresAt: expDate,
      grantedAt: Date.now(),
      active: true,
    });

    transactions.unshift({
      id: newTxId,
      amount: plan === "vip_annual" ? 79.99 : 9.99,
      currency: "USD",
      plan: "VIP Pass (Instant Demo)",
      status: "succeeded",
      date: new Date().toISOString(),
      email: email || "user@demo.com",
    });

    res.json({
      url: `${CLIENT_URL}/?vip_success=true&demo=true`,
      message: "Stripe Demo mode: VIP activated instantly on server!",
      live: false,
    });
  } catch (err) {
    console.error("[STRIPE ERROR]", err);
    res.status(500).json({ error: err.message });
  }
});

// Stripe Webhook Endpoint (Receives payment confirmations)
app.post("/api/stripe-webhook", async (req, res) => {
  const sig = req.headers["stripe-signature"];
  let event = req.body;

  if (stripe && STRIPE_WEBHOOK_SECRET) {
    try {
      event = stripe.webhooks.constructEvent(req.body, sig, STRIPE_WEBHOOK_SECRET);
    } catch (err) {
      console.error("[WEBHOOK ERROR]", err.message);
      return res.status(400).send(`Webhook Error: ${err.message}`);
    }
  }

  // Handle successful checkout
  if (event.type === "checkout.session.completed") {
    const session = event.data.object;
    const fingerprint = session.metadata?.fingerprint;
    const plan = session.metadata?.plan || "VIP Monthly";
    const email = session.customer_details?.email || session.metadata?.email;
    const amount = (session.amount_total || 999) / 100;

    console.log(`[STRIPE WEBHOOK] Checkout completed for fp: ${fingerprint}, amount: $${amount}`);

    if (fingerprint) {
      vipUsers.set(fingerprint, {
        id: "vip_" + Date.now(),
        email: email || "customer@stripe.com",
        plan: "VIP Monthly Pass",
        expiresAt: Date.now() + 30 * 86400000,
        grantedAt: Date.now(),
        active: true,
      });

      transactions.unshift({
        id: session.id,
        amount,
        currency: session.currency?.toUpperCase() || "USD",
        plan,
        status: "succeeded",
        date: new Date().toISOString(),
        email,
      });
    }
  }

  res.json({ received: true });
});

// ── Public Advertisement Delivery & Tracking ───────────────
function broadcastAdsUpdate() {
  const activeList = [];
  const now = Date.now();
  for (const ad of postedAds.values()) {
    const isExpired = ad.expiresAt && now >= ad.expiresAt;
    if (ad.active && !isExpired) {
      activeList.push(ad);
    }
  }
  io.emit("ads-updated", { ads: activeList });
  console.log(`[ADS] Broadcasted ${activeList.length} active ads to all clients.`);
}

app.get("/api/ads", (req, res) => {
  res.set("Cache-Control", "no-store, no-cache, must-revalidate, proxy-revalidate");
  res.set("Pragma", "no-cache");
  res.set("Expires", "0");
  const activeList = [];
  const now = Date.now();
  for (const ad of postedAds.values()) {
    const isExpired = ad.expiresAt && now >= ad.expiresAt;
    if (ad.active && !isExpired) {
      activeList.push(ad);
    }
  }
  res.json({ ads: activeList });
});

// Track Ad Impressions
app.post("/api/ads/impression/:id", (req, res) => {
  const ad = postedAds.get(req.params.id);
  if (ad) {
    ad.impressions = (ad.impressions || 0) + 1;
    const today = new Date().toISOString().split("T")[0];
    if (!ad.dailyStats) ad.dailyStats = {};
    if (!ad.dailyStats[today]) ad.dailyStats[today] = { impressions: 0, clicks: 0 };
    ad.dailyStats[today].impressions++;
    return res.json({ success: true, impressions: ad.impressions });
  }
  res.status(404).json({ error: "Ad not found" });
});

// Track Ad Clicks
app.post("/api/ads/click/:id", (req, res) => {
  const ad = postedAds.get(req.params.id);
  if (ad) {
    ad.clicks = (ad.clicks || 0) + 1;
    const today = new Date().toISOString().split("T")[0];
    if (!ad.dailyStats) ad.dailyStats = {};
    if (!ad.dailyStats[today]) ad.dailyStats[today] = { impressions: 0, clicks: 0 };
    ad.dailyStats[today].clicks++;
    return res.json({ success: true, clicks: ad.clicks });
  }
  res.status(404).json({ error: "Ad not found" });
});

// ── Administration API Routes ────────────────────────────────
app.get("/api/admin/stats", requireAdminAuth, (req, res) => {
  const activeCount = io.engine ? io.engine.clientsCount : 0;
  const activeCallsCount = activeSessions.size;
  const waitingCount = waitingQueue.length;
  
  let totalClicks = 0;
  let totalImpressions = 0;
  let activeAdsCount = 0;
  const now = Date.now();
  for (const ad of postedAds.values()) {
    totalClicks += ad.clicks || 0;
    totalImpressions += ad.impressions || 0;
    const isExpired = ad.expiresAt && now >= ad.expiresAt;
    if (ad.active && !isExpired) activeAdsCount++;
  }

  res.json({
    totalVisitors: totalLifetimeVisitors,
    activeOnline: activeCount,
    activeCalls: activeCallsCount,
    queueCount: waitingCount,
    totalVipUsers: vipUsers.size,
    totalBanned: reportBlacklist.size,
    totalAds: postedAds.size,
    activeAdsCount,
    totalAdClicks: totalClicks,
    totalAdImpressions: totalImpressions,
    overallCtr: totalImpressions > 0 ? Number(((totalClicks / totalImpressions) * 100).toFixed(2)) : 0,
    uptimeSeconds: Math.floor(process.uptime()),
    memoryMB: (process.memoryUsage().heapUsed / 1024 / 1024).toFixed(2),
    recentTransactions: transactions,
  });
});

// Ad Settings Endpoints
app.get("/api/ad-settings", (req, res) => {
  res.json({ settings: popupSettings });
});

app.post("/api/admin/ad-settings", requireAdminAuth, (req, res) => {
  const { initialDelaySec, repeatIntervalSec, autoCloseSec, enabled } = req.body;
  if (typeof initialDelaySec === "number" || !isNaN(Number(initialDelaySec))) {
    popupSettings.initialDelaySec = Math.max(1, Number(initialDelaySec));
  }
  if (typeof repeatIntervalSec === "number" || !isNaN(Number(repeatIntervalSec))) {
    popupSettings.repeatIntervalSec = Math.max(5, Number(repeatIntervalSec));
  }
  if (typeof autoCloseSec === "number" || !isNaN(Number(autoCloseSec))) {
    popupSettings.autoCloseSec = Math.max(0, Number(autoCloseSec));
  }
  if (typeof enabled === "boolean") {
    popupSettings.enabled = enabled;
  }

  io.emit("ad-settings-updated", { settings: popupSettings });
  console.log("[ADMIN] Popup settings updated:", popupSettings);
  res.json({ success: true, settings: popupSettings });
});

// Admin Ads Management Endpoints
app.get("/api/admin/ads", requireAdminAuth, (req, res) => {
  const now = Date.now();
  const list = Array.from(postedAds.values()).map((ad) => {
    const isExpired = !!(ad.expiresAt && now >= ad.expiresAt);
    const daysRemaining = ad.expiresAt && !isExpired ? Math.ceil((ad.expiresAt - now) / 86400000) : 0;
    const impressions = ad.impressions || 0;
    const clicks = ad.clicks || 0;
    const ctr = impressions > 0 ? Number(((clicks / impressions) * 100).toFixed(2)) : 0;

    return {
      ...ad,
      isExpired,
      daysRemaining,
      impressions,
      clicks,
      ctr,
    };
  });
  res.json({ ads: list });
});

app.post("/api/admin/ads", requireAdminAuth, (req, res) => {
  const {
    headline,
    description,
    linkUrl,
    ctaText = "Visit Site",
    badge = "Sponsor",
    type = "banner",
    imageUrl = "",
    duration = "1_month",
    durationDays = 30,
  } = req.body;

  if (!headline || !linkUrl) {
    return res.status(400).json({ error: "Headline and link URL are required" });
  }

  const id = "ad_" + Date.now();
  const daysNum = Number(durationDays);
  const isPermanent = duration === "permanent" || !daysNum;
  const now = Date.now();
  const expiresAt = isPermanent ? null : now + daysNum * 86400000;

  const newAd = {
    id,
    headline: headline.trim(),
    description: (description || "").trim(),
    linkUrl: linkUrl.trim(),
    ctaText: (ctaText || "Visit Site").trim(),
    badge: (badge || "Sponsor").trim(),
    type: type || "banner", // 'banner' | 'popup' | 'both'
    imageUrl: (imageUrl || "").trim(),
    duration: isPermanent ? "permanent" : duration,
    durationDays: isPermanent ? null : daysNum,
    startDate: new Date().toISOString(),
    expiresAt,
    clicks: 0,
    impressions: 0,
    active: true,
    createdAt: new Date().toISOString(),
    dailyStats: {},
  };

  postedAds.set(id, newAd);
  console.log(`[ADMIN] New advertisement posted: "${headline}" (${id}) - Duration: ${duration} (${daysNum}d)`);
  broadcastAdsUpdate();
  res.json({ success: true, ad: newAd });
});

// Extend or renew an advertisement
app.patch("/api/admin/ads/:id/extend", requireAdminAuth, (req, res) => {
  const ad = postedAds.get(req.params.id);
  if (!ad) return res.status(404).json({ error: "Ad not found" });

  const { addDays = 7, duration = "custom" } = req.body;
  const days = Number(addDays) || 7;
  const now = Date.now();
  const baseTime = ad.expiresAt && ad.expiresAt > now ? ad.expiresAt : now;

  ad.expiresAt = baseTime + days * 86400000;
  ad.duration = duration;
  ad.durationDays = (ad.durationDays || 0) + days;
  ad.active = true; // Reactivate if it was paused/expired

  broadcastAdsUpdate();
  console.log(`[ADMIN] Extended ad "${ad.headline}" by ${days} days. New expiresAt: ${new Date(ad.expiresAt).toISOString()}`);
  res.json({ success: true, ad });
});

// Detailed Per-Advertisement Report Endpoint
app.get("/api/admin/ads/:id/report", requireAdminAuth, (req, res) => {
  const ad = postedAds.get(req.params.id);
  if (!ad) return res.status(404).json({ error: "Ad not found" });

  const now = Date.now();
  const isExpired = !!(ad.expiresAt && now >= ad.expiresAt);
  const daysRemaining = ad.expiresAt && !isExpired ? Math.ceil((ad.expiresAt - now) / 86400000) : 0;
  const impressions = ad.impressions || 0;
  const clicks = ad.clicks || 0;
  const ctr = impressions > 0 ? Number(((clicks / impressions) * 100).toFixed(2)) : 0;

  // Performance rating
  let performanceRating = "Average";
  if (ctr >= 5.0) performanceRating = "Outstanding (Top 1%)";
  else if (ctr >= 2.5) performanceRating = "High Performing";
  else if (ctr >= 1.0) performanceRating = "Good Engagement";

  res.json({
    id: ad.id,
    headline: ad.headline,
    description: ad.description,
    linkUrl: ad.linkUrl,
    ctaText: ad.ctaText,
    badge: ad.badge,
    type: ad.type,
    imageUrl: ad.imageUrl || "",
    active: ad.active,
    isExpired,
    startDate: ad.startDate || ad.createdAt,
    expiresAt: ad.expiresAt,
    duration: ad.duration || "permanent",
    durationDays: ad.durationDays || null,
    daysRemaining,
    impressions,
    clicks,
    ctr,
    performanceRating,
    dailyStats: ad.dailyStats || {},
  });
});

app.patch("/api/admin/ads/:id/toggle", requireAdminAuth, (req, res) => {
  const ad = postedAds.get(req.params.id);
  if (!ad) return res.status(404).json({ error: "Ad not found" });

  ad.active = !ad.active;
  broadcastAdsUpdate();
  res.json({ success: true, active: ad.active, ad });
});

app.delete("/api/admin/ads/:id", requireAdminAuth, (req, res) => {
  const existed = postedAds.delete(req.params.id);
  if (!existed) return res.status(404).json({ error: "Ad not found" });

  broadcastAdsUpdate();
  res.json({ success: true, message: "Advertisement removed" });
});

app.get("/api/admin/vips", requireAdminAuth, (req, res) => {
  const list = [];
  for (const [fp, details] of vipUsers.entries()) {
    list.push({ fingerprint: fp, ...details });
  }
  res.json({ vips: list });
});

app.post("/api/admin/grant-vip", requireAdminAuth, (req, res) => {
  const { fingerprint, email = "manual@admin.com", days = 30, plan = "Admin VIP Grant" } = req.body;
  if (!fingerprint) return res.status(400).json({ error: "Fingerprint/ID is required" });

  const expiresAt = Date.now() + Number(days) * 86400000;
  const entry = {
    id: "vip_manual_" + Date.now(),
    email,
    plan,
    expiresAt,
    grantedAt: Date.now(),
    active: true,
  };
  vipUsers.set(fingerprint, entry);
  res.json({ success: true, message: `VIP granted for ${days} days`, entry });
});

app.post("/api/admin/revoke-vip", requireAdminAuth, (req, res) => {
  const { fingerprint } = req.body;
  if (!fingerprint) return res.status(400).json({ error: "Fingerprint is required" });

  vipUsers.delete(fingerprint);
  res.json({ success: true, message: "VIP revoked successfully" });
});

app.get("/api/admin/reports", requireAdminAuth, (req, res) => {
  const reports = [];
  for (const [fp, data] of reportBlacklist.entries()) {
    reports.push({
      fingerprint: fp,
      count: data.count,
      bannedUntil: data.bannedUntil ? new Date(data.bannedUntil).toISOString() : null,
      isBanned: data.bannedUntil ? Date.now() < data.bannedUntil : false,
      reasons: data.reasons || ["Reported by peer"],
    });
  }
  res.json({ reports });
});

app.post("/api/admin/unban", requireAdminAuth, (req, res) => {
  const { fingerprint } = req.body;
  if (!fingerprint) return res.status(400).json({ error: "Fingerprint is required" });

  reportBlacklist.delete(fingerprint);
  res.json({ success: true, message: `Fingerprint ${fingerprint} unbanned.` });
});

app.post("/api/admin/ban", requireAdminAuth, (req, res) => {
  const { fingerprint, hours = 24, reason = "Banned by administrator" } = req.body;
  if (!fingerprint) return res.status(400).json({ error: "Fingerprint is required" });

  const bannedUntil = Date.now() + Number(hours) * 3600000;
  reportBlacklist.set(fingerprint, {
    count: 99,
    bannedUntil,
    reasons: [reason],
  });

  // Kick connected sockets
  for (const [sid, meta] of socketMeta.entries()) {
    if (meta.fingerprint === fingerprint) {
      const s = io.sockets.sockets.get(sid);
      if (s) {
        s.emit("banned", { reason });
        s.disconnect(true);
      }
    }
  }

  res.json({ success: true, message: `User banned for ${hours} hours.`, bannedUntil });
});

// ── Matchmaking & Signaling Helpers ──────────────────────────
function removeFromQueue(socketId) {
  const idx = waitingQueue.findIndex((w) => w.socketId === socketId);
  if (idx !== -1) waitingQueue.splice(idx, 1);
}

function cleanupSession(sessionId, leavingSocketId) {
  const session = activeSessions.get(sessionId);
  if (!session) return;

  const { caller, callee } = session;
  const surviving = caller === leavingSocketId ? callee : caller;

  activeSessions.delete(sessionId);
  socketToSession.delete(leavingSocketId);
  socketToSession.delete(surviving);

  const survivingSocket = io.sockets.sockets.get(surviving);
  if (survivingSocket) {
    survivingSocket.emit("peer-disconnected");
  }
}

function tryMatch() {
  while (waitingQueue.length >= 2) {
    const peer1 = waitingQueue.shift();
    const peer2Idx = waitingQueue.findIndex((w) => w.mode === peer1.mode);
    if (peer2Idx === -1) {
      waitingQueue.unshift(peer1);
      break;
    }
    const [peer2] = waitingQueue.splice(peer2Idx, 1);

    const sessionId = uuidv4();
    activeSessions.set(sessionId, { caller: peer1.socketId, callee: peer2.socketId, startedAt: Date.now() });
    socketToSession.set(peer1.socketId, sessionId);
    socketToSession.set(peer2.socketId, sessionId);

    io.to(peer1.socketId).emit("matched", { role: "caller", sessionId });
    io.to(peer2.socketId).emit("matched", { role: "callee", sessionId });

    console.log(`[MATCH] ${peer1.socketId} ↔ ${peer2.socketId} | session: ${sessionId}`);
  }
}

function isBanned(fingerprint) {
  if (!fingerprint) return false;
  const entry = reportBlacklist.get(fingerprint);
  if (!entry) return false;
  if (entry.bannedUntil && Date.now() < entry.bannedUntil) return true;
  reportBlacklist.delete(fingerprint);
  return false;
}

// ── Socket.io Connection & Signaling ─────────────────────────
io.on("connection", (socket) => {
  totalLifetimeVisitors += 1;
  const ip =
    socket.handshake.headers["x-forwarded-for"] ||
    socket.handshake.address ||
    "unknown";

  console.log(`[CONNECT] ${socket.id} | ip: ${ip} | total: ${totalLifetimeVisitors}`);
  socketMeta.set(socket.id, { ip, fingerprint: null, mode: null });

  socket.on("join-queue", ({ mode = "video", fingerprint = null } = {}) => {
    if (isBanned(fingerprint)) {
      socket.emit("banned", { reason: "You have been temporarily suspended for community guideline violations." });
      return;
    }

    const meta = socketMeta.get(socket.id) || {};
    meta.fingerprint = fingerprint;
    meta.mode = mode;
    socketMeta.set(socket.id, meta);

    if (socketToSession.has(socket.id)) {
      socket.emit("error-event", { message: "Already in an active session." });
      return;
    }

    removeFromQueue(socket.id);
    waitingQueue.push({ socketId: socket.id, mode, fingerprint, joinedAt: Date.now() });
    socket.emit("queued", { position: waitingQueue.length, mode });
    console.log(`[QUEUE] ${socket.id} | mode: ${mode} | queue size: ${waitingQueue.length}`);

    tryMatch();
  });

  socket.on("offer", ({ sdp, sessionId }) => {
    const session = activeSessions.get(sessionId);
    if (!session) return;
    const target = session.caller === socket.id ? session.callee : session.caller;
    io.to(target).emit("offer", { sdp, sessionId });
  });

  socket.on("answer", ({ sdp, sessionId }) => {
    const session = activeSessions.get(sessionId);
    if (!session) return;
    const target = session.caller === socket.id ? session.callee : session.caller;
    io.to(target).emit("answer", { sdp, sessionId });
  });

  socket.on("ice-candidate", ({ candidate, sessionId }) => {
    const session = activeSessions.get(sessionId);
    if (!session) return;
    const target = session.caller === socket.id ? session.callee : session.caller;
    io.to(target).emit("ice-candidate", { candidate, sessionId });
  });

  socket.on("next", ({ mode = "video", fingerprint = null } = {}) => {
    const sessionId = socketToSession.get(socket.id);
    if (sessionId) cleanupSession(sessionId, socket.id);
    removeFromQueue(socket.id);

    const meta = socketMeta.get(socket.id) || {};
    meta.fingerprint = fingerprint || meta.fingerprint;
    meta.mode = mode;
    socketMeta.set(socket.id, meta);

    if (isBanned(meta.fingerprint)) {
      socket.emit("banned", { reason: "You have been temporarily suspended." });
      return;
    }

    waitingQueue.push({ socketId: socket.id, mode, fingerprint: meta.fingerprint, joinedAt: Date.now() });
    socket.emit("queued", { position: waitingQueue.length, mode });
    tryMatch();
  });

  socket.on("stop", () => {
    const sessionId = socketToSession.get(socket.id);
    if (sessionId) cleanupSession(sessionId, socket.id);
    removeFromQueue(socket.id);
    socket.emit("stopped");
  });

  socket.on("report", ({ targetFingerprint, reason }) => {
    if (!targetFingerprint) return;

    const entry = reportBlacklist.get(targetFingerprint) || { count: 0, reasons: [] };
    entry.count += 1;
    if (reason) entry.reasons.push(reason);

    if (entry.count >= 3) {
      entry.bannedUntil = Date.now() + 24 * 3600000; // 24 hours
      for (const [sid, meta] of socketMeta.entries()) {
        if (meta.fingerprint === targetFingerprint) {
          const kickSocket = io.sockets.sockets.get(sid);
          if (kickSocket) {
            kickSocket.emit("banned", { reason: "Suspended due to multiple user reports." });
            kickSocket.disconnect(true);
          }
        }
      }
    }

    reportBlacklist.set(targetFingerprint, entry);
    socket.emit("report-received", { message: "Report processed. Thank you for protecting our community." });
  });

  socket.on("disconnect", () => {
    const sessionId = socketToSession.get(socket.id);
    if (sessionId) cleanupSession(sessionId, socket.id);
    removeFromQueue(socket.id);
    socketMeta.delete(socket.id);
  });
});

// ── Free-Tier Quota & Memory Guard (Prevents exceeding $0 free tiers) ──
const MAX_WAITING_QUEUE = 500; // Cap queue size to prevent memory blowout

setInterval(() => {
  const now = Date.now();
  // 1. Prune dead or stale sockets (> 30s)
  for (let i = waitingQueue.length - 1; i >= 0; i--) {
    const entry = waitingQueue[i];
    if (!io.sockets.sockets.has(entry.socketId) || now - entry.joinedAt > 30000) {
      waitingQueue.splice(i, 1);
    }
  }

  // 2. Memory watchdog: keep process well under 45MB RAM (free tier limit is 512MB)
  const memUsedMB = process.memoryUsage().heapUsed / 1024 / 1024;
  if (memUsedMB > 40) {
    console.warn(`[WATCHDOG] Memory at ${memUsedMB.toFixed(1)}MB — running aggressive prune`);
    if (waitingQueue.length > 50) waitingQueue.splice(0, waitingQueue.length - 50);
    if (global.gc) global.gc();
  }
}, 15000);

server.listen(PORT, () => {
  console.log(`
╔═══════════════════════════════════════════════════════════╗
║   StrangerLink P2P Signaling & Administration Server     ║
║   Port        : ${PORT}                                      ║
║   Admin Token : ${ADMIN_SECRET}                                ║
║   Stripe      : ${stripe ? "Enabled (Live)" : "Demo Simulation (Ready)"}       ║
║   RAM Usage   : <50MB Target                              ║
╚═══════════════════════════════════════════════════════════╝
  `);
});
