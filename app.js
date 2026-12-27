/* Configuration: replace phone, WhatsApp, email, outlet addresses, or optional inquiry Sheet webhook before publishing */
const SITE_CONFIG = {
  brandName: "G.N Hospitality Services",
  tagline: "Cloud 9 & Navras · Dining, Banquets & Event Management",
  cityRegion: "Kolkata Metro Area",
  contactPhoneDisplay: "", // e.g. "+91 98XXX XXXXX"
  whatsappNumberE164: "",  // digits only without +, e.g. "9198XXXXXXXX"
  contactEmail: "",        // e.g. "events@gnhospitality.example"
  bookingWebhookUrl: "",   // Optional Google Apps Script / Form endpoint to store booking inquiries
  links: {
    staffKiosk: "https://gnhost.qd.je/attendance.html",
    adminPortal: "https://gnhost.qd.je/admin.html",
    idCardStudio: "https://gnhost.qd.je/id_cards.html",
    adminApk: "https://github.com/skol04061996/G.N-Hospitality/releases/latest/download/GN-Attendance.apk"
  }
};

const THEME_KEY = "gnh_site_theme_v1";
const INQUIRIES_KEY = "gnh_site_inquiries_v1";

function escapeHtml(str) {
  return String(str == null ? "" : str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function showToast(text) {
  const el = document.getElementById("toast");
  if (!el) return;
  el.textContent = text;
  el.classList.add("show");
  clearTimeout(showToast._t);
  showToast._t = setTimeout(() => el.classList.remove("show"), 2600);
}

/* ---------- THEME TOGGLE ---------- */
function applyTheme(theme) {
  const resolved = theme === "dark" ? "dark" : "light";
  document.documentElement.setAttribute("data-theme", resolved);
  const sun = document.getElementById("iconSun");
  const moon = document.getElementById("iconMoon");
  if (sun && moon) {
    sun.classList.toggle("hidden", resolved === "light");
    moon.classList.toggle("hidden", resolved === "dark");
  }
  const btn = document.getElementById("btnThemeToggle");
  if (btn) btn.setAttribute("aria-label", resolved === "dark" ? "Switch to light mode" : "Switch to dark mode");
}

function initTheme() {
  let saved = "";
  try { saved = localStorage.getItem(THEME_KEY) || ""; } catch (_) {}
  if (!saved && typeof window.matchMedia === "function" && window.matchMedia("(prefers-color-scheme: dark)").matches) {
    saved = "dark";
  }
  applyTheme(saved === "dark" ? "dark" : "light");
}

function toggleTheme() {
  const cur = document.documentElement.getAttribute("data-theme") === "dark" ? "dark" : "light";
  const next = cur === "dark" ? "light" : "dark";
  try { localStorage.setItem(THEME_KEY, next); } catch (_) {}
  applyTheme(next);
}

/* ---------- MOBILE DRAWER ---------- */
function toggleMobileMenu(forceState) {
  const drawer = document.getElementById("mobileDrawer");
  const btn = document.getElementById("btnMobileMenu");
  if (!drawer || !btn) return;
  const shouldOpen = forceState !== undefined ? Boolean(forceState) : drawer.classList.contains("hidden");
  drawer.classList.toggle("hidden", !shouldOpen);
  btn.setAttribute("aria-expanded", String(shouldOpen));
}

/* ---------- BOOKING PREFILL HELPERS ---------- */
function prefillBooking(venueOrService, focusField) {
  const sel = document.getElementById("bkService");
  if (sel && venueOrService) {
    const opts = Array.from(sel.options).map(o => o.value);
    if (opts.includes(venueOrService)) sel.value = venueOrService;
  }
  const bookSec = document.getElementById("book");
  if (bookSec && typeof bookSec.scrollIntoView === "function") {
    bookSec.scrollIntoView({ behavior: "smooth", block: "start" });
  }
  const target = document.getElementById(focusField || "bkName");
  if (target) {
    setTimeout(() => target.focus({ preventScroll: true }), 320);
  }
}

/* ---------- GALLERY FILTER & LIGHTBOX ---------- */
let lightboxItems = [];
let lightboxIdx = 0;

function filterGallery(category, activeBtn) {
  document.querySelectorAll(".filter-pills .pill-btn").forEach(b => {
    const isMatch = b === activeBtn || b.dataset.filter === category;
    b.classList.toggle("active", isMatch);
    b.setAttribute("aria-pressed", String(isMatch));
  });
  const items = document.querySelectorAll(".gallery-item");
  items.forEach(item => {
    const cat = item.dataset.category || "";
    const show = category === "all" || cat === category;
    item.classList.toggle("hidden", !show);
  });
}

function openLightbox(triggerOrIndex) {
  const visible = Array.from(document.querySelectorAll(".gallery-item:not(.hidden)"));
  if (!visible.length) return;
  lightboxItems = visible;
  if (typeof triggerOrIndex === "number") {
    lightboxIdx = Math.max(0, Math.min(triggerOrIndex, visible.length - 1));
  } else {
    const found = visible.indexOf(triggerOrIndex);
    lightboxIdx = found >= 0 ? found : 0;
  }
  renderLightboxFrame();
  const modal = document.getElementById("lightboxModal");
  if (modal) modal.classList.add("open");
}

function renderLightboxFrame() {
  const item = lightboxItems[lightboxIdx];
  if (!item) return;
  const img = item.querySelector("img");
  const cap = item.querySelector(".gallery-caption");
  const lbImg = document.getElementById("lightboxImg");
  const lbCap = document.getElementById("lightboxCaption");
  if (lbImg && img) {
    lbImg.src = img.src;
    lbImg.alt = img.alt || "";
  }
  if (lbCap) {
    lbCap.textContent = cap ? cap.textContent : "";
  }
}

function stepLightbox(delta) {
  if (!lightboxItems.length) return;
  lightboxIdx = (lightboxIdx + delta + lightboxItems.length) % lightboxItems.length;
  renderLightboxFrame();
}

function closeLightbox() {
  const modal = document.getElementById("lightboxModal");
  if (modal) modal.classList.remove("open");
}

/* ---------- FAQ ACCORDION ---------- */
function toggleFaq(btn) {
  if (!btn) return;
  const expanded = btn.getAttribute("aria-expanded") === "true";
  const panelId = btn.getAttribute("aria-controls");
  const panel = panelId ? document.getElementById(panelId) : null;
  btn.setAttribute("aria-expanded", String(!expanded));
  if (panel) panel.classList.toggle("open", !expanded);
}

/* ---------- BOOKING & INQUIRY SUBMISSION ---------- */
function getTodayIso() {
  const d = new Date();
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

function collectBookingPayload() {
  const name = (document.getElementById("bkName").value || "").trim();
  const phone = (document.getElementById("bkPhone").value || "").trim();
  const service = (document.getElementById("bkService").value || "").trim();
  const date = (document.getElementById("bkDate").value || "").trim();
  const slot = (document.getElementById("bkSlot").value || "").trim();
  const guests = Number(document.getElementById("bkGuests").value || 0);
  const notes = (document.getElementById("bkNotes").value || "").trim();
  return { name, phone, service, date, slot, guests, notes };
}

function validateBooking(p) {
  if (!p.name || p.name.length < 2) return "Please enter your full name.";
  if (!/^\+?[0-9\s-]{8,16}$/.test(p.phone)) return "Please enter a valid 10-digit phone number.";
  if (!p.date) return "Please select an event or reservation date.";
  if (p.date < getTodayIso()) return "Please choose today or a future date.";
  if (!isFinite(p.guests) || p.guests < 1 || p.guests > 2000) return "Please enter guest count between 1 and 2,000.";
  return "";
}

function buildBookingSummaryText(refCode, p) {
  const lines = [
    `*G.N Hospitality Services — Inquiry (${refCode})*`,
    `Service / Outlet: ${p.service}`,
    `Guest Name: ${p.name}`,
    `Phone: ${p.phone}`,
    `Date & Slot: ${p.date} (${p.slot})`,
    `Guests: ${p.guests}`
  ];
  if (p.notes) lines.push(`Preferences / Notes: ${p.notes}`);
  return lines.join("\n");
}

function showBookingStatus(type, htmlContent) {
  const box = document.getElementById("bookingStatus");
  if (!box) return;
  box.className = `form-status show ${type}`;
  box.innerHTML = htmlContent;
}

function copyTextSafe(txt) {
  if (typeof navigator !== "undefined" && navigator.clipboard && navigator.clipboard.writeText) {
    return navigator.clipboard.writeText(txt).then(() => true).catch(() => false);
  }
  return Promise.resolve(false);
}

let lastInquiryText = "";
async function handleBookingSubmit(mode) {
  const p = collectBookingPayload();
  const err = validateBooking(p);
  if (err) {
    showBookingStatus("err", escapeHtml(err));
    return;
  }

  const refCode = "GNH-" + Date.now().toString(36).slice(-5).toUpperCase();
  const summary = buildBookingSummaryText(refCode, p);
  lastInquiryText = summary;

  // Save draft history locally
  try {
    const existing = JSON.parse(localStorage.getItem(INQUIRIES_KEY) || "[]");
    existing.unshift({ refCode, createdAt: new Date().toISOString(), ...p });
    localStorage.setItem(INQUIRIES_KEY, JSON.stringify(existing.slice(0, 20)));
  } catch (_) {}

  // Optional Sheet / Webhook capture if configured by owner in SITE_CONFIG
  const hook = String(SITE_CONFIG.bookingWebhookUrl || "").trim();
  if (/^https:\/\/script\.google\.com\/macros\/s\//.test(hook)) {
    fetch(hook, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify({ action: "customerInquiry", refCode, ...p })
    }).catch(() => {});
  }

  if (mode === "whatsapp") {
    const digits = String(SITE_CONFIG.whatsappNumberE164 || "").replace(/\D/g, "");
    if (digits.length >= 10) {
      const waUrl = `https://wa.me/${digits}?text=${encodeURIComponent(summary)}`;
      window.open(waUrl, "_blank", "noopener,noreferrer");
      showBookingStatus(
        "ok",
        `Opened WhatsApp with Reference <strong>${escapeHtml(refCode)}</strong> for ${escapeHtml(p.service)} (${escapeHtml(p.date)}, ${p.guests} guests).`
      );
      return;
    }
    const copied = await copyTextSafe(summary);
    showBookingStatus(
      "ok",
      `Inquiry <strong>${escapeHtml(refCode)}</strong> prepared for ${escapeHtml(p.service)} on ${escapeHtml(p.date)} (${p.guests} guests). ${copied ? "Formatted summary copied to your clipboard — paste directly in WhatsApp." : "Tap Copy Inquiry below to send via WhatsApp."}`
    );
    return;
  }

  const copied = await copyTextSafe(summary);
  showBookingStatus(
    "ok",
    `Thank you, <strong>${escapeHtml(p.name)}</strong>! Reference <strong>${escapeHtml(refCode)}</strong> recorded for ${escapeHtml(p.service)} (${escapeHtml(p.date)}, ${p.guests} guests).${copied ? " Summary copied to clipboard." : ""}`
  );
  showToast(`Inquiry ${refCode} ready`);
}

async function copyLastInquiry() {
  if (!lastInquiryText) {
    const p = collectBookingPayload();
    const err = validateBooking(p);
    if (err) {
      showBookingStatus("warn", escapeHtml(err));
      return;
    }
    lastInquiryText = buildBookingSummaryText("GNH-DRAFT", p);
  }
  const ok = await copyTextSafe(lastInquiryText);
  showToast(ok ? "Booking inquiry copied" : "Copy blocked by browser");
}

function hydrateConfigBindings() {
  const dateInp = document.getElementById("bkDate");
  if (dateInp) {
    const t = getTodayIso();
    dateInp.min = t;
    if (!dateInp.value) dateInp.value = t;
  }
  const phoneEl = document.getElementById("footerContactPhone");
  if (phoneEl) {
    phoneEl.textContent = SITE_CONFIG.contactPhoneDisplay || "Set business phone in app.js (SITE_CONFIG)";
  }
  const emailEl = document.getElementById("footerContactEmail");
  if (emailEl) {
    if (SITE_CONFIG.contactEmail) {
      emailEl.textContent = SITE_CONFIG.contactEmail;
      emailEl.href = `mailto:${SITE_CONFIG.contactEmail}`;
    } else {
      emailEl.textContent = "Set email in app.js (SITE_CONFIG)";
      emailEl.removeAttribute("href");
    }
  }
  const cityEl = document.getElementById("footerCityLabel");
  if (cityEl && SITE_CONFIG.cityRegion) cityEl.textContent = SITE_CONFIG.cityRegion;
}

if (typeof document !== "undefined") {
  document.addEventListener("DOMContentLoaded", () => {
    initTheme();
    hydrateConfigBindings();

    const modal = document.getElementById("lightboxModal");
    if (modal) {
      modal.addEventListener("click", e => {
        if (e.target === modal) closeLightbox();
      });
    }
    document.addEventListener("keydown", e => {
      if (!modal || !modal.classList.contains("open")) return;
      if (e.key === "Escape") closeLightbox();
      else if (e.key === "ArrowRight") stepLightbox(1);
      else if (e.key === "ArrowLeft") stepLightbox(-1);
    });

    if (typeof navigator !== "undefined" && "serviceWorker" in navigator) {
      navigator.serviceWorker.register("./sw.js").catch(() => {});
    }
  });
}
