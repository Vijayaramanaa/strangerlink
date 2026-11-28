# StrangerLink — P2P Random Video Chat Platform

> **Production-ready** Omegle-style 1-on-1 random video & text chat built on **WebRTC P2P** (zero media server costs) with built-in monetization.

![StrangerLink](https://img.shields.io/badge/WebRTC-P2P-blue?style=for-the-badge)
![Stack](https://img.shields.io/badge/React-Vite-purple?style=for-the-badge)
![Node](https://img.shields.io/badge/Node.js-Socket.io-green?style=for-the-badge)
![License](https://img.shields.io/badge/18%2B-Adult_Platform-red?style=for-the-badge)

---

## ⚠️ Legal Disclaimer

**StrangerLink is an adult platform (18+).** Before deploying:
1. Consult a lawyer familiar with communications law in your target jurisdiction
2. Understand your obligations under laws like FOSTA-SESTA (US), DSA (EU), and similar
3. Implement proper CSAM reporting procedures (see [NCMEC CyberTipline](https://www.cybertipline.org))
4. Register with any required regulatory bodies in your jurisdiction
5. Maintain proper DMCA/copyright takedown procedures

---

## Architecture

```
Browser A ──── (WebRTC P2P) ──── Browser B
     │                                 │
     └──── Socket.io Signaling ────────┘
                    │
           Node.js (50MB RAM)
         Free-tier compatible
              (Render/Railway)
```

**Zero media bandwidth costs** — all video/audio routes browser-to-browser via WebRTC. The server only exchanges ~1KB of SDP/ICE text to establish the connection.

---

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | Vite + React 18 + Tailwind CSS + Lucide Icons |
| Backend | Node.js + Express + Socket.io |
| P2P Media | WebRTC (`RTCPeerConnection`, `RTCDataChannel`) |
| STUN | Google public STUN servers (free) |
| Monetization | AdSense slots + Stripe mock integration |

---

## Features

### Core
- ✅ Random 1-on-1 video matching queue
- ✅ Caller/callee SDP offer/answer exchange
- ✅ ICE candidate relay via Socket.io
- ✅ RTCDataChannel text chat (zero server cost)
- ✅ Mute mic / disable camera controls
- ✅ Next/Skip with clean teardown
- ✅ Stop/Disconnect exits loop cleanly

### Safety & Legal
- ✅ **18+ Age Verification Modal** (4-checkbox gate, cannot bypass)
- ✅ **Full Terms of Service** (18+ requirement, CSAM policy, liability)
- ✅ **CSAM CyberTipline link** in report flow
- ✅ Persistent "18+ Adult Platform" warning banner
- ✅ Report/Ban user button (fingerprint-based blacklist)
- ✅ Server-side auto-ban after 3 reports (24h)

### Monetization
- ✅ **AdSense banner slots** (leaderboard, sidebar, rectangle)
- ✅ **Interstitial ad** every 4th skip (5-second countdown)
- ✅ **VIP Premium tier** (Stripe mock checkout)
- ✅ **Virtual coins** with sticker gifts (DataChannel delivery)
- ✅ **Ad-Free Pass** (VIP hides all banners/interstitials)
- ✅ **Gender Filter upsell** (VIP gate)

---

## Local Setup

### Prerequisites
- Node.js 18+
- npm 9+

### 1. Clone & Install

```bash
git clone <your-repo-url>
cd omegle-clone

# Install all dependencies (root + server + client)
npm run install:all
```

### 2. Configure Environment

```bash
# Copy the example env file
cp .env.example client/.env

# Edit client/.env with your values
# At minimum, VITE_SIGNALING_URL=http://localhost:3001 (default, no change needed locally)
```

### 3. Start Development Servers

```bash
# Starts BOTH server (port 3001) and client (port 5173) concurrently
npm run dev
```

Open two browser tabs at `http://localhost:5173` — they'll auto-match and establish a P2P connection.

### 4. Test the Pairing State Machine

1. **Tab 1**: Click "Start Video Chat" → allow camera/mic → enters searching state
2. **Tab 2**: Click "Start Video Chat" → allow camera/mic → both tabs instantly match
3. **Video flows**: Remote video appears in both tabs (WebRTC P2P)
4. **Text chat**: Type in the chat panel — messages exchange via DataChannel (no server)
5. **Next/Skip**: Click Next → connection closes, new queue entry created
6. **After 4 skips**: Interstitial ad countdown appears (5 seconds)
7. **Report**: Click the flag icon → reason modal → submits fingerprint report
8. **VIP Demo**: Click VIP button → "Try VIP Demo" → activates VIP mode, hides ads

---

## Deploy Backend — Render (Free Tier)

1. Push your code to GitHub
2. Go to [render.com](https://render.com) → **New → Web Service**
3. Connect your GitHub repository
4. Configure:
   - **Root Directory**: `server`
   - **Build Command**: `npm install`
   - **Start Command**: `node index.js`
   - **Instance Type**: Free (512MB RAM — well above our 50MB target)
5. Add Environment Variables:
   ```
   PORT=10000
   CORS_ORIGIN=https://your-frontend.vercel.app
   ```
6. Deploy → copy the Render URL (e.g., `https://strangerlink-server.onrender.com`)

---

## Deploy Backend — Railway (Free Tier)

```bash
# Install Railway CLI
npm install -g @railway/cli

# Login and deploy
railway login
cd server
railway init
railway up
```

Set env vars in Railway dashboard:
```
PORT=3001
CORS_ORIGIN=https://your-frontend.vercel.app
```

---

## Deploy Frontend — Vercel (Free)

1. Push to GitHub
2. Go to [vercel.com](https://vercel.com) → **New Project** → import your repo
3. Configure:
   - **Framework Preset**: Vite
   - **Root Directory**: `client`
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
4. Add Environment Variables in Vercel dashboard:
   ```
   VITE_SIGNALING_URL=https://your-server.onrender.com
   VITE_ADSENSE_ENABLED=true
   VITE_ADSENSE_CLIENT=ca-pub-XXXXXXXXXXXXXXXXX
   # ... (other vars from .env.example)
   ```
5. Deploy

---

## Deploy Frontend — Netlify (Free)

```bash
# Install Netlify CLI
npm install -g netlify-cli

cd client
npm run build

netlify deploy --prod --dir=dist
```

Set environment variables in Netlify dashboard (Site Settings → Environment Variables).

---

## Plug In Google AdSense

### 1. Get Approved
- Apply at [google.com/adsense](https://www.google.com/adsense)
- **Important**: Disclose adult content in your AdSense application
- AdSense has strict policies on adult content; consider alternatives like **Juicy Ads**, **TrafficJunky**, or **ExoClick** for adult platforms

### 2. Configure
```bash
# In client/.env (or Vercel/Netlify env vars)
VITE_ADSENSE_ENABLED=true
VITE_ADSENSE_CLIENT=ca-pub-1234567890123456

# Get slot IDs from AdSense dashboard → Ads → By ad unit
VITE_AD_SLOT_LEADERBOARD=1234567890
VITE_AD_SLOT_RECTANGLE=0987654321
VITE_AD_SLOT_SIDEBAR=1122334455
```

### 3. Add AdSense Script
Add to `client/index.html` `<head>`:
```html
<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-XXXXXXXXXXXXXXXXX" crossorigin="anonymous"></script>
```

And initialize in your app root:
```js
// In client/src/main.jsx, after render:
(window.adsbygoogle = window.adsbygoogle || []).push({});
```

---

## Plug In Stripe Payments

### 1. Create Products
- Go to [stripe.com/dashboard](https://dashboard.stripe.com) → Products
- Create: "VIP Monthly ($4.99)", "VIP Yearly ($35.99/year)", coin packs
- Get **Payment Link** URLs for each product

### 2. Configure
```bash
# In client/.env
VITE_STRIPE_MONTHLY=https://buy.stripe.com/your_monthly_link
VITE_STRIPE_YEARLY=https://buy.stripe.com/your_yearly_link
VITE_COINS_100=https://buy.stripe.com/your_100_coins
VITE_COINS_500=https://buy.stripe.com/your_500_coins
VITE_COINS_1000=https://buy.stripe.com/your_1000_coins
```

### 3. Post-Purchase Webhook (Optional for real VIP)
For persistent VIP status, implement a Stripe webhook on your server:
```js
// server/webhooks.js
app.post('/stripe-webhook', express.raw({type: 'application/json'}), (req, res) => {
  const event = stripe.webhooks.constructEvent(req.body, req.headers['stripe-signature'], process.env.STRIPE_WEBHOOK_SECRET);
  if (event.type === 'checkout.session.completed') {
    // Issue VIP token to user session
  }
  res.json({received: true});
});
```

---

## Revenue Estimates

| Revenue Stream | Monthly Estimate |
|---|---|
| AdSense (1K DAU, 5 page views) | $50–$200 |
| Adult Ad Networks (higher CPM) | $200–$800 |
| VIP Subscriptions (1% conversion) | $50–$500 |
| Coin Packs (microtransactions) | $20–$200 |
| **Total (at 1K DAU)** | **~$300–$1,700/mo** |

---

## Scaling Beyond Free Tier

When traffic grows:
1. **TURN Server**: Add Twilio TURN ($0.40/GB) for users behind symmetric NAT
2. **Redis**: Replace in-memory queue with Redis for multi-instance signaling
3. **CDN**: Use Cloudflare for static assets
4. **Database**: Add PostgreSQL for user accounts, VIP status persistence

---

## Project Structure

```
omegle-clone/
├── package.json              ← Root: concurrently runner
├── .env.example              ← Environment variable template
├── README.md
├── server/
│   ├── package.json
│   └── index.js              ← Signaling + matchmaking server
└── client/
    ├── package.json
    ├── vite.config.js
    ├── tailwind.config.js
    ├── postcss.config.js
    ├── index.html
    └── src/
        ├── main.jsx
        ├── App.jsx           ← Main orchestrator
        ├── index.css         ← Global styles + Tailwind
        ├── components/
        │   ├── AgeVerificationModal.jsx
        │   ├── VideoPanel.jsx
        │   ├── TextChat.jsx
        │   ├── Controls.jsx
        │   ├── AdBanner.jsx
        │   ├── InterstitialAd.jsx
        │   ├── PremiumModal.jsx
        │   ├── GiftPanel.jsx
        │   └── ReportModal.jsx
        ├── hooks/
        │   ├── useSignaling.js
        │   └── useWebRTC.js
        └── utils/
            ├── iceConfig.js
            └── fingerprint.js
```

---

## Security Considerations

| Threat | Mitigation |
|---|---|
| Minors accessing platform | 4-checkbox age gate + persistent warning banner |
| CSAM | Mandatory CyberTipline links in report flow; auto-ban after reports |
| Harassment | Report button → fingerprint blacklist → 24h auto-ban |
| DDoS on signaling | Rate limiting (add express-rate-limit) |
| IP exposure | WebRTC local candidates can leak IPs; add TURN server to prevent |
| Data breaches | No PII stored server-side; session-only fingerprints |
| XSS | React's JSX escaping; no dangerouslySetInnerHTML usage |

---

## License

MIT License — use freely. See LICENSE file.

> **FINAL NOTE**: Deploying a random chat platform carries legal risks. Ensure you understand your legal obligations, implement proper moderation, and consult legal counsel before launching publicly.
