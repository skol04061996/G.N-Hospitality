/* ============================================================
   G.N HOSPITALITY — 3D SCRAPBOOK MENU & FIVE-ROOM CAROUSEL
   Zero-dependency tactile menu built directly atop OUTLET_CATALOGS
   and the live cart / delivery system in delivery.js.
   ============================================================ */

const SB_STICKER_STORAGE_KEY = "gnh_scrapbook_stickers_v1";

const SB_PRESET_STICKERS = [
  { id: "stk-kiss", label: "Chef's Kiss", icon: "😘", bg: "#fff4de" },
  { id: "stk-must", label: "Must Try", icon: "🔥", bg: "#ffeae4" },
  { id: "stk-spicy", label: "Extra Spicy", icon: "🌶️", bg: "#ffe6e1" },
  { id: "stk-veg", label: "Pure Veg", icon: "🌿", bg: "#e8f8ec" },
  { id: "stk-date", label: "Date Night", icon: "💛", bg: "#fff7dc" },
  { id: "stk-bday", label: "Birthday Pick", icon: "🎉", bg: "#f4ecff" },
  { id: "stk-10", label: "10 / 10", icon: "💯", bg: "#e9f5ff" },
  { id: "stk-star", label: "Gold Star", icon: "⭐", bg: "#fff6d8" },
  { id: "stk-cheese", label: "Cheese Pull", icon: "🧀", bg: "#fff4c9" },
  { id: "stk-naan", label: "Best w/ Naan", icon: "🫓", bg: "#f7eee0" },
  { id: "stk-fam", label: "Family Fav", icon: "🍽️", bg: "#eef4ea" },
  { id: "stk-bar", label: "Bar Classic", icon: "🍸", bg: "#ecefff" }
];

const SB_ROOM_DEFS = [
  {
    key: "tandoor",
    title: "Tandoor & Fire",
    badge: "ROOM 01",
    desc: "Smoky clay-oven skewers, charred kebabs & signature tikka platters.",
    matchCats: ["c9-tandoor", "nv-tandoori-nonveg", "nv-tandoori-veg"]
  },
  {
    key: "wok",
    title: "Wok & Spice",
    badge: "ROOM 02",
    desc: "Glossy Indo-Chinese starters, steaming momos, soups, rice & noodles.",
    matchCats: ["c9-chinese-starters", "c9-soup", "c9-gravy-chinese", "c9-main", "nv-soup", "nv-veg-starters", "nv-nonveg-starters", "nv-momo", "nv-chinese-main", "nv-rice-noodles"]
  },
  {
    key: "curries",
    title: "Royal Curries",
    badge: "ROOM 03",
    desc: "Slow-simmered copper-handi dals, paneer makhani, chicken & Rohu fish gravies.",
    matchCats: ["c9-gravy-indian", "nv-veg-main", "nv-nonveg-main"]
  },
  {
    key: "breads",
    title: "Breads & Fresh",
    badge: "ROOM 04",
    desc: "Blistered tandoori roti, butter garlic naan, breakfast & crisp salads.",
    matchCats: ["c9-breads", "c9-naan", "c9-salad", "nv-breads", "nv-breakfast", "nv-salad"]
  },
  {
    key: "bar",
    title: "Bar & Sweet",
    badge: "ROOM 05",
    desc: "Silver Lining mocktails, classic cocktails & syrupy Indian desserts.",
    matchCats: ["c9-mocktail", "c9-cocktail", "nv-dessert"]
  }
];

const sbState = {
  viewMode: "scrapbook", // "scrapbook" | "grid"
  bookMode: "book",      // "book" | "carousel"
  pageIdx: 0,
  liftState: "board",    // "sticker" | "peel" | "board"
  propMode: "auto",      // "auto" | "cheese" | "yolk"
  yolkBroken: false,
  trayOpen: false,
  carouselIdx: 0,
  carouselDeg: 0,
  stickersBySpread: {},
  flipTimer: null,
  peelTimer: null
};

function sbLoadStickers() {
  try {
    const raw = JSON.parse(localStorage.getItem(SB_STICKER_STORAGE_KEY) || "{}");
    sbState.stickersBySpread = raw && typeof raw === "object" ? raw : {};
  } catch (_) {
    sbState.stickersBySpread = {};
  }
}

function sbSaveStickers() {
  try {
    localStorage.setItem(SB_STICKER_STORAGE_KEY, JSON.stringify(sbState.stickersBySpread));
  } catch (_) {
    if (typeof showToast === "function") showToast("Sticker storage full — remove a photo sticker first.");
  }
}

function sbGetSpreads(outletKey) {
  const key = outletKey || (typeof deliveryState !== "undefined" ? deliveryState.activeOutlet : "cloud9");
  const catObj = typeof OUTLET_CATALOGS !== "undefined" ? OUTLET_CATALOGS[key] : null;
  if (!catObj) return [];
  const vegOnly = typeof deliveryState !== "undefined" ? Boolean(deliveryState.vegOnly) : false;
  const list = [];
  catObj.categories.forEach(cat => {
    cat.items.forEach(item => {
      if (vegOnly) {
        const hasVeg = item.diet === "veg" || (item.variants && item.variants.some(v => v.diet === "veg"));
        if (!hasVeg) return;
      }
      list.push({
        outletKey: key,
        catId: cat.id,
        catName: cat.name,
        noPacking: Boolean(cat.noPacking),
        item
      });
    });
  });
  return list;
}

function sbDetectDefaultProp(spread) {
  if (!spread) return "auto";
  const name = String(spread.item.name || "").toLowerCase();
  const cat = String(spread.catId || "").toLowerCase();
  if (name.includes("egg") || name.includes("omelette") || name.includes("boiled") || cat.includes("breakfast")) {
    if (!name.includes("naan puri") && !name.includes("veg sandwich") && !name.includes("chicken sandwich")) {
      return "yolk";
    }
  }
  if (name.includes("cheese") || name.includes("paneer") || name.includes("sandwich")) {
    return "cheese";
  }
  return "auto";
}

function sbGetEffectiveProp(spread) {
  if (sbState.propMode === "cheese" || sbState.propMode === "yolk") return sbState.propMode;
  return sbDetectDefaultProp(spread);
}

