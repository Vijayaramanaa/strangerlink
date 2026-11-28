import { useState, useRef, useEffect } from "react";
import { Send, MessageSquare, ShieldCheck } from "lucide-react";
import Logo from "./Logo";

export default function TextChat({ messages, onSend, dataChannelOpen, mode }) {
  const [input, setInput] = useState("");
  const bottomRef = useRef(null);
  const inputRef = useRef(null);

  // Auto-scroll to latest message
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSend = () => {
    const text = input.trim();
    if (!text) return;
    onSend(text);
    setInput("");
    inputRef.current?.focus();
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const formatTime = (ts) => {
    return new Date(ts).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  };

  return (
    <div className="flex flex-col h-full bg-surface-800 rounded-3xl border border-surface-600/50 overflow-hidden relative shadow-xl">
      {/* Header with StrangerLink Watermark Branding */}
      <div className="flex items-center gap-2 sm:gap-2.5 px-3 sm:px-4 py-2.5 sm:py-3 border-b border-surface-700/80 flex-shrink-0 bg-surface-800/90 backdrop-blur-md z-10">
        <MessageSquare className="w-4 h-4 text-cyan-400" />
        <span className="text-xs sm:text-sm font-bold text-gray-200">Chat</span>

        {/* StrangerLink Trademark Watermark Badge */}
        <div className="flex items-center gap-1.5 px-2 py-0.5 rounded-lg bg-cyan-500/10 border border-cyan-500/25 text-cyan-400 select-none">
          <Logo size={14} showText={false} />
          <span className="text-[11px] font-black tracking-wide bg-gradient-to-r from-cyan-400 to-blue-400 bg-clip-text text-transparent">
            StrangerLink
          </span>
          <span className="text-[8px] font-mono font-bold text-cyan-400/80">TM</span>
        </div>

        <div className="ml-auto">
          {dataChannelOpen ? (
            <span className="badge badge-online text-[10px] shadow-sm">
              <span className="w-1.5 h-1.5 rounded-full bg-green-400 animate-pulse" />
              P2P Active
            </span>
          ) : (
            <span className="badge text-[10px] bg-surface-700 text-gray-400">
              Waiting…
            </span>
          )}
        </div>
      </div>

      {/* Messages Scroll Area with Subtle Background Watermark */}
      <div
        className="flex-1 overflow-y-auto p-3 sm:p-4 space-y-3 min-h-0 relative select-text"
        role="log"
        aria-label="Chat messages"
        aria-live="polite"
      >
        {/* StrangerLink Official Watermark Emblem (Centered In Background) */}
        <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none select-none opacity-[0.04] dark:opacity-[0.06] z-0">
          <div className="p-4 rounded-full border border-current">
            <Logo size={120} showText={false} />
          </div>
          <p className="text-xl sm:text-2xl font-black tracking-widest uppercase mt-3">
            StrangerLink™
          </p>
          <p className="text-[10px] font-mono tracking-widest uppercase mt-0.5">
            Encrypted P2P DataChannel
          </p>
        </div>

        {/* Empty State with Logo Branding */}
        {messages.length === 0 && (
          <div className="flex flex-col items-center justify-center h-full gap-3 text-gray-400 relative z-10 p-4">
            <div className="p-3.5 rounded-2xl bg-slate-900/70 border border-cyan-500/20 shadow-xl">
              <Logo size={36} showText={true} />
            </div>
            <div className="text-center max-w-xs space-y-1">
              <p className="text-xs font-semibold text-gray-300">
                {dataChannelOpen
                  ? "Direct P2P Link Established!"
                  : "Connecting you with a stranger…"}
              </p>
              <p className="text-[11px] text-gray-500 leading-relaxed">
                Messages travel directly browser-to-browser via WebRTC DataChannel. No servers ever read or log your chats.
              </p>
            </div>
          </div>
        )}

        {/* Message Bubbles */}
        {messages.map((msg, i) => {
          const isLocal = msg.from === "local";
          return (
            <div
              key={i}
              className={`flex ${isLocal ? "justify-end" : "justify-start"} animate-fade-in relative z-10`}
            >
              <div
                className={`max-w-[85%] sm:max-w-[80%] rounded-2xl px-3.5 py-2 shadow-sm ${
                  isLocal
                    ? "bg-gradient-to-r from-cyan-600 to-blue-600 text-white rounded-br-sm shadow-cyan-600/20"
                    : "bg-surface-700/90 text-gray-200 rounded-bl-sm border border-surface-600/40"
                }`}
              >
                {!isLocal && (
                  <p className="text-[10px] text-cyan-300/80 mb-0.5 font-semibold">Stranger</p>
                )}
                <p className="text-xs sm:text-sm break-words leading-relaxed selection:bg-white selection:text-black">
                  {msg.text}
                </p>
                <p className="text-[9px] mt-1 opacity-60 text-right font-mono">
                  {formatTime(msg.ts)}
                </p>
              </div>
            </div>
          );
        })}

        <div ref={bottomRef} />
      </div>

      {/* Input Area */}
      <div className="p-2.5 sm:p-3 border-t border-surface-700/80 flex-shrink-0 bg-surface-800/90 backdrop-blur-md z-10">
        <div className="flex gap-2 items-end">
          <textarea
            ref={inputRef}
            id="chat-input"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={
              dataChannelOpen
                ? "Type a message… (Enter to send)"
                : "Waiting for connection…"
            }
            disabled={!dataChannelOpen}
            rows={1}
            className="input resize-none flex-1 min-h-[44px] max-h-[120px] py-2.5 text-xs sm:text-sm disabled:opacity-50 disabled:cursor-not-allowed rounded-xl"
            style={{ height: "44px", overflowY: input.split("\n").length > 2 ? "auto" : "hidden" }}
            aria-label="Message input"
          />
          <button
            id="send-message-btn"
            onClick={handleSend}
            disabled={!dataChannelOpen || !input.trim()}
            className="btn btn-primary w-11 h-11 p-0 flex-shrink-0 rounded-xl disabled:opacity-40 shadow-md shadow-brand-600/25 active:scale-95 transition-all"
            aria-label="Send message"
          >
            <Send className="w-4 h-4" />
          </button>
        </div>
        <p className="text-[10px] text-gray-500 mt-1.5 text-center flex items-center justify-center gap-1 font-medium">
          <ShieldCheck className="w-3 h-3 text-cyan-500" />
          <span>StrangerLink™ End-to-End P2P • Zero Server Storage</span>
        </p>
      </div>
    </div>
  );
}
