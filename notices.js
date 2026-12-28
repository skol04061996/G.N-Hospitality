/* Special Notice Board — Upcoming Events, Live Offers & Marketing Campaigns (G.N Hospitality Services) */

const NYE_POSTER_EVENT = {
  id: "ntc-spotlight-nye-2026",
  posterSrc: "assets/nye-2026-poster.jpg",
  posterAlt: "The Grand Countdown — New Year Eve @POI Midnight Celebration Menu poster with 15% Early Bird Discount until 29 Dec 2026 at 20:00 HRS",
  deadlineIso: "2026-12-29T20:00:00+05:30",
  badge: "FEATURED EVENT · 15% OFF",
  title: "The Grand Countdown — New Year Eve @POI",
  subtitle: "Midnight Celebration Menu · Early Bird Special Offer (15% Discount!)",
  deadlineText: "Book by 29 Dec 2026 @ 20:00 HRS",
  phoneDisplay: "+91 75968 27576",
  whatsappE164: "917596827576",
  shareText:
    "🎉 THE GRAND COUNTDOWN — NEW YEAR EVE @POI! Midnight Celebration Menu with 15% EARLY BIRD DISCOUNT (Book by 29 Dec 2026 @ 20:00 HRS). Book @ +91 75968 27576 · See full poster & menu: https://gnhost.qd.je/#notices",
  sections: [
    {
      name: "1. Chaat GPT",
      items: [{ name: "Papdi Chaat", eb: 69, spot: 79 }]
    },
    {
      name: "2. Pahadon Se",
      items: [
        { name: "Veg Momo (5 Pcs)", eb: 79, spot: 91 },
        { name: "Chicken Momo (5 Pcs)", eb: 89, spot: 102 },
        { name: "Veg Noodles with Chilli Paneer (2 Pc)", eb: 139, spot: 160 },
        { name: "Veg Noodles with Chilli Chicken (2 Pc)", eb: 149, spot: 171 }
      ]
    },
    {
      name: "3. Park Street Ke Kathi Roll",
      items: [
        { name: "Paneer Kathi Roll", eb: 99, spot: 114 },
        { name: "Chicken Kathi Roll", eb: 99, spot: 114 }
      ]
    },
    {
      name: "4. Amritsari Chole Kulche",
      items: [
        { name: "Amritsari Chole Kulcha", eb: 109, spot: 125 },
        { name: "Paneer Hariyali Kebab (4 Pcs)", eb: 129, spot: 148 }
      ]
    },
    {
      name: "5. Purane Dilli Ke Kebab & CFC",
      items: [
        { name: "Pyare Kebab (Chicken) (4 Pcs)", eb: 129, spot: 148 },
        { name: "Hariyali Kebab (Chicken) (4 Pcs)", eb: 129, spot: 148 },
        { name: "Crispy Fried Chicken (3 Pcs)", eb: 99, spot: 114 }
      ]
    },
    {
      name: "6. Kuch Meetha Ho Jaye",
      items: [
        { name: "Gulab Jamun (2 Pcs)", eb: 40, spot: 46 },
        { name: "Gajar Ka Halwa", eb: 59, spot: 68 },
        { name: "Ice Cream", eb: 39, spot: 45 },
        { name: "Brownie with Hot Chocolate", eb: 69, spot: 79 }
      ]
    },
    {
      name: "7. Garam Chuski",
      items: [
        { name: "Tea", eb: 35, spot: 40 },
        { name: "Coffee", eb: 45, spot: 52 },
        { name: "Hot & Sour Soup", eb: 89, spot: 102 },
        { name: "Chicken Lemon Coriander Soup", eb: 99, spot: 114 }
      ]
    },
    {
      name: "8. Rang-E-Sherbat",
      items: [
        { name: "Virgin Mojito", eb: 89, spot: 102 },
        { name: "Mango Passion Cooler", eb: 89, spot: 102 },
        { name: "Kala Khatta", eb: 89, spot: 102 }
      ]
    },
    {
      name: "9. Kolkata Dum Biryani",
      items: [
        { name: "Veg Biryani", eb: 99, spot: 114 },
        { name: "Chicken Biryani", eb: 110, spot: 127 }
      ]
    }
  ]
};