function sbGetTastingNote(spread) {
  const n = String(spread.item.name || "").toLowerCase();
  const c = String(spread.catId || "").toLowerCase();
  if (spread.item.barOnly) return "Crafted at Silver Lining Bar for dine-in evenings. Prebook your table to unlock this pour.";
  if (c.includes("mocktail")) return "Chilled, vibrant, and citrus-bright — muddled fresh to cool down a warm evening.";
  if (c.includes("bread") || c.includes("naan")) return "Pulled blistering hot off the clay-oven wall with zero extra packing charge.";
  if (n.includes("cheese")) return "Loaded with molten golden cheese — switch on Cheese Pull & drag the slice right on the board!";
  if (n.includes("egg") || n.includes("omelette")) return "Rich, golden & comforting — tap the egg yolk right on the 3D board to crack it open!";
  if (c.includes("tandoor")) return "Marinated overnight in warm spices and charred over live embers until smoky and juicy.";
  if (c.includes("momo")) return "Delicately pleated and served steaming with fiery roasted garlic-chili chutney.";
  if (c.includes("soup")) return "Piping hot, fragrant broth garnished with crisp scallions and fresh herbs.";
  if (c.includes("dessert")) return "A sweet finale steeped in cardamom warmth and plated for sharing.";
  if (c.includes("salad")) return "Crisp garden cuts chilled and plated bright with fresh lime.";
  if (n.includes("biryani") || n.includes("fried rice") || n.includes("pulao")) return "Long-grain aromatic rice tossed over high flame for delicate smoky depth.";
  if (n.includes("noodle")) return "Wok-seared ribbons tossed crisp with colorful peppers and toasted garlic.";
  return "Prepared fresh to order in our kitchen — peel the sticker to inspect the plated 3D board.";
}

function sbIsHotDish(spread) {
  const c = String(spread.catId || "").toLowerCase();
  return !(c.includes("salad") || c.includes("mocktail") || c.includes("cocktail") || (spread.item.name || "").toLowerCase().includes("ice cream"));
}

function sbSpreadKey(spread) {
  return `${spread.outletKey}:${spread.item.id}`;
}

function setMenuViewMode(mode) {
  sbState.viewMode = mode === "grid" ? "grid" : "scrapbook";
  const sbWrap = document.getElementById("scrapbookSection");
  const gridWrap = document.getElementById("classicGridSection");
  if (sbWrap) sbWrap.classList.toggle("hidden", sbState.viewMode !== "scrapbook");
  if (gridWrap) gridWrap.classList.toggle("hidden", sbState.viewMode !== "grid");
  document.querySelectorAll("[data-menu-view]").forEach(btn => {
    const act = btn.dataset.menuView === sbState.viewMode;
    btn.classList.toggle("active", act);
    btn.setAttribute("aria-pressed", String(act));
  });
  if (sbState.viewMode === "scrapbook") {
    sbRender();
  }
}

function sbTriggerPeelSequence() {
  clearTimeout(sbState.peelTimer);
  const reduced = typeof window !== "undefined" && window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduced) {
    sbState.liftState = "board";
    sbApplyLiftDom();
    return;
  }
  sbState.liftState = "sticker";
  sbApplyLiftDom();
  sbState.peelTimer = setTimeout(() => {
    sbState.liftState = "peel";
    sbApplyLiftDom();
    sbState.peelTimer = setTimeout(() => {
      sbState.liftState = "board";
      sbApplyLiftDom();
    }, 240);
  }, 160);
}

function sbApplyLiftDom() {
  const zone = document.getElementById("sbBoardZone");
  if (zone) zone.dataset.lift = sbState.liftState;
  const toggleBtn = document.getElementById("sbBtnPeelToggle");
  if (toggleBtn) {
    toggleBtn.textContent = sbState.liftState === "board" ? "Flatten Sticker" : "Peel to 3D Board";
  }
}

function sbTogglePeel() {
  clearTimeout(sbState.peelTimer);
  if (sbState.liftState === "board") {
    sbState.liftState = "sticker";
    sbApplyLiftDom();
  } else {
    sbState.liftState = "peel";
    sbApplyLiftDom();
    sbState.peelTimer = setTimeout(() => {
      sbState.liftState = "board";
      sbApplyLiftDom();
    }, 230);
  }
}

function sbSetPropMode(mode) {
  sbState.propMode = mode === "cheese" || mode === "yolk" ? mode : "auto";
  sbState.yolkBroken = false;
  if (sbState.liftState !== "board") sbState.liftState = "board";
  sbRender();
}

function sbTurnPage(delta, jumpIndex) {
  const spreads = sbGetSpreads();
  if (!spreads.length) return;
  const prevIdx = sbState.pageIdx;
  const nextIdx =
    typeof jumpIndex === "number"
      ? Math.max(0, Math.min(jumpIndex, spreads.length - 1))
      : (prevIdx + delta + spreads.length) % spreads.length;
  if (nextIdx === prevIdx && typeof jumpIndex === "number") return;

  const dir = delta >= 0 ? "next" : "prev";
  sbState.pageIdx = nextIdx;
  sbState.yolkBroken = false;
  sbAnimateFlipSheet(dir, spreads[prevIdx]);
  sbRender();
  sbTriggerPeelSequence();
}

function sbAnimateFlipSheet(dir, prevSpread) {
  const sheet = document.getElementById("sbFlipSheet");
  if (!sheet || !prevSpread) return;
  const reduced = typeof window !== "undefined" && window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduced) return;

  clearTimeout(sbState.flipTimer);
  sheet.className = `sb-flip-sheet dir-${dir} is-visible`;
  const inner = sheet.querySelector(".sb-flip-sheet-inner");
  if (inner) {
    inner.textContent = prevSpread.item.name;
  }
  sheet.style.transition = "none";
  sheet.style.transform = "rotateY(0deg)";
  void sheet.offsetWidth;
  sheet.style.transition = "transform 0.56s cubic-bezier(0.28, 0.72, 0.24, 1), opacity 0.2s ease 0.38s";
  sheet.style.transform = dir === "next" ? "rotateY(-165deg)" : "rotateY(165deg)";
  sheet.style.opacity = "0";
  sbState.flipTimer = setTimeout(() => {
    sheet.className = "sb-flip-sheet";
    sheet.style.opacity = "";
    sheet.style.transform = "";
  }, 600);
}

function sbToggleCarousel(forceMode) {
  sbState.bookMode = forceMode || (sbState.bookMode === "book" ? "carousel" : "book");
  if (sbState.bookMode === "carousel") {
    sbUpdateCarouselGeometry();
  }
  sbRender();
}

function sbStepCarousel(delta) {
  sbState.carouselIdx = (sbState.carouselIdx + delta + 5) % 5;
  sbState.carouselDeg -= delta * 72;
  sbApplyCarouselTransform();
}

function sbGoToCarouselRoom(idx) {
  const diff = idx - sbState.carouselIdx;
  const shortest = ((diff + 7) % 5) - 2;
  sbState.carouselIdx = ((idx % 5) + 5) % 5;
  sbState.carouselDeg -= shortest * 72;
  sbApplyCarouselTransform();
}

