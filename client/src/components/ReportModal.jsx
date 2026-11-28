/**
 * ReportModal — Report/ban user flow
 */
import { useState } from "react";
import { Flag, X, AlertTriangle } from "lucide-react";

const REPORT_REASONS = [
  "Nudity or sexual content",
  "Harassment or threatening behavior",
  "Hate speech or discrimination",
  "Spam or scam",
  "Underage user",
  "Child exploitation material (CSAM) — will be reported to authorities",
  "Other",
];

export default function ReportModal({ onReport, onClose }) {
  const [selected, setSelected] = useState("");
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = () => {
    if (!selected) return;
    onReport(selected);
    setSubmitted(true);
    setTimeout(() => {
      onClose();
    }, 2000);
  };

  return (
    <div className="modal-overlay z-50" role="dialog" aria-modal="true" aria-labelledby="report-modal-title">
      <div className="modal-content max-w-sm animate-slide-up">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 btn-icon text-gray-500 hover:text-white"
          aria-label="Close report modal"
        >
          <X className="w-4 h-4" />
        </button>

        {!submitted ? (
          <>
            <div className="flex items-center gap-3 mb-5">
              <div className="w-10 h-10 rounded-2xl bg-orange-500/20 border border-orange-500/30 flex items-center justify-center">
                <Flag className="w-5 h-5 text-orange-400" />
              </div>
              <div>
                <h3 id="report-modal-title" className="text-lg font-bold text-white">Report User</h3>
                <p className="text-xs text-gray-500">Select a reason for reporting</p>
              </div>
            </div>

            {/* CSAM Warning */}
            <div className="flex items-start gap-2 p-3 rounded-xl bg-red-950/40 border border-red-800/40 mb-4">
              <AlertTriangle className="w-4 h-4 text-red-400 flex-shrink-0 mt-0.5" />
              <p className="text-xs text-red-400">
                If you've seen content involving minors, also report to{" "}
                <a
                  href="https://www.cybertipline.org"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline hover:text-red-300"
                >
                  CyberTipline.org
                </a>{" "}
                immediately.
              </p>
            </div>

            <div className="space-y-2 mb-5">
              {REPORT_REASONS.map((reason) => (
                <label
                  key={reason}
                  htmlFor={`reason-${reason}`}
                  className="flex items-center gap-3 p-3 rounded-xl cursor-pointer border transition-all
                    border-surface-600 bg-surface-700 hover:border-orange-500/50 hover:bg-surface-600"
                >
                  <div
                    className={`w-4 h-4 rounded-full border-2 flex items-center justify-center transition-all
                      ${selected === reason ? "border-orange-500 bg-orange-500" : "border-surface-400"}`}
                  >
                    {selected === reason && <div className="w-1.5 h-1.5 rounded-full bg-white" />}
                  </div>
                  <input
                    id={`reason-${reason}`}
                    type="radio"
                    name="report-reason"
                    value={reason}
                    checked={selected === reason}
                    onChange={() => setSelected(reason)}
                    className="sr-only"
                  />
                  <span className="text-sm text-gray-300">{reason}</span>
                </label>
              ))}
            </div>

            <div className="flex gap-3">
              <button onClick={onClose} className="btn btn-ghost flex-1">Cancel</button>
              <button
                id="submit-report-btn"
                onClick={handleSubmit}
                disabled={!selected}
                className="btn btn-danger flex-1 disabled:opacity-50"
              >
                <Flag className="w-4 h-4" />
                Submit Report
              </button>
            </div>
          </>
        ) : (
          <div className="text-center py-6">
            <div className="text-4xl mb-3">✅</div>
            <h3 className="text-lg font-bold text-white mb-2">Report Submitted</h3>
            <p className="text-sm text-gray-400">
              Thank you for keeping the community safe. The user has been reported.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
