/**
 * VideoPanel — Local and Remote video displays
 * Handles video-off placeholder, searching state, and connection status overlay.
 */
import { forwardRef } from "react";
import { VideoOff, User, WifiOff, Loader2, Volume2, Mic } from "lucide-react";
import Logo, { WatermarkBadge } from "./Logo";

// Remote video (stranger)
export const RemoteVideo = forwardRef(function RemoteVideo(
  { remoteStream, isSearching, isConnected, peerCamOff },
  ref
) {
  return (
    <div className="video-container w-full aspect-video bg-surface-800 relative min-h-[220px] sm:min-h-[300px] overflow-hidden select-none">
      {/* Video Element */}
      <video
        ref={ref}
        autoPlay
        playsInline
        className={`w-full h-full object-cover transition-opacity duration-300 ${
          remoteStream && isConnected && !peerCamOff ? "opacity-100" : "opacity-0"
        }`}
        aria-label="Stranger's video feed"
      />

      {/* Official StrangerLink Video Watermark (Always present in top-right) */}
      <div className="absolute top-3 right-3 z-20 pointer-events-none select-none">
        <WatermarkBadge size={18} />
      </div>

      {/* Overlays */}
      {!isConnected && !isSearching && (
        <div className="video-off-overlay gap-3">
          <div className="p-3 rounded-2xl bg-surface-900/80 border border-surface-700/60 shadow-xl mb-1">
            <Logo size={42} showText={false} />
          </div>
          <WifiOff className="w-8 h-8 text-surface-500" />
          <p className="text-sm text-gray-400 font-semibold">Disconnected</p>
          <p className="text-xs text-gray-500">Click Start to connect with a stranger</p>
        </div>
      )}

      {isSearching && (
        <div className="video-off-overlay gap-4">
          <div className="relative">
            <div className="w-16 h-16 rounded-full bg-cyan-600/20 border-2 border-cyan-500/50 flex items-center justify-center searching-ring">
              <Logo size={28} showText={false} />
            </div>
          </div>
          <div className="text-center">
            <p className="text-sm font-semibold text-cyan-400 flex items-center justify-center gap-2">
              <Loader2 className="w-4 h-4 animate-spin text-cyan-400" />
              Finding a stranger…
            </p>
            <p className="text-xs text-gray-400 mt-1">Direct P2P matchmaking in progress</p>
          </div>
        </div>
      )}

      {/* Stranger turned off camera — High Quality Audio & Voice Mode Watermark */}
      {isConnected && peerCamOff && (
        <div className="video-off-overlay gap-4 bg-gradient-to-b from-slate-900/95 via-slate-950/98 to-slate-900/95">
          <div className="relative flex items-center justify-center">
            {/* Pulsing Audio Acoustic Rings */}
            <div className="absolute w-24 h-24 rounded-full border border-cyan-500/30 animate-ping opacity-25" />
            <div className="absolute w-20 h-20 rounded-full border border-cyan-400/40 animate-pulse" />
            <div className="p-3.5 rounded-3xl bg-slate-900 border border-cyan-500/40 shadow-2xl shadow-cyan-500/20 relative z-10">
              <Logo size={48} showText={false} />
            </div>
          </div>

          {/* Soundwave Visualizer Bars */}
          <div className="flex items-center gap-1.5 h-6">
            <span className="w-1 bg-cyan-400 rounded-full animate-bounce [animation-delay:0.1s] h-3" />
            <span className="w-1 bg-blue-400 rounded-full animate-bounce [animation-delay:0.3s] h-5" />
            <span className="w-1 bg-indigo-400 rounded-full animate-bounce [animation-delay:0.2s] h-6" />
            <span className="w-1 bg-cyan-400 rounded-full animate-bounce [animation-delay:0.4s] h-4" />
            <span className="w-1 bg-blue-400 rounded-full animate-bounce [animation-delay:0.15s] h-5" />
          </div>

          <div className="text-center">
            <p className="text-sm font-bold text-cyan-300 flex items-center justify-center gap-1.5">
              <Volume2 className="w-4 h-4 text-cyan-400" />
              Stranger Voice Active (Camera Off)
            </p>
            <p className="text-xs text-gray-400 mt-0.5">
              Encrypted Real-Time P2P Audio Connected
            </p>
          </div>
        </div>
      )}

      {/* Connection quality indicator */}
      {isConnected && !isSearching && (
        <div className="absolute top-3 left-3 z-20">
          <span className="badge badge-live text-[10px] shadow-md">
            <span className="w-1.5 h-1.5 rounded-full bg-red-400 animate-pulse" />
            LIVE
          </span>
        </div>
      )}

      {/* Label */}
      <div className="absolute bottom-3 left-3 z-20">
        <span className="text-xs text-white/90 bg-black/60 px-2.5 py-1 rounded-xl backdrop-blur-md border border-white/10 font-medium">
          Stranger
        </span>
      </div>
    </div>
  );
});

// Local video (self preview)
export const LocalVideo = forwardRef(function LocalVideo(
  { localStream, isCamOff, isMuted },
  ref
) {
  return (
    <div className="video-container relative rounded-2xl overflow-hidden bg-surface-900 border border-surface-600/60 shadow-2xl select-none">
      <video
        ref={ref}
        autoPlay
        playsInline
        muted
        className={`w-full h-full object-cover scale-x-[-1] transition-opacity duration-300 ${
          localStream && !isCamOff ? "opacity-100" : "opacity-0"
        }`}
        aria-label="Your video preview"
      />

      {/* Miniature Self Watermark */}
      <div className="absolute top-2 left-2 z-20 pointer-events-none">
        <div className="flex items-center gap-1 px-1.5 py-0.5 rounded-lg bg-black/60 backdrop-blur-sm border border-white/10">
          <Logo size={12} showText={false} />
          <span className="text-[9px] font-bold text-cyan-300 font-mono">StrangerLink</span>
        </div>
      </div>

      {/* Camera-off overlay */}
      {(!localStream || isCamOff) && (
        <div className="video-off-overlay gap-2 p-2">
          {localStream ? (
            <div className="flex flex-col items-center gap-1">
              <VideoOff className="w-6 h-6 text-cyan-400" />
              <p className="text-[11px] font-semibold text-gray-300">Camera Off</p>
              <p className="text-[9px] text-gray-400">Audio Active</p>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-1">
              <User className="w-6 h-6 text-surface-500" />
              <p className="text-[10px] text-gray-500">Preview</p>
            </div>
          )}
        </div>
      )}

      {/* Mute indicator */}
      {isMuted && localStream && (
        <div className="absolute top-2 right-2 z-20">
          <div className="w-5 h-5 rounded-full bg-red-500/90 flex items-center justify-center shadow">
            <span className="text-[9px]">🔇</span>
          </div>
        </div>
      )}

      {/* You label */}
      <div className="absolute bottom-2 left-2 z-20">
        <span className="text-[10px] text-white/90 bg-black/60 px-2 py-0.5 rounded-lg backdrop-blur-md border border-white/10 font-medium">
          You
        </span>
      </div>
    </div>
  );
});