function sbUpdateCarouselGeometry() {
  const vp = document.getElementById("sbCarouselViewport");
  const ring = document.getElementById("sbCarouselRing");
  if (!ring) return;
  const vw = vp ? vp.clientWidth : 640;
  const panelW = vw < 480 ? 226 : vw < 760 ? 250 : 272;
  const radius = Math.round(panelW / (2 * Math.tan(Math.PI / 5))) + (vw < 480 ? 18 : 26);
  ring.style.setProperty("--room-w", `${panelW}px`);
  ring.style.setProperty("--room-z", `${radius}px`);
}

function sbApplyCarouselTransform() {
  const ring = document.getElementById("sbCarouselRing");
  if (ring) ring.style.setProperty("--carousel-deg", `${sbState.carouselDeg}deg`);
  document.querySelectorAll(".sb-room-card").forEach((el, idx) => {
    el.classList.toggle("is-front", idx === sbState.carouselIdx);
  });
  document.querySelectorAll(".sb-room-dot").forEach((el, idx) => {
    const act = idx === sbState.carouselIdx;
    el.classList.toggle("active", act);
    el.setAttribute("aria-pressed", String(act));
  });
}

function sbOpenDishFromCarousel(itemId) {
  const spreads = sbGetSpreads();
  const idx = spreads.findIndex(s => s.item.id === itemId);
  sbState.bookMode = "book";
  if (idx >= 0) sbState.pageIdx = idx;
  sbState.yolkBroken = false;
  sbRender();
  sbTriggerPeelSequence();
}

function sbToggleStickerTray() {
  sbState.trayOpen = !sbState.trayOpen;
  const tray = document.getElementById("sbStickerTray");
  const btn = document.getElementById("sbBtnStickers");
  if (tray) tray.classList.toggle("hidden", !sbState.trayOpen);
  if (btn) {
    btn.classList.toggle("active", sbState.trayOpen);
    btn.setAttribute("aria-expanded", String(sbState.trayOpen));
  }
}

function sbAddPresetSticker(stickerId) {
  const spreads = sbGetSpreads();
  const spread = spreads[sbState.pageIdx];
  if (!spread) return;
  const preset = SB_PRESET_STICKERS.find(s => s.id === stickerId);
  if (!preset) return;
  const sk = sbSpreadKey(spread);
  if (!sbState.stickersBySpread[sk]) sbState.stickersBySpread[sk] = [];
  const count = sbState.stickersBySpread[sk].length;
  sbState.stickersBySpread[sk].push({
    uid: "p_" + Date.now().toString(36) + Math.random().toString(36).slice(2, 5),
    kind: "preset",
    label: preset.label,
    icon: preset.icon,
    bg: preset.bg,
    x: 18 + ((count * 17) % 64),
    y: 22 + ((count * 19) % 54),
    rot: ((count % 2 === 0 ? -1 : 1) * (4 + (count % 5) * 3))
  });
  sbSaveStickers();
  sbRenderPastedStickers(spread);
  if (typeof showToast === "function") showToast(`Pasted "${preset.label}" sticker — drag it anywhere!`);
}

function sbHandleStickerUpload(inputEl) {
  const file = inputEl && inputEl.files ? inputEl.files[0] : null;
  if (!file) return;
  const spreads = sbGetSpreads();
  const spread = spreads[sbState.pageIdx];
  if (!spread) return;
  const reader = new FileReader();
  reader.onload = () => {
    const img = new Image();
    img.onload = () => {
      const size = 148;
      const cv = document.createElement("canvas");
      cv.width = size;
      cv.height = size;
      const ctx2 = cv.getContext("2d");
      const m = Math.min(img.width, img.height);
      ctx2.drawImage(img, (img.width - m) / 2, (img.height - m) / 2, m, m, 0, 0, size, size);
      const dataUrl = cv.toDataURL("image/jpeg", 0.78);
      const sk = sbSpreadKey(spread);
      if (!sbState.stickersBySpread[sk]) sbState.stickersBySpread[sk] = [];
      const count = sbState.stickersBySpread[sk].length;
      sbState.stickersBySpread[sk].push({
        uid: "u_" + Date.now().toString(36),
        kind: "photo",
        dataUrl,
        x: 24 + ((count * 15) % 52),
        y: 26 + ((count * 17) % 48),
        rot: count % 2 === 0 ? -5 : 6
      });
      sbSaveStickers();
      sbRenderPastedStickers(spread);
      if (typeof showToast === "function") showToast("Custom photo sticker pasted on this page!");
    };
    img.src = String(reader.result || "");
  };
  reader.readAsDataURL(file);
  inputEl.value = "";
}

function sbRemoveSticker(uid) {
  const spreads = sbGetSpreads();
  const spread = spreads[sbState.pageIdx];
  if (!spread) return;
  const sk = sbSpreadKey(spread);
  if (!sbState.stickersBySpread[sk]) return;
  sbState.stickersBySpread[sk] = sbState.stickersBySpread[sk].filter(s => s.uid !== uid);
  sbSaveStickers();
  sbRenderPastedStickers(spread);
}

function sbClearPageStickers() {
  const spreads = sbGetSpreads();
  const spread = spreads[sbState.pageIdx];
  if (!spread) return;
  delete sbState.stickersBySpread[sbSpreadKey(spread)];
  sbSaveStickers();
  sbRenderPastedStickers(spread);
  if (typeof showToast === "function") showToast("Cleared stickers from this dish page.");
}

function sbRenderPastedStickers(spread) {
  const layer = document.getElementById("sbStickersLayer");
  if (!layer || !spread) return;
  const list = sbState.stickersBySpread[sbSpreadKey(spread)] || [];
  layer.innerHTML = list
    .map(st => {
      if (st.kind === "photo") {
        return `<div class="sb-pasted-sticker is-photo" data-uid="${escapeHtml(st.uid)}" style="left:${st.x}%; top:${st.y}%; --st-rot:${st.rot}deg;">
          <img src="${escapeHtml(st.dataUrl)}" alt="Custom pasted sticker" />
          <button type="button" class="sb-sticker-del" data-del-sticker="${escapeHtml(st.uid)}" aria-label="Remove sticker">×</button>
        </div>`;
      }
      return `<div class="sb-pasted-sticker" data-uid="${escapeHtml(st.uid)}" style="left:${st.x}%; top:${st.y}%; --st-rot:${st.rot}deg; background:${escapeHtml(st.bg || "#fffdf8")};">
        <span aria-hidden="true">${escapeHtml(st.icon || "⭐")}</span>
        <span>${escapeHtml(st.label || "Sticker")}</span>
        <button type="button" class="sb-sticker-del" data-del-sticker="${escapeHtml(st.uid)}" aria-label="Remove sticker">×</button>
      </div>`;
    })
    .join("");
}

