/**
 * Controls — In-call action buttons
 * Mute, Camera toggle, Next (skip), Stop
 */
import {
  Mic, MicOff, Video, VideoOff,
  SkipForward, Square, PhoneCall,
  Star, Flag
} from "lucide-react";

export default function Controls({
  // State
  isConnected,
  isSearching,
  isMuted,
  isCamOff,
  mode,
  hasLocalStream,
  // Callbacks
  onStart,
  onNext,
  onStop,
  onToggleMute,
  onToggleCamera,
  onReport,
  onVIP,
  isVIP,
}) {
  return (
    <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-3 p-2.5 sm:p-4 select-none">
      {/* ── Start Button (when idle) ── */}
      {!isConnected && !isSearching && !hasLocalStream && (
        <button
          id="start-chat-btn"
          onClick={onStart}
          className="btn btn-success w-full sm:w-auto px-6 sm:px-8 py-3 text-sm sm:text-base font-bold shadow-lg shadow-emerald-600/25 active:scale-95 transition-all"
        >
          <PhoneCall className="w-5 h-5 flex-shrink-0" />
          <span>Start {mode === "video" ? "Video" : "Text / Voice"} Chat</span>
        </button>
      )}

      {/* ── While searching or connected ── */}
      {(isSearching || isConnected || hasLocalStream) && (
        <>
          {/* Mute */}
          <button
            id="mute-btn"
            onClick={onToggleMute}
            className={`btn-icon w-11 h-11 sm:w-12 sm:h-12 rounded-xl sm:rounded-2xl border transition-all ${
              isMuted
                ? "bg-red-600/20 border-red-600/50 text-red-400"
                : "bg-surface-700 border-surface-600 text-gray-300 hover:text-white"
            }`}
            title={isMuted ? "Unmute" : "Mute microphone"}
            aria-label={isMuted ? "Unmute microphone" : "Mute microphone"}
            aria-pressed={isMuted}
            disabled={mode === "text"}
          >
            {isMuted ? <MicOff className="w-4 h-4 sm:w-5 sm:h-5" /> : <Mic className="w-4 h-4 sm:w-5 sm:h-5" />}
          </button>

          {/* Camera toggle */}
          {mode === "video" && (
            <button
              id="camera-btn"
              onClick={onToggleCamera}
              className={`btn-icon w-11 h-11 sm:w-12 sm:h-12 rounded-xl sm:rounded-2xl border transition-all ${
                isCamOff
                  ? "bg-red-600/20 border-red-600/50 text-red-400"
                  : "bg-surface-700 border-surface-600 text-gray-300 hover:text-white"
              }`}
              title={isCamOff ? "Turn on camera" : "Turn off camera"}
              aria-label={isCamOff ? "Enable camera" : "Disable camera"}
              aria-pressed={isCamOff}
            >
              {isCamOff ? <VideoOff className="w-4 h-4 sm:w-5 sm:h-5" /> : <Video className="w-4 h-4 sm:w-5 sm:h-5" />}
            </button>
          )}

          {/* Next / Skip */}
          <button
            id="next-btn"
            onClick={onNext}
            className="btn btn-primary flex-1 sm:flex-initial min-w-[80px] sm:min-w-[100px] px-4 sm:px-6 py-2.5 sm:py-3 text-xs sm:text-sm font-bold shadow-md shadow-brand-600/25 active:scale-95"
            title="Skip to next stranger"
            aria-label="Skip to next stranger"
          >
            <SkipForward className="w-4 h-4 sm:w-5 sm:h-5 flex-shrink-0" />
            <span>Next</span>
          </button>

          {/* Stop */}
          <button
            id="stop-btn"
            onClick={onStop}
            className="btn btn-danger flex-1 sm:flex-initial min-w-[80px] sm:min-w-[100px] px-4 sm:px-6 py-2.5 sm:py-3 text-xs sm:text-sm font-bold shadow-md shadow-red-600/25 active:scale-95"
            title="Stop and disconnect"
            aria-label="Stop chatting"
          >
            <Square className="w-3.5 h-3.5 sm:w-4 sm:h-4 fill-current flex-shrink-0" />
            <span>Stop</span>
          </button>

          {/* Report (only while connected) */}
          {isConnected && (
            <button
              id="report-btn"
              onClick={onReport}
              className="btn-icon w-11 h-11 sm:w-12 sm:h-12 rounded-xl sm:rounded-2xl border border-surface-600 bg-surface-700 text-orange-400 hover:bg-orange-950/30 hover:border-orange-600/50 transition-all"
              title="Report this user"
              aria-label="Report user"
            >
              <Flag className="w-4 h-4" />
            </button>
          )}

          {/* VIP Upgrade (Visible on both mobile & desktop) */}
          {!isVIP && (
            <button
              id="vip-btn"
              onClick={onVIP}
              className="btn btn-premium px-3 sm:px-5 py-2.5 sm:py-3 text-xs sm:text-sm flex items-center gap-1.5 shadow-md shadow-purple-900/30 active:scale-95"
              title="Upgrade to VIP"
            >
              <Star className="w-4 h-4 text-amber-300" />
              <span>VIP</span>
            </button>
          )}
        </>
      )}

      {/* VIP badge */}
      {isVIP && (
        <div className="badge bg-gradient-to-r from-amber-500/20 to-yellow-500/20 border border-amber-500/40 text-amber-300 px-3 py-1.5 text-xs">
          <Star className="w-3 h-3 text-amber-400" />
          <span>VIP Active</span>
        </div>
      )}
    </div>
  );
}
