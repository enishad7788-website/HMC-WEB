/* ═══════════════════════════════════════════════════════════════
   HMC STUDENT PORTAL — SHARED UI, SECURITY & DATA HELPERS
   Zero external dependencies. Imported as ES module by all pages.
   ═══════════════════════════════════════════════════════════════ */

export const FIREBASE_CONFIG = {
  apiKey: "AIzaSyCC0CEWZA2vyzIJK5xpZrEGxeikp7cchvA",
  authDomain: "hmc-web-7c65f.firebaseapp.com",
  projectId: "hmc-web-7c65f",
  storageBucket: "hmc-web-7c65f.firebasestorage.app",
  messagingSenderId: "360307989861",
  appId: "1:360307989861:web:970da58dff8e4ea669d58c"
};

export const ADMIN_EMAIL = "enishad7788@gmail.com";

/* ── XSS-safe HTML escaping ── */
export function escapeHtml(value) {
  if (value === null || value === undefined) return "";
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/* ── Safe URL validator (blocks javascript:, vbscript:, data:text/html) ── */
export function sanitizeUrl(url, fallback = "#") {
  if (!url || typeof url !== "string") return fallback;
  const trimmed = url.trim();
  if (!trimmed) return fallback;
  if (trimmed.startsWith("#") || trimmed.startsWith("./") || trimmed.startsWith("/")) {
    return trimmed;
  }
  try {
    const parsed = new URL(trimmed, window.location.origin);
    if (["https:", "http:", "mailto:", "tel:"].includes(parsed.protocol)) {
      return parsed.href;
    }
    return fallback;
  } catch {
    return fallback;
  }
}

/* ── Safe Font Awesome class validator ── */
export function sanitizeIconClass(iconClass, fallback = "fa-solid fa-circle") {
  if (!iconClass || typeof iconClass !== "string") return fallback;
  const cleaned = iconClass.trim();
  if (/^[a-z0-9\s\-]+$/i.test(cleaned) && cleaned.includes("fa-")) {
    return cleaned;
  }
  return fallback;
}

/* ── Theme Management ── */
export function initTheme() {
  const saved = localStorage.getItem("hmc_theme");
  const isDark = saved === "dark";
  document.documentElement.classList.toggle("dark", isDark);
  syncThemeIcons(isDark);
  return isDark;
}

export function toggleTheme() {
  const isDark = document.documentElement.classList.toggle("dark");
  localStorage.setItem("hmc_theme", isDark ? "dark" : "light");
  syncThemeIcons(isDark);
  return isDark;
}

function syncThemeIcons(isDark) {
  document.querySelectorAll("[data-theme-icon]").forEach((icon) => {
    icon.classList.remove("fa-sun", "fa-moon");
    icon.classList.add(isDark ? "fa-sun" : "fa-moon");
  });
}

/* ── Status resolver (supports both legacy boolean & string schemas) ── */
export function resolveUserStatus(userData) {
  if (!userData) return "pending";
  if (userData.role === "admin" || userData.isAdmin === true) return "admin";
  if (userData.status === "approved") return "approved";
  if (userData.status === "rejected") return "rejected";
  if (userData.status === "pending") return "pending";
  if (userData.approved === true) return "approved";
  if (userData.approved === "rejected") return "rejected";
  return "pending";
}

export function isApprovedUser(userData) {
  return resolveUserStatus(userData) === "approved";
}

/* ── Date Formatting (handles Firestore Timestamp, Date, ISO string) ── */
export function toDate(value) {
  if (!value) return null;
  if (value instanceof Date) return isNaN(value.getTime()) ? null : value;
  if (typeof value.toDate === "function") {
    const d = value.toDate();
    return isNaN(d.getTime()) ? null : d;
  }
  if (typeof value.seconds === "number") {
    return new Date(value.seconds * 1000);
  }
  const d = new Date(value);
  return isNaN(d.getTime()) ? null : d;
}

export function formatDateTime(value) {
  const d = toDate(value);
  if (!d) return "";
  return d.toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit"
  });
}