function sbBuildCheeseSvgStrands(dx, dy) {
  const ax = 135;
  const ay = 138;
  const tx = ax + dx;
  const ty = ay + dy - 18;
  const dist = Math.hypot(dx, dy - 18);
  const sag = Math.min(28, dist * 0.25);
  const widths = [7, 4.5, 9, 3.8, 6];
  const offsets = [-18, -8, 0, 10, 19];
  return offsets
    .map((ox, i) => {
      const mx = (ax + ox + tx + ox * 0.65) / 2;
      const my = (ay + ty) / 2 + sag + (i % 2 === 0 ? 5 : -4);
      return `<path d="M ${ax + ox} ${ay} Q ${mx} ${my} ${tx + ox * 0.65} ${ty}" fill="none" stroke="url(#sbCheeseGrad)" stroke-width="${widths[i]}" stroke-linecap="round" opacity="${dist > 14 ? 0.94 : 0.72}" />`;
    })
    .join("");
}

function sbBuildPropMarkup(effectiveProp) {
  if (effectiveProp === "cheese") {
    return `
      <svg class="sb-play-svg" id="sbCheeseSvg" viewBox="0 0 270 270" aria-hidden="true">
        <defs>
          <linearGradient id="sbCheeseGrad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#fff09d"/>
            <stop offset="50%" stop-color="#f7c844"/>
            <stop offset="100%" stop-color="#e39d1b"/>
          </linearGradient>
        </defs>
        <g id="sbCheeseStrands">${sbBuildCheeseSvgStrands(0, -10)}</g>
      </svg>
      <button type="button" id="sbCheeseSlice" class="sb-cheese-slice" aria-label="Drag or tap to pull cheesy slice" title="Pull cheesy slice">
        <svg viewBox="0 0 80 80" aria-hidden="true">
          <path d="M40 8 L72 64 Q40 74 8 64 Z" fill="#f7c43e" stroke="#fff4b8" stroke-width="2.5" stroke-linejoin="round"/>
          <path d="M8 62 Q40 72 72 62 L72 68 Q40 78 8 68 Z" fill="#c97d2c"/>
          <circle cx="34" cy="40" r="5" fill="#e59724" opacity="0.72"/>
          <circle cx="48" cy="50" r="4" fill="#d8861e" opacity="0.68"/>
          <circle cx="42" cy="27" r="3" fill="#ffe794" opacity="0.85"/>
        </svg>
      </button>
    `;
  }
  if (effectiveProp === "yolk") {
    if (sbState.yolkBroken) {
      return `
        <button type="button" id="sbYolkBtn" class="sb-yolk-btn" aria-label="Reset golden egg yolk" title="Tap to reset yolk">
          <svg viewBox="0 0 90 90" aria-hidden="true">
            <ellipse cx="45" cy="47" rx="36" ry="30" fill="#fffdf4" stroke="#e9dbc2" stroke-width="2"/>
            <path d="M24 50 C20 34, 46 28, 56 38 C68 42, 74 58, 58 66 C48 72, 34 78, 28 66 C22 60, 26 56, 24 50 Z" fill="#f5a514" opacity="0.95"/>
            <path d="M35 43 C42 38, 54 42, 56 50 C52 58, 38 60, 34 52 Z" fill="#ffbe26"/>
            <ellipse cx="42" cy="45" rx="6" ry="3" fill="#fff5b8" opacity="0.82"/>
            <path d="M36 68 Q40 82 48 80 Q53 78 52 67" fill="#f29a0f"/>
          </svg>
        </button>
      `;
    }
    return `
      <button type="button" id="sbYolkBtn" class="sb-yolk-btn" aria-label="Tap to break the golden yolk" title="Tap to break the yolk">
        <svg viewBox="0 0 90 90" aria-hidden="true">
          <ellipse cx="45" cy="47" rx="35" ry="29" fill="#fffdf4" stroke="#e9dbc2" stroke-width="2"/>
          <circle cx="45" cy="46" r="19" fill="#f6a716"/>
          <circle cx="45" cy="44" r="15" fill="#ffc229"/>
          <ellipse cx="39" cy="39" rx="6" ry="3.6" transform="rotate(-22 39 39)" fill="#fff7c4" opacity="0.88"/>
        </svg>
      </button>
    `;
  }
  return "";
}

function sbTriggerBurst() {
  const layer = document.getElementById("sbBurstLayer");
  if (!layer) return;
  const colors = ["#ffe184", "#f5a623", "#7df09e", "#ffffff", "#e2b25c"];
  let html = "";
  for (let i = 0; i < 12; i++) {
    const angle = (Math.PI * 2 * i) / 12;
    const dist = 54 + (i % 3) * 26;
    const bx = Math.round(Math.cos(angle) * dist);
    const by = Math.round(Math.sin(angle) * dist);
    html += `<span class="sb-burst-dot" style="--bx:${bx}px; --by:${by}px; background:${colors[i % colors.length]};"></span>`;
  }
  layer.innerHTML = html;
  setTimeout(() => {
    if (layer) layer.innerHTML = "";
  }, 800);
}

