/* Special Notice Board — Upcoming Events, Live Offers & Marketing Campaigns (G.N Hospitality Services) */

const NOTICE_BOARD_ITEMS = [
  {
    id: "ntc-offer-free-delivery",
    type: "offer",
    badge: "LIVE OFFER",
    outlet: "Cloud 9 & Navras",
    dateLabel: "Active Daily",
    title: "FREE Home Delivery on Orders ₹350+",
    description:
      "Order straight from our kitchens with zero platform markup. Orders under ₹350 carry a flat ₹50 delivery fee — hit ₹350 subtotal to unlock FREE delivery automatically.",
    ctaLabel: "Order Delivery",
    ctaAction: "menu",
    ctaOutlet: "cloud9",
    shareText:
      "Order fresh directly from G.N Hospitality (Cloud IX & Navras): FREE Home Delivery on orders ₹350+ (₹50 under ₹350). Zero app markup! Order now: https://gnhost.qd.je/#menu"
  },
  {
    id: "ntc-offer-roti-packing",
    type: "offer",
    badge: "ZERO PACKING FEE",
    outlet: "Both Kitchens",
    dateLabel: "Always On",
    title: "No Packaging Charge on Roti & Naan",
    description:
      "Fresh Tandoori Roti, Naan & Naan Puri carry ₹0 packaging charges. Standard eco-pack rates apply only on other items: ₹7/item at Navras and ₹10/item at Cloud IX.",
    ctaLabel: "Browse Breads",
    ctaAction: "breads",
    ctaOutlet: "navras",
    shareText:
      "Zero packaging fee on all Roti, Naan & Naan Puri at Cloud IX & Navras! Other items: ₹7 packing at Navras, ₹10 at Cloud IX. Order direct: https://gnhost.qd.je/#menu"
  },
  {
    id: "ntc-offer-qr-only",
    type: "offer",
    badge: "QR PAYMENT",
    outlet: "Contactless Checkout",
    dateLabel: "Fast & Verified",
    title: "Instant QR / UPI Payment Only",
    description:
      "Enjoy quick, transparent digital checkout with +5% GST billing. Simply place your order ticket on WhatsApp and pay via the official outlet QR code shared upon confirmation.",
    ctaLabel: "Start Ordering",
    ctaAction: "menu",
    ctaOutlet: "cloud9",
    shareText:
      "Seamless contactless ordering at G.N Hospitality (Cloud IX & Navras) — instant QR / UPI payment with direct kitchen confirmation: https://gnhost.qd.je/#menu"
  },
  {
    id: "ntc-evt-2027-banquet",
    type: "event",
    badge: "UPCOMING EVENT",
    outlet: "Cloud 9 · Navras · Banquets",
    dateLabel: "Now Booking 2027",
    title: "2027 Weddings, Receptions & Grand Galas",
    description:
      "Prime weekend and auspicious 2027 dates are now open for wedding banquets, anniversary celebrations, and corporate award nights with full culinary & floor-captain management.",
    ctaLabel: "Reserve Your Date",
    ctaAction: "booking",
    ctaService: "Banquet & Wedding Hall",
    shareText:
      "2027 Banquet & Wedding Bookings are now open at G.N Hospitality Services (Cloud 9 & Navras). Call +91 75968 37576 or enquire at https://gnhost.qd.je/#book"
  },
  {
    id: "ntc-evt-weekend-lounge",
    type: "event",
    badge: "UPCOMING EVENT",
    outlet: "Cloud IX · Silver Lining Bar",
    dateLabel: "Every Evening",
    title: "Lounge Evenings, Tandoor & Mocktail Nights",
    description:
      "Gather friends and family at the newly styled Cloud IX lounge & Silver Lining Bar for clay-oven Chef's Specials like Bhatti Ka Murgh, Cinnamon Pineapple & signature coolers.",
    ctaLabel: "Prebook a Table",
    ctaAction: "booking",
    ctaService: "Cloud 9 Dining",
    shareText:
      "Spend your evening at Cloud IX Restaurant & Silver Lining Bar! Prebook your lounge table & tandoor platters: +91 75968 27576 · https://gnhost.qd.je/#outlets"
  },
  {
    id: "ntc-evt-navras-daily",
    type: "event",
    badge: "DAILY SPECIAL",
    outlet: "Navras Restaurant & Catering",
    dateLabel: "Breakfast to Dinner",
    title: "Morning Breakfast, Hot Momos & Family Feasts",
    description:
      "Start your day with Naan Puri with Bhaji & fresh omelettes, unwind with steam or fried momos, or order classic Indian & Chinese family spreads straight to your doorstep.",
    ctaLabel: "Explore Navras Menu",
    ctaAction: "menu",
    ctaOutlet: "navras",
    shareText:
      "Breakfast, Hot Momos, Tandoor & Family Dinner spreads ready at Navras Restaurant & Catering! Order direct (+91 75968 37576): https://gnhost.qd.je/#menu"
  },
  {
    id: "ntc-cmp-eat-good",
    type: "campaign",
    badge: "MARKETING CAMPAIGN",
    outlet: "Brand Spotlight",
    dateLabel: "#EatGoodFeelGood",
    title: "Order Direct — Support Local Hospitality",
    description:
      "Good food brings people together. Share this campaign link with friends and family so everyone gets authentic Cloud IX & Navras menu rates with direct kitchen care.",
    ctaLabel: "Open Direct Menu",
    ctaAction: "menu",
    ctaOutlet: "cloud9",
    shareText:
      "Good Food Brings People Together • Eat Good Feel Good! Skip inflated app fees — order directly from Cloud IX (+91 75968 27576) & Navras (+91 75968 37576) at https://gnhost.qd.je/#menu"
  },
  {
    id: "ntc-cmp-corporate",
    type: "campaign",
    badge: "MARKETING CAMPAIGN",
    outlet: "B2B & Outdoor Catering",
    dateLabel: "Party & Bulk Orders",
    title: "Office Lunch Boxes & House-Party Catering",
    description:
      "Planning a birthday, housewarming, or corporate team lunch? Our kitchen brigade delivers custom multi-cuisine platters and full outdoor catering with uniformed stewards.",
    ctaLabel: "Request Catering Quote",
    ctaAction: "booking",
    ctaService: "Outdoor Catering",
    shareText:
      "Hosting a house party, birthday, or office lunch? Book custom catering & bulk orders with G.N Hospitality Services (+91 75968 37576): https://gnhost.qd.je/#book"
  },
  {
    id: "ntc-cmp-new-look",
    type: "campaign",
    badge: "MARKETING CAMPAIGN",
    outlet: "Cloud IX Showcase",
    dateLabel: "Fresh Showcase",
    title: "New Cloud IX Night Ambience & Lounge Gallery",
    description:
      "Explore fresh evening photographs of the illuminated Cloud IX facade, Silver Lining island bar, rattan panoramic lounge, and signature handwoven cloud wall art.",
    ctaLabel: "View Photo Gallery",
    ctaAction: "gallery",
    shareText:
      "Take a look inside the refreshed Cloud IX Restaurant & Silver Lining Bar by G.N Hospitality: https://gnhost.qd.je/#gallery"
  }
];