export function formatRelativeTime(value) {
  const d = toDate(value);
  if (!d) return "";
  const diffSec = Math.floor((Date.now() - d.getTime()) / 1000);
  if (diffSec < 60) return "Just now";
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
  if (diffSec < 604800) return `${Math.floor(diffSec / 86400)}d ago`;
  return d.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
}

/* ── Attendance Helper ── */
export function calcAttendanceStats(totalHours, attendedHours) {
  const total = Math.max(0, Number(totalHours) || 0);
  const attended = Math.max(0, Number(attendedHours) || 0);
  const pct = total > 0 ? Math.min(100, (attended / total) * 100) : 0;
  const pctDisplay = total > 0 ? pct.toFixed(1) : "0.0";

  let status = "empty";
  let label = "No Data";
  let badgeClass = "hmc-badge-neutral";
  let barColor = "var(--hmc-ink-subtle)";
  let tip = "No attendance hours recorded yet.";

  if (total > 0) {
    if (pct >= 75) {
      status = "safe";
      label = "Safe";
      badgeClass = "hmc-badge-success";
      barColor = "var(--hmc-success)";
      const canMiss = Math.floor((attended / 0.75) - total);
      tip = canMiss > 0
        ? `You can miss up to ${canMiss} more hour${canMiss === 1 ? "" : "s"} and stay above 75%.`
        : "Right on the 75% threshold — attend the next class to build a buffer.";
    } else if (pct >= 60) {
      status = "warning";
      label = "Warning";
      badgeClass = "hmc-badge-warning";
      barColor = "var(--hmc-warning)";
      const need = Math.ceil((0.75 * total - attended) / 0.25);
      tip = `Attend the next ${need} consecutive hour${need === 1 ? "" : "s"} to reach 75%.`;
    } else {
      status = "critical";
      label = "Shortage";
      badgeClass = "hmc-badge-danger";
      barColor = "var(--hmc-danger)";
      const need = Math.ceil((0.75 * total - attended) / 0.25);
      tip = `Critical shortage. Attend ${need} consecutive hour${need === 1 ? "" : "s"} to reach 75%.`;
    }
  }

  return { total, attended, missed: Math.max(0, total - attended), pct, pctDisplay, status, label, badgeClass, barColor, tip };
}

/* ── Toast Notifications ── */
function getToastContainer() {
  let el = document.getElementById("hmc-toast-container");
  if (!el) {
    el = document.createElement("div");
    el.id = "hmc-toast-container";
    el.setAttribute("aria-live", "polite");
    el.setAttribute("aria-atomic", "true");
    document.body.appendChild(el);
  }
  return el;
}

export function showToast(message, type = "info", duration = 3600) {
  const container = getToastContainer();
  const icons = {
    success: "fa-circle-check",
    error: "fa-circle-exclamation",
    warning: "fa-triangle-exclamation",
    info: "fa-circle-info"
  };
  const colors = {
    success: "var(--hmc-success)",
    error: "var(--hmc-danger)",
    warning: "var(--hmc-warning)",
    info: "var(--hmc-primary)"
  };

  const toast = document.createElement("div");
  toast.className = `hmc-toast hmc-toast-${type}`;
  toast.innerHTML = `
    <i class="fa-solid ${icons[type] || icons.info}" style="color:${colors[type] || colors.info}; margin-top:2px; flex-shrink:0;"></i>
    <div style="flex:1; min-width:0; word-break:break-word;">${escapeHtml(message)}</div>
    <button type="button" aria-label="Dismiss" style="background:none;border:none;color:var(--hmc-ink-subtle);cursor:pointer;padding:2px;line-height:1;font-size:0.9rem;">
      <i class="fa-solid fa-xmark"></i>
    </button>
  `;

  const remove = () => {
    toast.classList.add("leaving");
    setTimeout(() => toast.remove(), 220);
  };
  toast.querySelector("button").addEventListener("click", remove);
  container.appendChild(toast);

  if (duration > 0) {
    setTimeout(() => {
      if (toast.isConnected) remove();
    }, duration);
  }
}