function sbBuildShellHtml() {
  const trayChips = SB_PRESET_STICKERS.map(
    s => `<button type="button" class="sb-tray-chip" style="background:${s.bg};" data-add-sticker="${s.id}">${s.icon} ${escapeHtml(s.label)}</button>`
  ).join("");

  return `
    <div class="sb-table-wrap">
      <!-- Subtle brass/botanical corner accents on cream linen table -->
      <svg class="sb-table-prop tl" viewBox="0 0 120 120" fill="none" aria-hidden="true">
        <path d="M18 96 C26 52, 60 28, 102 18" stroke="#6b8048" stroke-width="2.5" stroke-linecap="round"/>
        <ellipse cx="42" cy="58" rx="14" ry="6" transform="rotate(-35 42 58)" fill="#6b8048"/>
        <ellipse cx="64" cy="40" rx="13" ry="5.5" transform="rotate(-18 64 40)" fill="#7d9458"/>
        <ellipse cx="32" cy="76" rx="12" ry="5" transform="rotate(-55 32 76)" fill="#586d39"/>
      </svg>
      <svg class="sb-table-prop br" viewBox="0 0 130 130" fill="none" aria-hidden="true">
        <circle cx="88" cy="88" r="28" stroke="#b5893a" stroke-width="1.8" stroke-dasharray="4 4"/>
        <circle cx="88" cy="88" r="14" stroke="#b5893a" stroke-width="1.5"/>
        <circle cx="42" cy="100" r="6" fill="#a4742d" opacity="0.7"/>
      </svg>

      <!-- Scrapbook Toolbar -->
      <div class="sb-toolbar">
        <div class="sb-toolbar-left">
          <button type="button" class="sb-btn" id="sbBtnPrev" aria-label="Previous dish spread">← Prev</button>
          <select id="sbPageSelect" class="sb-page-select" aria-label="Jump to dish spread"></select>
          <button type="button" class="sb-btn" id="sbBtnNext" aria-label="Next dish spread">Next →</button>
        </div>
        <div class="sb-toolbar-right">
          <button type="button" class="sb-btn" id="sbBtnStickers" aria-expanded="false" onclick="sbToggleStickerTray()">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M12 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h9l7-7V5a2 2 0 0 0-2-2h-7z"/><path d="M14 21v-7h7"/></svg>
            Stickers
          </button>
          <button type="button" class="sb-btn sb-btn-gold" id="sbBtnCarousel" onclick="sbToggleCarousel()">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a15 15 0 0 1 0 18M12 3a15 15 0 0 0 0 18"/></svg>
            <span id="sbCarouselLabel">Stand Up: 5-Room Carousel</span>
          </button>
        </div>
      </div>

      <!-- 3D Stage: Flat Book OR Standing 5-Room Carousel -->
      <div class="sb-stage" id="sbStage">
        <div id="sbBookShell" class="sb-book-shell">
          <div id="sbFlipSheet" class="sb-flip-sheet" aria-hidden="true">
            <div class="sb-flip-sheet-inner"></div>
          </div>
          <div class="sb-book-cover" id="sbBookCover">
            <div class="sb-page sb-page-left" id="sbLeftPage">
              <div class="sb-tape tl" aria-hidden="true"></div>
              <div id="sbLeftContent" style="display:flex;flex-direction:column;flex:1;"></div>
            </div>
            <div class="sb-spine" aria-hidden="true">
              <span class="sb-ring"></span>
              <span class="sb-ring"></span>
              <span class="sb-ring"></span>
              <span class="sb-ring"></span>
              <span class="sb-ring"></span>
            </div>
            <div class="sb-page sb-page-right" id="sbRightPage">
              <div class="sb-tape tr" aria-hidden="true"></div>
              <div id="sbRightContent" style="display:flex;flex-direction:column;flex:1;position:relative;"></div>
              <div id="sbStickersLayer" class="sb-stickers-layer"></div>
            </div>
          </div>
        </div>

        <div id="sbCarouselShell" class="sb-carousel-shell is-hidden">
          <div id="sbCarouselViewport" class="sb-carousel-viewport">
            <div id="sbCarouselRing" class="sb-carousel-ring"></div>
          </div>
          <div id="sbCarouselNav" class="sb-carousel-nav"></div>
        </div>
      </div>

      <!-- Custom Sticker Studio Tray -->
      <div id="sbStickerTray" class="sb-sticker-tray hidden" role="region" aria-label="Sticker tray">
        <div class="sb-tray-head">
          <div><strong>Paste Your Own Stickers</strong> <span>· Tap to place on this page, drag to move, × to remove (auto-saved)</span></div>
          <button type="button" class="sb-btn" onclick="sbClearPageStickers()">Clear Page</button>
        </div>
        <div class="sb-tray-strip">
          <label class="sb-upload-lbl">
            <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>
            Upload Photo Sticker
            <input type="file" accept="image/*" id="sbStickerFile" />
          </label>
          ${trayChips}
        </div>
      </div>
    </div>
  `;
}

