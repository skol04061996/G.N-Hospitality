/* Configuration: official outlet contact routing & optional inquiry/order webhook */
const OUTLET_CONTACTS = {
  cloud9: {
    key: "cloud9",
    name: "Cloud 9",
    fullName: "Cloud IX Restaurant & Silver Lining Bar",
    phoneDisplay: "+91 75968 27576",
    whatsappE164: "917596827576",
    email: "cloud9@gnhost.qd.je"
  },
  navras: {
    key: "navras",
    name: "Navras",
    fullName: "Navras Restaurant & Catering",
    phoneDisplay: "+91 75968 37576",
    whatsappE164: "917596837576",
    email: "navras@gnhost.qd.je"
  }
};

const SITE_CONFIG = {
  brandName: "G.N Hospitality Services",
  tagline: "Cloud 9 & Navras · Dining, Delivery, Banquets & Event Management",
  cityRegion: "",
  contactPhoneDisplay: "+91 75968 27576 (Cloud 9) · +91 75968 37576 (Navras)",
  whatsappNumberE164: "917596827576",
  contactEmail: "cloud9@gnhost.qd.je",
  bookingWebhookUrl: ""    // Optional Google Apps Script / Form endpoint to store booking/delivery inquiries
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
function toggleCustomEventField() {
  const sel = document.getElementById("bkService");
  const wrap = document.getElementById("bkCustomEventWrap");
  if (!sel || !wrap) return;
  wrap.classList.toggle("hidden", sel.value !== "Other Event");
}

function toggleQuickMenuChip(btn) {
  if (!btn || !btn.classList) return;
  const next = !btn.classList.contains("active");
  btn.classList.toggle("active", next);
  if (typeof btn.setAttribute === "function") btn.setAttribute("aria-pressed", String(next));
}

function getSelectedQuickMenuItems() {
  if (typeof document === "undefined" || !document.querySelectorAll) return [];
  return Array.from(document.querySelectorAll("#bkQuickMenu .qm-chip.active"))
    .map(b => (b.dataset && b.dataset.qm) || b.textContent || "")
    .map(s => String(s).trim())
    .filter(Boolean);
}

function prefillBooking(venueOrService, focusField) {
  const outletSel = document.getElementById("bkOutlet");
  const svcSel = document.getElementById("bkService");
  if (venueOrService) {
    if (outletSel) {
      if (/cloud\s*9/i.test(venueOrService)) outletSel.value = "Cloud 9";
      else if (/navras/i.test(venueOrService)) outletSel.value = "Navras";
      else if (/banquet|corporate|catering/i.test(venueOrService)) outletSel.value = "Either / Both Outlets";
    }
    if (svcSel) {
      if (/dining/i.test(venueOrService)) svcSel.value = "Table Reservation";
      else {
        const opts = Array.from(svcSel.options).map(o => o.value);
        if (opts.includes(venueOrService)) svcSel.value = venueOrService;
      }
      toggleCustomEventField();
    }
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
    lbImg.classList.remove("square-fit");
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
  const fmt = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit"
  });
  const parts = fmt.formatToParts(d);
  const get = t => (parts.find(p => p.type === t) || {}).value || "";
  return `${get("year")}-${get("month")}-${get("day")}`;
}

function getIstWeekday() {
  return new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Kolkata",
    weekday: "short"
  }).format(new Date());
}

function isCloud9ClosedToday() {
  return getIstWeekday() === "Mon";
}