/* ── Confirmation Modal (replaces native confirm()) ── */
export function showConfirm({
  title = "Confirm Action",
  message = "Are you sure you want to continue?",
  confirmText = "Confirm",
  cancelText = "Cancel",
  danger = false
} = {}) {
  return new Promise((resolve) => {
    const backdrop = document.createElement("div");
    backdrop.className = "hmc-modal-backdrop";
    backdrop.setAttribute("role", "dialog");
    backdrop.setAttribute("aria-modal", "true");

    backdrop.innerHTML = `
      <div class="hmc-modal">
        <div style="display:flex;align-items:flex-start;gap:12px;margin-bottom:14px;">
          <div style="width:42px;height:42px;border-radius:12px;flex-shrink:0;display:flex;align-items:center;justify-content:center;background:${danger ? "var(--hmc-danger-bg)" : "var(--hmc-primary-soft)"};color:${danger ? "var(--hmc-danger)" : "var(--hmc-primary)"};border:1px solid ${danger ? "var(--hmc-danger-border)" : "var(--hmc-primary-ring)"};">
            <i class="fa-solid ${danger ? "fa-triangle-exclamation" : "fa-circle-question"}"></i>
          </div>
          <div style="flex:1;min-width:0;">
            <h3 style="margin:0 0 4px;font-size:1.05rem;font-weight:700;color:var(--hmc-ink);">${escapeHtml(title)}</h3>
            <p style="margin:0;font-size:0.875rem;color:var(--hmc-ink-secondary);line-height:1.5;">${escapeHtml(message)}</p>
          </div>
        </div>
        <div style="display:flex;gap:10px;justify-content:flex-end;margin-top:20px;">
          <button type="button" data-action="cancel" class="hmc-btn hmc-btn-secondary" style="flex:1;">${escapeHtml(cancelText)}</button>
          <button type="button" data-action="confirm" class="hmc-btn ${danger ? "hmc-btn-danger" : "hmc-btn-primary"}" style="flex:1;">${escapeHtml(confirmText)}</button>
        </div>
      </div>
    `;

    const cleanup = (result) => {
      document.removeEventListener("keydown", onKey);
      backdrop.remove();
      resolve(result);
    };
    const onKey = (e) => { if (e.key === "Escape") cleanup(false); };
    document.addEventListener("keydown", onKey);
    backdrop.addEventListener("click", (e) => { if (e.target === backdrop) cleanup(false); });
    backdrop.querySelector('[data-action="cancel"]').addEventListener("click", () => cleanup(false));
    backdrop.querySelector('[data-action="confirm"]').addEventListener("click", () => cleanup(true));

    document.body.appendChild(backdrop);
    backdrop.querySelector('[data-action="confirm"]').focus();
  });
}

/* ── Friendly Firebase Auth error messages ── */
export function friendlyAuthError(error) {
  const code = error?.code || "";
  const map = {
    "auth/invalid-credential": "Incorrect email or password. Please check and try again.",
    "auth/wrong-password": "Incorrect password. Please try again.",
    "auth/user-not-found": "No account found with this email address.",
    "auth/invalid-email": "Please enter a valid email address.",
    "auth/email-already-in-use": "An account with this email already exists. Try signing in instead.",
    "auth/weak-password": "Password is too weak. Please use at least 6 characters.",
    "auth/too-many-requests": "Too many failed attempts. Please wait a moment and try again.",
    "auth/network-request-failed": "Network error. Please check your internet connection.",
    "auth/user-disabled": "This account has been disabled by an administrator."
  };
  return map[code] || error?.message || "Something went wrong. Please try again.";
}