let activeNoticeFilter = "all";

function filterNotices(type) {
  activeNoticeFilter = type || "all";
  document.querySelectorAll("[data-notice-filter]").forEach(btn => {
    const match = btn.dataset.noticeFilter === activeNoticeFilter;
    btn.classList.toggle("active", match);
    btn.setAttribute("aria-pressed", String(match));
  });
  renderNoticeBoard();
}

function handleNoticeAction(noticeId) {
  const item = NOTICE_BOARD_ITEMS.find(n => n.id === noticeId);
  if (!item) return;
  if (item.ctaAction === "menu" && typeof selectMenuOutlet === "function") {
    selectMenuOutlet(item.ctaOutlet || "cloud9", true);
    return;
  }
  if (item.ctaAction === "breads" && typeof selectMenuOutlet === "function") {
    selectMenuOutlet(item.ctaOutlet || "navras", true);
    if (typeof setMenuCategory === "function") {
      setMenuCategory(item.ctaOutlet === "cloud9" ? "c9-naan" : "nv-breads");
    }
    return;
  }
  if (item.ctaAction === "booking" && typeof prefillBooking === "function") {
    prefillBooking(item.ctaService || "Cloud 9 Dining");
    return;
  }
  if (item.ctaAction === "gallery") {
    const g = document.getElementById("gallery");
    if (g && typeof g.scrollIntoView === "function") g.scrollIntoView({ behavior: "smooth", block: "start" });
  }
}