function sbRender() {
  const host = document.getElementById("scrapbookSection");
  if (!host) return;
  if (!document.getElementById("sbBookShell")) {
    host.innerHTML = sbBuildShellHtml();
    sbBindStaticEvents();
  }

  const spreads = sbGetSpreads();
  if (!spreads.length) return;
  if (sbState.pageIdx >= spreads.length) sbState.pageIdx = 0;
  const spread = spreads[sbState.pageIdx];
  const outletKey = spread.outletKey;
  const item = spread.item;
  const contact = typeof getOutletContact === "function" ? getOutletContact(outletKey) : { name: outletKey };
  const sel = typeof getSelectedVariant === "function" ? getSelectedVariant(outletKey, item) : null;
  const dispPrice = sel ? sel.variant.price : item.price;
  const dispDiet = sel ? sel.variant.diet : item.diet;
  const variantLabel = sel ? sel.variant.label : "";
  const lineKey = typeof buildCartLineKey === "function" ? buildCartLineKey(item.id, variantLabel) : item.id;
  const cartEntry = typeof deliveryState !== "undefined" ? deliveryState.carts[outletKey][lineKey] : null;
  const qty = cartEntry ? cartEntry.qty : 0;
  const mode = typeof deliveryState !== "undefined" ? deliveryState.mode : "delivery";
  const barBlocked = item.barOnly && mode !== "prebook";
  const dishImg = typeof getDishImage === "function" ? getDishImage(outletKey, item, spread.catId) : "";

  // Toggle Book vs Five-Room Carousel
  const bookShell = document.getElementById("sbBookShell");
  const carShell = document.getElementById("sbCarouselShell");
  const carLabel = document.getElementById("sbCarouselLabel");
  if (bookShell) bookShell.classList.toggle("is-hidden", sbState.bookMode !== "book");
  if (carShell) carShell.classList.toggle("is-hidden", sbState.bookMode !== "carousel");
  if (carLabel) carLabel.textContent = sbState.bookMode === "carousel" ? "Lay Book Flat" : "Stand Up: 5-Room Carousel";

  // Page jump dropdown
  const select = document.getElementById("sbPageSelect");
  if (select) {
    select.innerHTML = spreads
      .map((s, i) => `<option value="${i}" ${i === sbState.pageIdx ? "selected" : ""}>${i + 1}. ${escapeHtml(s.item.name)}</option>`)
      .join("");
  }

  // Left Page content
  const leftEl = document.getElementById("sbLeftContent");
  if (leftEl) {
    const variantsHtml = item.variants
      ? `<div class="sb-variants">${item.variants
          .map((v, idx) => {
            if (typeof deliveryState !== "undefined" && deliveryState.vegOnly && v.diet !== "veg") return "";
            const act = sel && sel.idx === idx;
            return `<button type="button" class="var-chip ${act ? "active" : ""}" data-sb-variant="${idx}">${escapeHtml(v.label)} ${fmtPrice(v.price)}</button>`;
          })
          .join("")}</div>`
      : "";

    const actionHtml = barBlocked
      ? `<button type="button" class="sb-btn" data-sb-prebook="1">Dine-In Only · Switch</button>`
      : qty > 0
      ? `<div class="qty-stepper" aria-label="Quantity selector">
           <button type="button" data-sb-dec="1" data-outlet="${escapeHtml(outletKey)}" data-line="${escapeHtml(lineKey)}" aria-label="Decrease quantity">−</button>
           <span>${qty}</span>
           <button type="button" data-sb-inc="1" data-outlet="${escapeHtml(outletKey)}" data-line="${escapeHtml(lineKey)}" aria-label="Increase quantity">+</button>
         </div>`
      : `<button type="button" class="sb-btn sb-btn-emerald" data-sb-add="1">+ Add to Basket</button>`;

    const packRate = typeof PACKAGING_RATE_BY_OUTLET !== "undefined" ? PACKAGING_RATE_BY_OUTLET[outletKey] || 0 : 0;
    const packChip = spread.noPacking
      ? `<span class="nopack-tag">No extra packing charge</span>`
      : !item.barOnly && mode !== "prebook"
      ? `<span class="pack-fee-txt">₹${packRate} pack (waived w/ ₹50 delivery)</span>`
      : "";

    leftEl.innerHTML = `
      <div class="sb-stamp-row">
        <span class="sb-outlet-seal">${escapeHtml(contact.name)} Scrapbook</span>
        <span class="sb-page-num">Spread ${String(sbState.pageIdx + 1).padStart(2, "0")} / ${String(spreads.length).padStart(2, "0")}</span>
      </div>
      <div class="sb-cat-ribbon">${escapeHtml(spread.catName)}</div>
      <div class="sb-dish-head">
        ${typeof renderDietBadge === "function" ? renderDietBadge(dispDiet) : ""}
        <h3 class="sb-dish-title">${escapeHtml(item.name)}</h3>
      </div>
      <div class="sb-badges">
        ${outletKey === "cloud9" && typeof isCloud9ClosedToday === "function" && isCloud9ClosedToday() ? `<span class="bar-tag">Closed Today (Mon)</span>` : ""}
        ${item.tag ? `<span class="chef-tag">${escapeHtml(item.tag)}</span>` : ""}
        ${item.barOnly ? `<span class="bar-tag">Silver Lining Bar</span>` : ""}
        ${packChip}
      </div>
      <p class="sb-story-note">${escapeHtml(sbGetTastingNote(spread))}</p>
      ${variantsHtml}
      <div class="sb-order-bar">
        <div class="sb-price-stamp">
          <strong>${fmtPrice(dispPrice)}</strong>
          <span>+5% GST · QR / UPI Only</span>
        </div>
        ${actionHtml}
      </div>
      <div class="sb-turn-hint">
        <span>Swipe page edge or use ← / → keys</span>
        <span>${spreads.length} spreads</span>
      </div>
    `;
  }

  // Right Page content: Die-Cut Sticker -> 3D Dishes Board + Interactive Props
  const rightEl = document.getElementById("sbRightContent");
  if (rightEl) {
    const effProp = sbGetEffectiveProp(spread);
    const caption =
      effProp === "cheese"
        ? "Drag or tap the slice to stretch golden melted cheese!"
        : effProp === "yolk"
        ? sbState.yolkBroken
          ? "Yolk cracked! Tap to reset golden yolk."
          : "Tap the golden yolk right on the board to break it!"
        : "Move over the board to tilt in 3D · Tap for steam burst!";

    rightEl.innerHTML = `
      <div class="sb-right-top">
        <div class="sb-play-pills" role="group" aria-label="Interactive board prop">
          <button type="button" class="sb-mini-pill ${sbState.propMode === "auto" ? "active" : ""}" data-sb-prop="auto">Auto</button>
          <button type="button" class="sb-mini-pill ${sbState.propMode === "cheese" ? "active" : ""}" data-sb-prop="cheese">Cheese Pull</button>
          <button type="button" class="sb-mini-pill ${sbState.propMode === "yolk" ? "active" : ""}" data-sb-prop="yolk">Break Yolk</button>
        </div>
        <button type="button" class="sb-mini-pill" id="sbBtnPeelToggle" onclick="sbTogglePeel()">${sbState.liftState === "board" ? "Flatten Sticker" : "Peel to 3D Board"}</button>
      </div>

      <div class="sb-board-zone" id="sbBoardZone" data-lift="${sbState.liftState}">
        <div class="sb-peel-outline" aria-hidden="true"></div>
        <div class="sb-dish-board" id="sbDishBoard" tabindex="0" role="button" aria-label="${escapeHtml(item.name)} interactive 3D dishes board">
          <div class="sb-steam ${sbIsHotDish(spread) ? "is-hot" : ""}" aria-hidden="true"><span></span><span></span><span></span></div>
          <div class="sb-board-face">
            <img class="sb-board-img" src="${escapeHtml(dishImg)}" alt="${escapeHtml(item.name)}" width="420" height="420" decoding="async" />
            <span class="sb-stud tl" aria-hidden="true"></span>
            <span class="sb-stud tr" aria-hidden="true"></span>
            <span class="sb-stud bl" aria-hidden="true"></span>
            <span class="sb-stud br" aria-hidden="true"></span>
            <div class="sb-peel-corner" aria-hidden="true"></div>
            <div class="sb-board-sheen" aria-hidden="true"></div>
          </div>
          ${sbBuildPropMarkup(effProp)}
          <div class="sb-burst-layer" id="sbBurstLayer" aria-hidden="true"></div>
        </div>
      </div>

      <div class="sb-right-foot">
        <span class="sb-play-caption">${escapeHtml(caption)}</span>
        <button type="button" class="sb-mini-pill" onclick="if(typeof openPosterLightbox==='function') openPosterLightbox('${escapeHtml(dishImg)}', '${escapeHtml(item.name)} — ${escapeHtml(fmtPrice(dispPrice))}', true)">Zoom Photo</button>
      </div>
    `;
    sbBindBoardInteractions(effProp);
  }

  sbRenderPastedStickers(spread);
  sbRenderCarouselRooms(spreads);
}