const NOTICE_BOARD_ITEMS = [
  {
    id: "ntc-offer-free-delivery",
    type: "offer",
    badge: "LIVE OFFER",
    outlet: "Cloud 9 & Navras",
    dateLabel: "Active Daily",
    title: "FREE Home Delivery on Orders ₹350+",
    description:
      "Order straight from our kitchens with zero platform markup. Orders under ₹350 carry a flat ₹50 delivery fee (with no packing charge) — hit ₹350 subtotal to unlock FREE delivery automatically.",
    ctaLabel: "Order Delivery",
    ctaAction: "menu",
    ctaOutlet: "cloud9",
    shareText:
      "Order fresh directly from G.N Hospitality (Cloud IX & Navras): FREE Home Delivery on orders ₹350+ (₹50 under ₹350, no packing charge). Zero app markup! Order now: https://gnhost.qd.je/#menu"
  },
  {
    id: "ntc-offer-roti-packing",
    type: "offer",
    badge: "NO EXTRA PACKING",
    outlet: "Both Kitchens",
    dateLabel: "Always On",
    title: "No Extra Packing Charge for Roti & Naan",
    description:
      "There is no extra packing charge for fresh Tandoori Roti, Naan & Naan Puri. Packing is also waived whenever the ₹50 delivery fee applies; otherwise ₹7/item at Navras and ₹10/item at Cloud IX.",
    ctaLabel: "Browse Breads",
    ctaAction: "breads",
    ctaOutlet: "navras",
    shareText:
      "No extra packing charge for Roti, Naan & Naan Puri at Cloud IX & Navras — and packing is waived whenever ₹50 delivery applies! Order direct: https://gnhost.qd.je/#menu"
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
    outlet: "Cloud IX & Navras",
    dateLabel: "Interactive Menu",
    title: "Explore Our New 3D Scrapbook Menu",
    description:
      "Turn pages by hand, peel every dish off cream paper into a 3D serving board, pull cheesy slices, break golden yolks, paste your own stickers, or spin the 5-room carousel.",
    ctaLabel: "Open 3D Menu",
    ctaAction: "menu",
    ctaOutlet: "cloud9",
    shareText:
      "Try the new interactive 3D Scrapbook Menu at G.N Hospitality (Cloud IX & Navras) — every dish has photos & direct QR ordering: https://gnhost.qd.je/#menu"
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
  if (typeof flashSkeleton === "function" && typeof document !== "undefined") {
    flashSkeleton(document.getElementById("noticeBoardGrid"), "noticeLoadingStatus", "Updating notice board…", 160);
    const spot = document.getElementById("noticeSpotlight");
    if (spot && spot.classList && !spot.classList.contains("hidden")) {
      flashSkeleton(spot, null, "", 160);
    }
  }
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

function formatNyeCountdown() {
  const diff = new Date(NYE_POSTER_EVENT.deadlineIso).getTime() - Date.now();
  if (diff <= 0) return "On-The-Spot Menu Active";
  const mins = Math.floor(diff / 60000);
  const days = Math.floor(mins / 1440);
  const hours = Math.floor((mins % 1440) / 60);
  const remMins = mins % 60;
  return days > 0
    ? `Early Bird ends in ${days}d ${hours}h ${remMins}m`
    : `Early Bird ends in ${hours}h ${remMins}m`;
}

function updateNyeCountdown() {
  const el = document.getElementById("nyeCountdownPill");
  if (el) el.textContent = formatNyeCountdown();
}

function openPosterLightbox(src, caption, squareFit) {
  const modal = document.getElementById("lightboxModal");
  const lbImg = document.getElementById("lightboxImg");
  const lbCap = document.getElementById("lightboxCaption");
  if (!modal || !lbImg) return;
  if (typeof lightboxItems !== "undefined") lightboxItems = [];
  lbImg.src = src;
  lbImg.alt = caption || "";
  if (lbImg.classList) lbImg.classList.toggle("square-fit", Boolean(squareFit));
  if (lbCap) lbCap.textContent = caption || "";
  modal.classList.add("open");
}

function getNyeDishImage(secName, dishName) {
  const n = String(dishName || "").toLowerCase();
  const s = String(secName || "").toLowerCase();
  if (n.includes("momo")) return "assets/menu/momo.jpg";
  if (n.includes("noodle")) return "assets/menu/noodles.jpg";
  if (n.includes("biryani")) return "assets/menu/biryani.jpg";
  if (n.includes("kulcha")) return "assets/menu/sandwich-puri.jpg";
  if (n.includes("paneer hariyali")) return "assets/menu/paneer-tikka.jpg";
  if (n.includes("pyare kebab") || n.includes("hariyali kebab")) return "assets/menu/tandoori-chicken.jpg";
  if (n.includes("crispy fried chicken")) return "assets/menu/chilli-chicken.jpg";
  if (n.includes("papdi") || n.includes("kathi roll") || s.includes("chaat") || s.includes("kathi")) return "assets/menu/chaat-roll.jpg";
  if (s.includes("meetha") || n.includes("gulab") || n.includes("halwa") || n.includes("ice cream") || n.includes("brownie")) return "assets/menu/dessert.jpg";
  if (n.includes("tea") || n.includes("coffee")) return "assets/menu/tea-coffee.jpg";
  if (n.includes("chicken lemon coriander soup")) return "assets/menu/soup-chicken.jpg";
  if (n.includes("soup")) return "assets/menu/soup-veg.jpg";
  if (s.includes("sherbat") || n.includes("mojito") || n.includes("cooler") || n.includes("kala khatta")) return "assets/menu/mocktail.jpg";
  return "assets/menu/chaat-roll.jpg";
}

function bookNyeEarlyBird() {
  const msg = [
    "*NEW YEAR EVE @POI — Early Bird Booking Request*",
    "Offer: 15% Early Bird Discount (Book by 29 Dec 2026 @ 20:00 HRS)",
    "Guest Name: ",
    "Number of Guests: ",
    "Preferred Items / Notes: "
  ].join("\n");
  const waUrl = `https://wa.me/${NYE_POSTER_EVENT.whatsappE164}?text=${encodeURIComponent(msg)}`;
  if (typeof window !== "undefined" && window.open) {
    window.open(waUrl, "_blank", "noopener,noreferrer");
  }
}

function shareNyePoster() {
  const waUrl = `https://wa.me/?text=${encodeURIComponent(NYE_POSTER_EVENT.shareText)}`;
  if (typeof window !== "undefined" && window.open) {
    window.open(waUrl, "_blank", "noopener,noreferrer");
  }
}

async function copyNyeCaption() {
  const ok = typeof copyTextSafe === "function" ? await copyTextSafe(NYE_POSTER_EVENT.shareText) : false;
  if (typeof showToast === "function") {
    showToast(ok ? "New Year Eve campaign copied!" : "Copy blocked by browser");
  }
}

function renderNoticeSpotlight() {
  const spotWrap = document.getElementById("noticeSpotlight");
  if (!spotWrap) return;
  if (typeof clearContainerSkeleton === "function") clearContainerSkeleton(spotWrap, "noticeLoadingStatus");
  const shouldShow = activeNoticeFilter === "all" || activeNoticeFilter === "event" || activeNoticeFilter === "offer";
  spotWrap.classList.toggle("hidden", !shouldShow);
  if (!shouldShow) {
    spotWrap.innerHTML = "";
    return;
  }

  const sectionsHtml = NYE_POSTER_EVENT.sections
    .map(sec => {
      const rows = sec.items
        .map(it => {
          const imgSrc = getNyeDishImage(sec.name, it.name);
          const cap = `${it.name} — Early Bird ₹${it.eb} (On The Spot ₹${it.spot})`;
          const thumbHtml = imgSrc
            ? `<button type="button" class="nye-thumb-btn" data-nye-action="view-dish" data-img="${escapeHtml(imgSrc)}" data-caption="${escapeHtml(cap)}" aria-label="View photo of ${escapeHtml(it.name)}"><img class="nye-dish-thumb" src="${escapeHtml(imgSrc)}" alt="${escapeHtml(it.name)}" width="38" height="38" loading="lazy" decoding="async" /></button>`
            : `<span class="nye-dish-tile" aria-hidden="true">✦</span>`;
          return `<div class="nye-dish-row"><div class="nye-dish-left">${thumbHtml}<span>${escapeHtml(it.name)}</span></div><span class="nye-prices"><b>₹${it.eb}</b><s>₹${it.spot}</s></span></div>`;
        })
        .join("");
      return `<div class="nye-sec-box"><h4>${escapeHtml(sec.name)}</h4>${rows}</div>`;
    })
    .join("");

  spotWrap.innerHTML = `
    <article class="nye-spotlight">
      <div class="nye-poster-col">
        <button type="button" class="nye-poster-btn" data-nye-action="view-poster" aria-label="View full New Year Eve @POI menu poster">
          <img src="${escapeHtml(NYE_POSTER_EVENT.posterSrc)}" alt="${escapeHtml(NYE_POSTER_EVENT.posterAlt)}" width="900" height="1600" loading="lazy" />
          <span class="nye-zoom-chip">Tap to Enlarge Poster</span>
        </button>
      </div>
      <div class="nye-info-col">
        <div class="nye-badges-row">
          <span class="nye-badge-gold">${escapeHtml(NYE_POSTER_EVENT.badge)}</span>
          <span id="nyeCountdownPill" class="nye-countdown">${escapeHtml(formatNyeCountdown())}</span>
        </div>
        <h3>${escapeHtml(NYE_POSTER_EVENT.title)}</h3>
        <p class="nye-sub">${escapeHtml(NYE_POSTER_EVENT.subtitle)} · <strong>${escapeHtml(NYE_POSTER_EVENT.deadlineText)}</strong></p>

        <div class="nye-highlights">
          <span class="nye-chip">Chaat GPT</span>
          <span class="nye-chip">Pahadon Se</span>
          <span class="nye-chip">Park Street Kathi Rolls</span>
          <span class="nye-chip">Amritsari Chole Kulche</span>
          <span class="nye-chip">Purane Dilli Kebabs</span>
          <span class="nye-chip">Kolkata Dum Biryani</span>
        </div>

        <details class="nye-menu-details">
          <summary>View Full 9-Section Midnight Menu (Early Bird vs On The Spot)</summary>
          <div class="nye-legend"><span><b>Bold</b> = Early Bird (-15%)</span><span><s>Struck</s> = On The Spot</span></div>
          <div class="nye-sections-grid">${sectionsHtml}</div>
        </details>

        <div class="nye-actions">
          <button type="button" class="btn btn-gold" data-nye-action="book">Book Early Bird (WhatsApp)</button>
          <a href="tel:+${escapeHtml(NYE_POSTER_EVENT.whatsappE164)}" class="btn nye-btn-ghost">Call ${escapeHtml(NYE_POSTER_EVENT.phoneDisplay)}</a>
          <button type="button" class="btn nye-btn-ghost" data-nye-action="view-poster">Full Poster</button>
          <button type="button" class="btn nye-btn-ghost" data-nye-action="share">Share</button>
          <button type="button" class="btn nye-btn-ghost" data-nye-action="copy">Copy</button>
        </div>
      </div>
    </article>
  `;
}

function renderNoticeBoard() {
  renderNoticeSpotlight();
  const grid = document.getElementById("noticeBoardGrid");
  if (!grid) return;
  if (typeof clearContainerSkeleton === "function") clearContainerSkeleton(grid);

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
  if (typeof wireSkeletonImages === "function" && typeof document !== "undefined") {
    wireSkeletonImages(document.getElementById("notices"));
  }
}

function initNoticeBoard() {
  renderNoticeBoard();
  if (typeof setInterval === "function") {
    setInterval(updateNyeCountdown, 60000);
  }
  const spotWrap = document.getElementById("noticeSpotlight");
  if (spotWrap && spotWrap.addEventListener) {
    spotWrap.addEventListener("click", e => {
      const btn = e.target && typeof e.target.closest === "function" ? e.target.closest("[data-nye-action]") : null;
      if (!btn) return;
      const act = btn.dataset.nyeAction;
      if (act === "view-poster") {
        openPosterLightbox(NYE_POSTER_EVENT.posterSrc, `${NYE_POSTER_EVENT.title} — ${NYE_POSTER_EVENT.deadlineText}`, true);
      } else if (act === "view-dish") {
        openPosterLightbox(btn.dataset.img, btn.dataset.caption, true);
      } else if (act === "book") {
        bookNyeEarlyBird();
      } else if (act === "share") {
        shareNyePoster();
      } else if (act === "copy") {
        copyNyeCaption();
      }
    });
  }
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