function isCloud9ClosedDate(isoDate) {
  if (!isoDate || !/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return false;
  return new Date(`${isoDate}T12:00:00Z`).getUTCDay() === 1;
}

function updateCloud9OffDayHint() {
  const hint = document.getElementById("bkCloud9OffHint");
  if (!hint) return;
  const outlet = (document.getElementById("bkOutlet")?.value || "").trim();
  const date = (document.getElementById("bkDate")?.value || "").trim();
  const show = outlet === "Cloud 9" && isCloud9ClosedDate(date);
  hint.classList.toggle("hidden", !show);
}

function collectBookingPayload() {
  const name = (document.getElementById("bkName")?.value || "").trim();
  const phone = (document.getElementById("bkPhone")?.value || "").trim();
  const outlet = (document.getElementById("bkOutlet")?.value || "Cloud 9").trim();
  const rawService = (document.getElementById("bkService")?.value || "Table Reservation").trim();
  const customEvent = (document.getElementById("bkCustomEvent")?.value || "").trim();
  const service = rawService === "Other Event" && customEvent ? `Other Event (${customEvent})` : rawService;
  const date = (document.getElementById("bkDate")?.value || "").trim();
  const guests = Number(document.getElementById("bkGuests")?.value || 0);
  const quickMenu = getSelectedQuickMenuItems();
  const notes = (document.getElementById("bkNotes")?.value || "").trim();
  return { name, phone, outlet, service, rawService, customEvent, date, guests, quickMenu, notes };
}

function validateBooking(p) {
  if (!p.name || p.name.length < 2) return "Please enter your full name.";
  if (!/^\+?[0-9\s-]{8,16}$/.test(p.phone)) return "Please enter a valid 10-digit phone number.";
  if (p.rawService === "Other Event" && (!p.customEvent || p.customEvent.length < 2)) {
    return "Please specify your event type.";
  }
  if (!p.date) return "Please select an event or reservation date.";
  if (p.date < getTodayIso()) return "Please choose today or a future date.";
  if (p.outlet === "Cloud 9" && isCloud9ClosedDate(p.date)) {
    return "Cloud 9 is closed on Mondays (weekly off). Please choose Tuesday–Sunday or select Navras.";
  }
  if (!isFinite(p.guests) || p.guests < 1 || p.guests > 2000) return "Please enter guest count between 1 and 2,000.";
  return "";
}

function buildBookingSummaryText(refCode, p) {
  const lines = [
    `*G.N Hospitality Services — Inquiry (${refCode})*`,
    `Outlet: ${p.outlet}`,
    `Event / Booking Type: ${p.service}`,
    `Guest Name: ${p.name}`,
    `Phone: ${p.phone}`,
    `Date: ${p.date}`,
    `Guests: ${p.guests}`
  ];
  if (p.quickMenu && p.quickMenu.length) lines.push(`Quick Menu Selections: ${p.quickMenu.join(", ")}`);
  if (p.outlet === "Either / Both Outlets" && isCloud9ClosedDate(p.date)) {
    lines.push("Schedule Note: Cloud 9 is closed on Mondays — request for Navras or alternate date.");
  }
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
    const targetOutlet = /cloud\s*9/i.test(String(p.outlet || ""))
      ? OUTLET_CONTACTS.cloud9
      : OUTLET_CONTACTS.navras;
    const digits = String((targetOutlet && targetOutlet.whatsappE164) || SITE_CONFIG.whatsappNumberE164 || "").replace(/\D/g, "");
    if (digits.length >= 10) {
      const waUrl = `https://wa.me/${digits}?text=${encodeURIComponent(summary)}`;
      window.open(waUrl, "_blank", "noopener,noreferrer");
      showBookingStatus(
        "ok",
        `Opened WhatsApp (${escapeHtml(targetOutlet.name)}: ${escapeHtml(targetOutlet.phoneDisplay)}) for <strong>${escapeHtml(p.service)}</strong> at ${escapeHtml(p.outlet)} (${escapeHtml(p.date)}, ${p.guests} guests).`
      );
      return;
    }
    const copied = await copyTextSafe(summary);
    showBookingStatus(
      "ok",
      `Inquiry <strong>${escapeHtml(refCode)}</strong> prepared for ${escapeHtml(p.service)} at ${escapeHtml(p.outlet)} on ${escapeHtml(p.date)} (${p.guests} guests). ${copied ? "Summary copied to clipboard." : ""}`
    );
    return;
  }

  const copied = await copyTextSafe(summary);
  showBookingStatus(
    "ok",
    `Thank you, <strong>${escapeHtml(p.name)}</strong>! Reference <strong>${escapeHtml(refCode)}</strong> recorded for ${escapeHtml(p.service)} at ${escapeHtml(p.outlet)} (${escapeHtml(p.date)}, ${p.guests} guests).${copied ? " Summary copied to clipboard." : ""}`
  );
  showToast(`Inquiry ${refCode} ready`);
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
    phoneEl.innerHTML = `<strong>Cloud 9:</strong> <a href="tel:+${OUTLET_CONTACTS.cloud9.whatsappE164}">${escapeHtml(OUTLET_CONTACTS.cloud9.phoneDisplay)}</a> · <a href="mailto:${escapeHtml(OUTLET_CONTACTS.cloud9.email)}">${escapeHtml(OUTLET_CONTACTS.cloud9.email)}</a>`;
  }
  const emailEl = document.getElementById("footerContactEmail");
  if (emailEl) {
    emailEl.innerHTML = `<strong>Navras:</strong> <a href="tel:+${OUTLET_CONTACTS.navras.whatsappE164}">${escapeHtml(OUTLET_CONTACTS.navras.phoneDisplay)}</a> · <a href="mailto:${escapeHtml(OUTLET_CONTACTS.navras.email)}">${escapeHtml(OUTLET_CONTACTS.navras.email)}</a>`;
    emailEl.removeAttribute("href");
  }
  const cityEl = document.getElementById("footerCityLabel");
  if (cityEl) {
    if (SITE_CONFIG.cityRegion) {
      cityEl.textContent = SITE_CONFIG.cityRegion;
      cityEl.hidden = false;
    } else {
      cityEl.hidden = true;
    }
  }
  const heroBadge = document.getElementById("heroStatusBadge");
  if (heroBadge) {
    heroBadge.innerHTML = isCloud9ClosedToday()
      ? '<span class="live-pulse" aria-hidden="true"></span>Cloud 9 Closed Today (Mon) · Navras Open for Orders'
      : '<span class="live-pulse" aria-hidden="true"></span>Open for Direct Delivery &amp; 2027 Celebrations';
  }
  updateCloud9OffDayHint();
}