function sbRenderCarouselRooms(spreads) {
  const ring = document.getElementById("sbCarouselRing");
  const nav = document.getElementById("sbCarouselNav");
  if (!ring || !nav) return;

  const rooms = SB_ROOM_DEFS.map(def => {
    const items = spreads.filter(s => def.matchCats.includes(s.catId));
    const coverSpread = items[0] || spreads[0];
    const coverImg = coverSpread && typeof getDishImage === "function" ? getDishImage(coverSpread.outletKey, coverSpread.item, coverSpread.catId) : "";
    return { ...def, items, coverImg };
  });

  ring.innerHTML = rooms
    .map((rm, idx) => {
      const chips = rm.items
        .slice(0, 6)
        .map(s => `<button type="button" class="sb-room-dish-btn" data-open-dish="${escapeHtml(s.item.id)}">${escapeHtml(s.item.name)}</button>`)
        .join("");
      return `
        <article class="sb-room-card ${idx === sbState.carouselIdx ? "is-front" : ""}" style="transform: rotateY(${idx * 72}deg) translateZ(var(--room-z, 210px));">
          <div class="sb-room-media">
            <img src="${escapeHtml(rm.coverImg)}" alt="${escapeHtml(rm.title)}" loading="lazy" />
            <span class="sb-room-badge">${escapeHtml(rm.badge)} · ${rm.items.length}</span>
          </div>
          <div class="sb-room-body">
            <h3>${escapeHtml(rm.title)}</h3>
            <p>${escapeHtml(rm.desc)}</p>
            <div class="sb-room-dishes">
              ${chips || `<span style="font-size:11px;color:#7a6547;">Switch outlet or Veg filter for dishes</span>`}
            </div>
          </div>
        </article>
      `;
    })
    .join("");

  nav.innerHTML = [
    `<button type="button" class="sb-btn" onclick="sbStepCarousel(-1)" aria-label="Previous room">← Prev Room</button>`,
    ...rooms.map(
      (rm, idx) =>
        `<button type="button" class="sb-room-dot ${idx === sbState.carouselIdx ? "active" : ""}" aria-pressed="${idx === sbState.carouselIdx}" onclick="sbGoToCarouselRoom(${idx})">${escapeHtml(rm.title)}</button>`
    ),
    `<button type="button" class="sb-btn" onclick="sbStepCarousel(1)" aria-label="Next room">Next Room →</button>`
  ].join("");

  sbUpdateCarouselGeometry();
  sbApplyCarouselTransform();
}

function sbBindBoardInteractions(effProp) {
  const board = document.getElementById("sbDishBoard");
  if (!board) return;

  // 3D pointer parallax tilt + specular sheen
  board.addEventListener("pointermove", e => {
    if (sbState.liftState !== "board") return;
    const rect = board.getBoundingClientRect();
    const px = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    const py = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
    board.style.setProperty("--tilt-y", `${((px - 0.5) * 20).toFixed(1)}deg`);
    board.style.setProperty("--tilt-x", `${((0.5 - py) * 16).toFixed(1)}deg`);
    board.style.setProperty("--glare-x", `${Math.round(px * 100)}%`);
    board.style.setProperty("--glare-y", `${Math.round(py * 100)}%`);
  });
  board.addEventListener("pointerleave", () => {
    board.style.setProperty("--tilt-x", "0deg");
    board.style.setProperty("--tilt-y", "0deg");
  });

  // Tap board in auto mode triggers burst + lifts if flat
  board.addEventListener("click", e => {
    if (e.target.closest("#sbCheeseSlice") || e.target.closest("#sbYolkBtn")) return;
    if (sbState.liftState !== "board") {
      sbTogglePeel();
      return;
    }
    sbTriggerBurst();
  });

  // Interactive Cheese Slice pull & stretch strands
  const slice = document.getElementById("sbCheeseSlice");
  const strands = document.getElementById("sbCheeseStrands");
  if (slice && strands) {
    let dragging = false;
    let sx = 0;
    let sy = 0;
    const updatePull = (dx, dy) => {
      const cx = Math.max(-72, Math.min(72, dx));
      const cy = Math.max(-88, Math.min(34, dy));
      slice.style.setProperty("--pull-x", `${cx}px`);
      slice.style.setProperty("--pull-y", `${cy - 10}px`);
      slice.style.setProperty("--pull-rot", `${(cx * 0.28).toFixed(1)}deg`);
      strands.innerHTML = sbBuildCheeseSvgStrands(cx, cy);
    };
    slice.addEventListener("pointerdown", e => {
      e.stopPropagation();
      dragging = true;
      sx = e.clientX;
      sy = e.clientY;
      slice.classList.add("dragging");
      try { slice.setPointerCapture(e.pointerId); } catch (_) {}
    });
    slice.addEventListener("pointermove", e => {
      if (!dragging) return;
      updatePull(e.clientX - sx, e.clientY - sy);
    });
    const endPull = () => {
      if (!dragging) return;
      dragging = false;
      slice.classList.remove("dragging");
      // Quick celebratory pull snap-back
      updatePull(0, -10);
      sbTriggerBurst();
    };
    slice.addEventListener("pointerup", endPull);
    slice.addEventListener("pointercancel", endPull);
    slice.addEventListener("click", e => {
      e.stopPropagation();
      updatePull(22, -64);
      sbTriggerBurst();
      if (typeof showToast === "function") showToast("Cheesy pull!");
      setTimeout(() => updatePull(0, -10), 680);
    });
  }

  // Interactive Egg Yolk break / reset
  const yolkBtn = document.getElementById("sbYolkBtn");
  if (yolkBtn) {
    yolkBtn.addEventListener("click", e => {
      e.stopPropagation();
      sbState.yolkBroken = !sbState.yolkBroken;
      sbRender();
      if (sbState.yolkBroken) {
        sbTriggerBurst();
        if (typeof showToast === "function") showToast("Yolk broken! Golden drip!");
      }
    });
  }
}

