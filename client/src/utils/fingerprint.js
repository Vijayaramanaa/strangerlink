/**
 * Browser Fingerprint Utility
 * Generates a semi-stable anonymous identifier using browser
 * characteristics — NO PII is stored or transmitted to any server.
 * Used only for temporary ban enforcement; cleared on browser clear.
 */

const STORAGE_KEY = "sl_fp";

/** Collect browser signals */
function collectSignals() {
  const nav = window.navigator;
  const scr = window.screen;

  const signals = [
    nav.userAgent,
    nav.language,
    nav.hardwareConcurrency,
    nav.platform || "",
    `${scr.width}x${scr.height}`,
    `${scr.colorDepth}`,
    Intl.DateTimeFormat().resolvedOptions().timeZone || "",
    nav.maxTouchPoints ?? 0,
  ];

  return signals.join("|");
}

/** Simple hash function (djb2) */
function djb2Hash(str) {
  let hash = 5381;
  for (let i = 0; i < str.length; i++) {
    hash = ((hash << 5) + hash) ^ str.charCodeAt(i);
  }
  return (hash >>> 0).toString(16);
}

/**
 * Returns a stable browser fingerprint string.
 * Cached in sessionStorage for the lifetime of the tab.
 */
export function getFingerprint() {
  try {
    const cached = sessionStorage.getItem(STORAGE_KEY);
    if (cached) return cached;

    const signals = collectSignals();
    const fp = djb2Hash(signals);
    sessionStorage.setItem(STORAGE_KEY, fp);
    return fp;
  } catch {
    // sessionStorage might be blocked in incognito; generate random
    return Math.random().toString(36).slice(2);
  }
}

/** Clear stored fingerprint (e.g. on hard reset) */
export function clearFingerprint() {
  try {
    sessionStorage.removeItem(STORAGE_KEY);
  } catch {
    // noop
  }
}
