/**
 * useSignaling — Socket.io client hook
 * Manages connection to the signaling server and all
 * socket event handling for matchmaking and SDP relay.
 */
import { useEffect, useRef, useCallback, useState } from "react";
import { io } from "socket.io-client";
import { getFingerprint } from "../utils/fingerprint";

const SERVER_URL =
  import.meta.env.VITE_SIGNALING_URL || "http://localhost:3001";

export function useSignaling({ onMatched, onOffer, onAnswer, onIceCandidate, onPeerDisconnected, onBanned }) {
  const socketRef = useRef(null);
  const [connected, setConnected] = useState(false);
  const [error, setError] = useState(null);

  // Initialize socket connection once
  useEffect(() => {
    const socket = io(SERVER_URL, {
      transports: ["websocket", "polling"],
      autoConnect: true,
      reconnection: true,
      reconnectionAttempts: 10,
      reconnectionDelay: 1000,
    });

    socketRef.current = socket;

    socket.on("connect", () => {
      console.log("[Signal] Connected:", socket.id);
      setConnected(true);
      setError(null);
    });

    socket.on("disconnect", (reason) => {
      console.log("[Signal] Disconnected:", reason);
      setConnected(false);
    });

    socket.on("connect_error", (err) => {
      console.error("[Signal] Connection error:", err.message);
      setError("Cannot reach signaling server. Is it running?");
    });

    // ── Matchmaking events ──
    socket.on("matched", (data) => {
      console.log("[Signal] Matched:", data);
      onMatched?.(data);
    });

    socket.on("queued", (data) => {
      console.log("[Signal] In queue:", data);
    });

    // ── WebRTC relay events ──
    socket.on("offer", (data) => onOffer?.(data));
    socket.on("answer", (data) => onAnswer?.(data));
    socket.on("ice-candidate", (data) => onIceCandidate?.(data));

    // ── Peer events ──
    socket.on("peer-disconnected", () => {
      console.log("[Signal] Peer disconnected");
      onPeerDisconnected?.();
    });

    socket.on("stopped", () => {
      console.log("[Signal] Stopped");
    });

    // ── Safety events ──
    socket.on("banned", (data) => {
      console.warn("[Signal] Banned:", data.reason);
      onBanned?.(data);
    });

    socket.on("report-received", (data) => {
      console.log("[Signal]", data.message);
    });

    // ── Live Ad Engine events ──
    socket.on("ads-updated", (data) => {
      console.log("[Signal] Real-time ads update received:", data);
      window.dispatchEvent(new CustomEvent("sl_ads_updated", { detail: data }));
    });

    socket.on("error-event", (data) => {
      console.error("[Signal] Error:", data.message);
    });

    return () => {
      socket.disconnect();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ── Emit helpers ──────────────────────────────────────────
  const joinQueue = useCallback((mode = "video") => {
    const fingerprint = getFingerprint();
    socketRef.current?.emit("join-queue", { mode, fingerprint });
  }, []);

  const sendOffer = useCallback((sdp, sessionId) => {
    socketRef.current?.emit("offer", { sdp, sessionId });
  }, []);

  const sendAnswer = useCallback((sdp, sessionId) => {
    socketRef.current?.emit("answer", { sdp, sessionId });
  }, []);

  const sendIceCandidate = useCallback((candidate, sessionId) => {
    socketRef.current?.emit("ice-candidate", { candidate, sessionId });
  }, []);

  const skip = useCallback((mode = "video") => {
    const fingerprint = getFingerprint();
    socketRef.current?.emit("next", { mode, fingerprint });
  }, []);

  const stop = useCallback(() => {
    socketRef.current?.emit("stop");
  }, []);

  const reportUser = useCallback((targetFingerprint, reason = "inappropriate") => {
    socketRef.current?.emit("report", { targetFingerprint, reason });
  }, []);

  return {
    connected,
    error,
    joinQueue,
    sendOffer,
    sendAnswer,
    sendIceCandidate,
    skip,
    stop,
    reportUser,
    socketId: socketRef.current?.id,
  };
}