function shareNoticeWhatsApp(noticeId) {
  const item = NOTICE_BOARD_ITEMS.find(n => n.id === noticeId);
  if (!item) return;
  const waUrl = `https://wa.me/?text=${encodeURIComponent(item.shareText)}`;
  if (typeof window !== "undefined" && window.open) {
    window.open(waUrl, "_blank", "noopener,noreferrer");
  }
}

async function copyNoticeCaption(noticeId) {
  const item = NOTICE_BOARD_ITEMS.find(n => n.id === noticeId);
  if (!item) return;
  const ok = typeof copyTextSafe === "function" ? await copyTextSafe(item.shareText) : false;
  if (typeof showToast === "function") {
    showToast(ok ? "Campaign text copied!" : "Copy blocked by browser");
  }
}

function renderNoticeBoard() {
  const grid = document.getElementById("noticeBoardGrid");
  if (!grid) return;

  const list =
    activeNoticeFilter === "all"
      ? NOTICE_BOARD_ITEMS
      : NOTICE_BOARD_ITEMS.filter(n => n.type === activeNoticeFilter);

  grid.innerHTML = list
    .map(n => {
      const toneClass = n.type === "event" ? "tone-event" : n.type === "campaign" ? "tone-campaign" : "tone-offer";
      const safeId = escapeHtml(n.id);
      return `
        <article class="notice-card ${toneClass}">
          <div class="notice-pin" aria-hidden="true"></div>
          <div class="notice-top">
            <span class="notice-badge">${escapeHtml(n.badge)}</span>
            <span class="notice-date">${escapeHtml(n.dateLabel)}</span>
          </div>
          <h3>${escapeHtml(n.title)}</h3>
          <div class="notice-outlet">${escapeHtml(n.outlet)}</div>
          <p>${escapeHtml(n.description)}</p>
          <div class="notice-actions">
            <button type="button" class="btn btn-primary btn-sm" data-notice-cta="${safeId}">${escapeHtml(n.ctaLabel)}</button>
            <button type="button" class="btn btn-outline btn-sm" data-notice-share="${safeId}">Share</button>
            <button type="button" class="btn btn-outline btn-sm" data-notice-copy="${safeId}">Copy</button>
          </div>
        </article>
      `;
    })
    .join("");
}

function initNoticeBoard() {
  renderNoticeBoard();
  const grid = document.getElementById("noticeBoardGrid");
  if (grid && grid.addEventListener) {
    grid.addEventListener("click", e => {
      const cta = e.target && typeof e.target.closest === "function" ? e.target.closest("[data-notice-cta]") : null;
      if (cta) {
        handleNoticeAction(cta.dataset.noticeCta);
        return;
      }
      const share = e.target && typeof e.target.closest === "function" ? e.target.closest("[data-notice-share]") : null;
      if (share) {
        shareNoticeWhatsApp(share.dataset.noticeShare);
        return;
      }
      const copy = e.target && typeof e.target.closest === "function" ? e.target.closest("[data-notice-copy]") : null;
      if (copy) {
        copyNoticeCaption(copy.dataset.noticeCopy);
      }
    });
  }
}

if (typeof document !== "undefined" && document.addEventListener) {
  document.addEventListener("DOMContentLoaded", initNoticeBoard);
}
