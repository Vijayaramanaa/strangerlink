/**
 * useWebRTC — RTCPeerConnection lifecycle hook
 * Handles:
 *  - getUserMedia (camera + mic)
 *  - RTCPeerConnection creation with Google STUN servers
 *  - Caller: creates offer → sends via signaling
 *  - Callee: receives offer → creates answer → sends via signaling
 *  - ICE candidate exchange
 *  - RTCDataChannel for text chat (bypasses server)
 *  - Clean teardown on next/stop
 *
 * Uses callback refs (sendOfferRef, etc.) to avoid circular dependency
 * with the signaling hook — refs are set by App.jsx after both hooks init.
 */
import { useRef, useState, useCallback, useEffect } from "react";
import { ICE_CONFIG } from "../utils/iceConfig";

export function useWebRTC({ sendOffer, sendAnswer, sendIceCandidate, onMessage }) {
  // Media
  const localStreamRef = useRef(null);
  const remoteStreamRef = useRef(null);
  const localVideoRef = useRef(null);
  const remoteVideoRef = useRef(null);

  // RTC
  const pcRef = useRef(null);
  const dataChannelRef = useRef(null);
  const sessionIdRef = useRef(null);
  const roleRef = useRef(null); // 'caller' | 'callee'

  // State
  const [localStream, setLocalStream] = useState(null);
  const [remoteStream, setRemoteStream] = useState(null);
  const [isMuted, setIsMuted] = useState(false);
  const [isCamOff, setIsCamOff] = useState(false);
  const [dataChannelOpen, setDataChannelOpen] = useState(false);
  const [mediaError, setMediaError] = useState(null);

  // ── getUserMedia ─────────────────────────────────────────
  const startLocalMedia = useCallback(async (mode = "video") => {
    try {
      setMediaError(null);
      const constraints =
        mode === "text"
          ? false
          : {
              video: {
                width: { ideal: 1280, max: 1920 },
                height: { ideal: 720, max: 1080 },
                facingMode: "user",
                frameRate: { ideal: 30, max: 60 },
              },
              audio: {
                echoCancellation: true,
                noiseSuppression: true,
                autoGainControl: true,
                sampleRate: 48000,
              },
            };

      const stream = constraints
        ? await navigator.mediaDevices.getUserMedia(constraints)
        : new MediaStream();

      localStreamRef.current = stream;
      setLocalStream(stream);

      if (localVideoRef.current && stream.getVideoTracks().length) {
        localVideoRef.current.srcObject = stream;
      }

      return stream;
    } catch (err) {
      const msg =
        err.name === "NotAllowedError"
          ? "Camera/microphone permission denied. Please allow access and try again."
          : err.name === "NotFoundError"
          ? "No camera or microphone found on this device."
          : `Media error: ${err.message}`;
      setMediaError(msg);
      console.error("[WebRTC] getUserMedia error:", err);
      return null;
    }
  }, []);

  // ── Create RTCPeerConnection ──────────────────────────────
  const createPeerConnection = useCallback((sessionId, role) => {
    // Close any existing connection
    closePeerConnection();

    sessionIdRef.current = sessionId;
    roleRef.current = role;

    const pc = new RTCPeerConnection(ICE_CONFIG);
    pcRef.current = pc;

    // Add local tracks
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((track) => {
        pc.addTrack(track, localStreamRef.current);
      });
    }

    // Remote track → set on remote video element
    const remoteStream = new MediaStream();
    remoteStreamRef.current = remoteStream;

    pc.ontrack = (event) => {
      event.streams[0].getTracks().forEach((track) => {
        remoteStream.addTrack(track);
      });
      setRemoteStream(new MediaStream(remoteStream.getTracks()));
      if (remoteVideoRef.current) {
        remoteVideoRef.current.srcObject = remoteStream;
      }
    };

    // ICE candidates
    pc.onicecandidate = (event) => {
      if (event.candidate) {
        sendIceCandidate(event.candidate, sessionId);
      }
    };

    pc.oniceconnectionstatechange = () => {
      console.log("[WebRTC] ICE state:", pc.iceConnectionState);
    };

    pc.onconnectionstatechange = () => {
      console.log("[WebRTC] Connection state:", pc.connectionState);
    };

    // DataChannel
    if (role === "caller") {
      // Caller creates the data channel
      const dc = pc.createDataChannel("chat", { ordered: true });
      setupDataChannel(dc);
      dataChannelRef.current = dc;
    } else {
      // Callee receives the data channel
      pc.ondatachannel = (event) => {
        setupDataChannel(event.channel);
        dataChannelRef.current = event.channel;
      };
    }

    return pc;
  }, [sendIceCandidate]);

  // ── Setup DataChannel events ──────────────────────────────
  function setupDataChannel(dc) {
    dc.onopen = () => {
      console.log("[WebRTC] DataChannel open");
      setDataChannelOpen(true);
    };
    dc.onclose = () => {
      console.log("[WebRTC] DataChannel closed");
      setDataChannelOpen(false);
    };
    dc.onmessage = (event) => {
      try {
        const msg = JSON.parse(event.data);
        onMessage?.(msg);
      } catch {
        onMessage?.({ text: event.data, from: "remote", ts: Date.now() });
      }
    };
  }

  // ── Caller: Create & send offer ───────────────────────────
  const createOffer = useCallback(async (sessionId, role) => {
    const pc = createPeerConnection(sessionId, role);

    try {
      const offer = await pc.createOffer({
        offerToReceiveAudio: true,
        offerToReceiveVideo: true,
      });
      await pc.setLocalDescription(offer);
      sendOffer(offer, sessionId);
      console.log("[WebRTC] Offer created & sent");
    } catch (err) {
      console.error("[WebRTC] createOffer error:", err);
    }
  }, [createPeerConnection, sendOffer]);

  // ── Callee: Receive offer, send answer ────────────────────
  const handleOffer = useCallback(async ({ sdp, sessionId }) => {
    // If pc doesn't exist yet for this session, create it
    if (!pcRef.current || sessionIdRef.current !== sessionId) {
      createPeerConnection(sessionId, "callee");
    }

    const pc = pcRef.current;
    try {
      await pc.setRemoteDescription(new RTCSessionDescription(sdp));
      const answer = await pc.createAnswer();
      await pc.setLocalDescription(answer);
      sendAnswer(answer, sessionId);
      console.log("[WebRTC] Answer created & sent");
    } catch (err) {
      console.error("[WebRTC] handleOffer error:", err);
    }
  }, [createPeerConnection, sendAnswer]);

  // ── Caller: Receive answer ────────────────────────────────
  const handleAnswer = useCallback(async ({ sdp }) => {
    const pc = pcRef.current;
    if (!pc) return;
    try {
      await pc.setRemoteDescription(new RTCSessionDescription(sdp));
      console.log("[WebRTC] Remote description set (answer)");
    } catch (err) {
      console.error("[WebRTC] handleAnswer error:", err);
    }
  }, []);

  // ── ICE candidate received ────────────────────────────────
  const handleIceCandidate = useCallback(async ({ candidate }) => {
    const pc = pcRef.current;
    if (!pc || !candidate) return;
    try {
      await pc.addIceCandidate(new RTCIceCandidate(candidate));
    } catch (err) {
      console.error("[WebRTC] addIceCandidate error:", err);
    }
  }, []);

  // ── Send text message via DataChannel ────────────────────
  const sendMessage = useCallback((text) => {
    const dc = dataChannelRef.current;
    if (!dc || dc.readyState !== "open") return false;
    const msg = JSON.stringify({ text, from: "local", ts: Date.now() });
    dc.send(msg);
    return true;
  }, []);

  // ── Toggle Mute ───────────────────────────────────────────
  const toggleMute = useCallback(() => {
    const stream = localStreamRef.current;
    if (!stream) return;
    stream.getAudioTracks().forEach((track) => {
      track.enabled = !track.enabled;
    });
    setIsMuted((prev) => !prev);
  }, []);

  // ── Toggle Camera ─────────────────────────────────────────
  const toggleCamera = useCallback(() => {
    const stream = localStreamRef.current;
    if (!stream) return;
    stream.getVideoTracks().forEach((track) => {
      track.enabled = !track.enabled;
    });
    setIsCamOff((prev) => !prev);
  }, []);

  // ── Close peer connection ─────────────────────────────────
  const closePeerConnection = useCallback(() => {
    if (dataChannelRef.current) {
      dataChannelRef.current.close();
      dataChannelRef.current = null;
    }
    if (pcRef.current) {
      pcRef.current.close();
      pcRef.current = null;
    }
    setDataChannelOpen(false);
    setRemoteStream(null);
    if (remoteVideoRef.current) {
      remoteVideoRef.current.srcObject = null;
    }
    sessionIdRef.current = null;
    roleRef.current = null;
    console.log("[WebRTC] Connection closed");
  }, []);

  // ── Stop all local media ──────────────────────────────────
  const stopLocalMedia = useCallback(() => {
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((t) => t.stop());
      localStreamRef.current = null;
    }
    if (localVideoRef.current) {
      localVideoRef.current.srcObject = null;
    }
    setLocalStream(null);
    setIsMuted(false);
    setIsCamOff(false);
  }, []);

  // ── Full cleanup ──────────────────────────────────────────
  const cleanup = useCallback(() => {
    closePeerConnection();
    stopLocalMedia();
  }, [closePeerConnection, stopLocalMedia]);

  // Cleanup on unmount
  useEffect(() => {
    return () => cleanup();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return {
    // Refs for video elements
    localVideoRef,
    remoteVideoRef,
    // State
    localStream,
    remoteStream,
    isMuted,
    isCamOff,
    dataChannelOpen,
    mediaError,
    // Actions
    startLocalMedia,
    createOffer,
    handleOffer,
    handleAnswer,
    handleIceCandidate,
    sendMessage,
    toggleMute,
    toggleCamera,
    closePeerConnection,
    stopLocalMedia,
    cleanup,
  };
}
