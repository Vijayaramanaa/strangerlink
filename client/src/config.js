/**
 * Shared API & WebSocket Base URL Configuration
 * Uses VITE_SIGNALING_URL (set in Vercel/Netlify/Render env) or falls back to local dev server.
 */
export const API_BASE =
  import.meta.env.VITE_SIGNALING_URL ||
  import.meta.env.VITE_API_URL ||
  "http://localhost:3001";