function sbBindStaticEvents() {
  const prevBtn = document.getElementById("sbBtnPrev");
  const nextBtn = document.getElementById("sbBtnNext");
  const select = document.getElementById("sbPageSelect");
  const host = document.getElementById("scrapbookSection");
  const bookCover = document.getElementById("sbBookCover");
  const carVp = document.getElementById("sbCarouselViewport");
  const fileIn = document.getElementById("sbStickerFile");

  if (prevBtn) prevBtn.addEventListener("click", () => sbTurnPage(-1));
  if (nextBtn) nextBtn.addEventListener("click", () => sbTurnPage(1));
  if (select) {
    select.addEventListener("change", () => {
      const idx = Number(select.value);
      sbTurnPage(idx >= sbState.pageIdx ? 1 : -1, idx);
    });
  }
  if (fileIn) {
    fileIn.addEventListener("change", () => sbHandleStickerUpload(fileIn));
  }

  if (host) {
    host.addEventListener("click", e => {
      const spread = sbGetSpreads()[sbState.pageIdx];
      const vBtn = e.target.closest("[data-sb-variant]");
      if (vBtn && spread && typeof selectMenuVariant === "function") {
        selectMenuVariant(spread.outletKey, spread.item.id, Number(vBtn.dataset.sbVariant));
        sbRender();
        return;
      }
      if (e.target.closest("[data-sb-add]") && spread && typeof addItemToCart === "function") {
        addItemToCart(spread.outletKey, spread.item.id);
        sbRender();
        return;
      }
      const incBtn = e.target.closest("[data-sb-inc]");
      if (incBtn && typeof adjustCartItemQty === "function") {
        adjustCartItemQty(incBtn.dataset.outlet, incBtn.dataset.line, 1);
        sbRender();
        return;
      }
      const decBtn = e.target.closest("[data-sb-dec]");
      if (decBtn && typeof adjustCartItemQty === "function") {
        adjustCartItemQty(decBtn.dataset.outlet, decBtn.dataset.line, -1);
        sbRender();
        return;
      }
      if (e.target.closest("[data-sb-prebook]") && typeof setOrderMode === "function") {
        setOrderMode("prebook");
        if (typeof showToast === "function") showToast("Switched to Dine-In Prebook — cocktails unlocked!");
        return;
      }
      const propBtn = e.target.closest("[data-sb-prop]");
      if (propBtn) {
        sbSetPropMode(propBtn.dataset.sbProp);
        return;
      }
      const addStk = e.target.closest("[data-add-sticker]");
      if (addStk) {
        sbAddPresetSticker(addStk.dataset.addSticker);
        return;
      }
      const delStk = e.target.closest("[data-del-sticker]");
      if (delStk) {
        e.stopPropagation();
        sbRemoveSticker(delStk.dataset.delSticker);
        return;
      }
      const openDish = e.target.closest("[data-open-dish]");
      if (openDish) {
        sbOpenDishFromCarousel(openDish.dataset.openDish);
      }
    });
  }

  // Hand swipe on book to turn spreads
  if (bookCover) {
    let bx0 = 0;
    let tracking = false;
    bookCover.addEventListener("pointerdown", e => {
      if (e.target.closest("button, select, input, .sb-dish-board, .sb-pasted-sticker")) return;
      bx0 = e.clientX;
      tracking = true;
    });
    bookCover.addEventListener("pointerup", e => {
      if (!tracking) return;
      tracking = false;
      const dx = e.clientX - bx0;
      if (Math.abs(dx) > 52) {
        sbTurnPage(dx < 0 ? 1 : -1);
      }
    });
  }

  // Drag stickers anywhere on the right scrapbook page
  const stLayer = document.getElementById("sbStickersLayer");
  if (stLayer) {
    let activeEl = null;
    let uid = "";
    stLayer.addEventListener("pointerdown", e => {
      if (e.target.closest("[data-del-sticker]")) return;
      const card = e.target.closest(".sb-pasted-sticker");
      if (!card) return;
      e.stopPropagation();
      activeEl = card;
      uid = card.dataset.uid;
      try { card.setPointerCapture(e.pointerId); } catch (_) {}
    });
    stLayer.addEventListener("pointermove", e => {
      if (!activeEl) return;
      const rect = stLayer.getBoundingClientRect();
      const x = Math.max(8, Math.min(92, ((e.clientX - rect.left) / rect.width) * 100));
      const y = Math.max(10, Math.min(90, ((e.clientY - rect.top) / rect.height) * 100));
      activeEl.style.left = `${x.toFixed(1)}%`;
      activeEl.style.top = `${y.toFixed(1)}%`;
    });
    const endDrag = () => {
      if (!activeEl) return;
      const spread = sbGetSpreads()[sbState.pageIdx];
      if (spread) {
        const list = sbState.stickersBySpread[sbSpreadKey(spread)] || [];
        const target = list.find(s => s.uid === uid);
        if (target) {
          target.x = parseFloat(activeEl.style.left) || target.x;
          target.y = parseFloat(activeEl.style.top) || target.y;
          sbSaveStickers();
        }
      }
      activeEl = null;
      uid = "";
    };
    stLayer.addEventListener("pointerup", endDrag);
    stLayer.addEventListener("pointercancel", endDrag);
  }

  // Hand-spin the standing 5-Room 3D Carousel
  if (carVp) {
    let spinning = false;
    let cx0 = 0;
    let startDeg = 0;
    carVp.addEventListener("pointerdown", e => {
      if (e.target.closest("button")) return;
      spinning = true;
      cx0 = e.clientX;
      startDeg = sbState.carouselDeg;
      const ring = document.getElementById("sbCarouselRing");
      if (ring) ring.classList.add("dragging");
      try { carVp.setPointerCapture(e.pointerId); } catch (_) {}
    });
    carVp.addEventListener("pointermove", e => {
      if (!spinning) return;
      const dx = e.clientX - cx0;
      sbState.carouselDeg = startDeg + dx * 0.42;
      const ring = document.getElementById("sbCarouselRing");
      if (ring) ring.style.setProperty("--carousel-deg", `${sbState.carouselDeg}deg`);
    });
    const endSpin = () => {
      if (!spinning) return;
      spinning = false;
      const ring = document.getElementById("sbCarouselRing");
      if (ring) ring.classList.remove("dragging");
      const snappedSteps = Math.round(sbState.carouselDeg / 72);
      sbState.carouselDeg = snappedSteps * 72;
      sbState.carouselIdx = ((-snappedSteps % 5) + 5) % 5;
      sbApplyCarouselTransform();
    };
    carVp.addEventListener("pointerup", endSpin);
    carVp.addEventListener("pointercancel", endSpin);
  }

  // Keyboard navigation when scrapbook is visible
  if (typeof document !== "undefined") {
    document.addEventListener("keydown", e => {
      if (sbState.viewMode !== "scrapbook") return;
      const tag = (e.target && e.target.tagName) || "";
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      const rect = host ? host.getBoundingClientRect() : null;
      if (!rect || rect.bottom < 0 || rect.top > window.innerHeight) return;
      if (e.key === "ArrowRight") {
        if (sbState.bookMode === "carousel") sbStepCarousel(1);
        else sbTurnPage(1);
      } else if (e.key === "ArrowLeft") {
        if (sbState.bookMode === "carousel") sbStepCarousel(-1);
        else sbTurnPage(-1);
      }
    });
  }

  if (typeof window !== "undefined") {
    window.addEventListener("resize", () => {
      if (sbState.bookMode === "carousel") sbUpdateCarouselGeometry();
    });
  }
}

function syncScrapbookFromDelivery() {
  if (sbState.viewMode === "scrapbook" && document.getElementById("scrapbookSection")) {
    sbRender();
  }
}

function initScrapbookMenu() {
  sbLoadStickers();
  const host = document.getElementById("scrapbookSection");
  if (!host) return;
  sbRender();
  sbTriggerPeelSequence();
}

if (typeof document !== "undefined" && document.addEventListener) {
  document.addEventListener("DOMContentLoaded", initScrapbookMenu);
}