/* ---------- SKELETON LOADING HELPERS ---------- */
const _skelTimers = typeof WeakMap === "function" ? new WeakMap() : null;
const _skelLastStatus = new Map();

function clearContainerSkeleton(el, statusId) {
  if (!el) return;
  if (_skelTimers && _skelTimers.has(el)) {
    clearTimeout(_skelTimers.get(el));
    _skelTimers.delete(el);
  }
  if (el.classList) el.classList.remove("skeleton");
  if (typeof el.removeAttribute === "function") {
    el.removeAttribute("aria-busy");
    el.removeAttribute("inert");
    el.removeAttribute("aria-hidden");
  }
  if (statusId && typeof document !== "undefined") {
    const st = document.getElementById(statusId);
    if (st) st.textContent = "";
  }
}

function flashSkeleton(el, statusId, message, durationMs = 190) {
  if (!el || typeof document === "undefined" || !document.body || typeof window === "undefined") return;
  if (typeof setTimeout !== "function") return;
  if (_skelTimers && _skelTimers.has(el)) {
    clearTimeout(_skelTimers.get(el));
  }
  el.classList.add("skeleton");
  el.setAttribute("aria-busy", "true");
  el.setAttribute("inert", "");
  el.setAttribute("aria-hidden", "true");

  const st = statusId ? document.getElementById(statusId) : null;
  if (st && message) {
    let text = String(message);
    if (text === _skelLastStatus.get(statusId)) text += "\u00A0";
    _skelLastStatus.set(statusId, text);
    st.textContent = text;
  }

  const reduced = Boolean(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  const wait = reduced ? Math.min(durationMs, 80) : durationMs;
  const tid = setTimeout(() => {
    clearContainerSkeleton(el, statusId);
  }, wait);
  if (_skelTimers) _skelTimers.set(el, tid);
}

function wireSkeletonImages(root) {
  if (!root || typeof root.querySelectorAll !== "function") return;
  const imgs = root.querySelectorAll(
    ".menu-item-thumb, .cat-thumb, .cat-head-thumb, .cart-item-thumb, .nye-dish-thumb"
  );
  imgs.forEach(img => {
    if (!img || (img.dataset && img.dataset.skelWired === "1")) return;
    if (img.dataset) img.dataset.skelWired = "1";
    const wrap =
      typeof img.closest === "function"
        ? img.closest(".menu-thumb-btn, .nye-thumb-btn")
        : null;

    const finish = ok => {
      if (wrap && wrap.classList) wrap.classList.remove("is-img-loading");
      if (img.classList) {
        img.classList.remove("img-skel-loading");
        img.classList.add(ok ? "is-loaded" : "is-img-error");
      }
    };

    if (img.complete) {
      finish(img.naturalWidth > 0);
      return;
    }

    if (wrap && wrap.classList) wrap.classList.add("is-img-loading");
    else if (img.classList) img.classList.add("img-skel-loading");

    if (typeof img.addEventListener === "function") {
      img.addEventListener("load", () => finish(true), { once: true });
      img.addEventListener("error", () => finish(false), { once: true });
    }
  });
}

if (typeof document !== "undefined") {
  document.addEventListener("DOMContentLoaded", () => {
    initTheme();
    hydrateConfigBindings();
    wireSkeletonImages(document);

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
