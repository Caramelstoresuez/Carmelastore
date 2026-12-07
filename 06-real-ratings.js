(function () {
  "use strict";

  const DEFAULT_RATINGS_API_URL =
    "https://script.google.com/macros/s/AKfycbwpO6wEM6ZKCofWS-jOiGQl3KMeyCLVF3U3JxP6jMY_n_-P6-wnNBmQ7j9-ogK3_LoN/exec";
  const LOCAL_CACHE_KEY = "caramel_real_ratings_summary_v1";
  const LOCAL_SUBMITTED_KEY = "caramel_submitted_order_ratings_v1";
  const LOCAL_REVIEWS_KEY = "caramel_real_reviews_log_v1";
  const LOCAL_TARGET_LOCKS_KEY = "caramel_rated_targets_v1";
  const RATING_COOLDOWN_MS = 7 * 24 * 60 * 60 * 1000;

  let ratingsState = {
    merchants: {},
    products: {},
    reviews: [],
    loaded: false
  };

  let __pausedPreviewModal = false;
  let __isRenderingRatings = false;
  let __activeRatingModalContext = null;
  let __selectedQuickFitMap = {};
  let __badgeRenderTimer = null;

  const CATEGORY_LABELS = {
    women: "نسائي",
    men: "رجالي",
    kids: "الأطفال",
    home: "المنزل",
    perfume: "عطور وعناية",
    tafse: "مكرمية ومفروشات",
    trends: "ترندات",
    gifts: "هدايا"
  };

  function scheduleRenderAllRatingsBadges(delayMs = 80) {
    if (__badgeRenderTimer) clearTimeout(__badgeRenderTimer);
    __badgeRenderTimer = setTimeout(() => {
      __badgeRenderTimer = null;
      renderAllRatingsBadges();
    }, delayMs);
  }

  function getApiUrl() {
    const fromCfg =
      window.STORE_CONFIG &&
      (window.STORE_CONFIG.ratingsApiUrl || window.STORE_CONFIG.RATINGS_API_URL);
    const url = String(window.RATINGS_API_URL || fromCfg || DEFAULT_RATINGS_API_URL || "").trim();
    return url.startsWith("http") ? url : "";
  }

  function normalizeKey(str) {
    return String(str || "")
      .replace(/[أإآا]/g, "ا")
      .replace(/ى/g, "ي")
      .replace(/ة/g, "ه")
      .replace(/\s+/g, " ")
      .trim()
      .toLowerCase();
  }

  function getTargetLockMap() {
    try {
      const raw = JSON.parse(localStorage.getItem(LOCAL_TARGET_LOCKS_KEY) || "{}") || {};
      const now = Date.now();
      const cleaned = {};
      let changed = false;
      Object.keys(raw).forEach((k) => {
        const ts = Number(raw[k] || 0);
        if (ts > 0 && now - ts < RATING_COOLDOWN_MS) {
          cleaned[k] = ts;
        } else {
          changed = true;
        }
      });
      if (changed) {
        localStorage.setItem(LOCAL_TARGET_LOCKS_KEY, JSON.stringify(cleaned));
      }
      return cleaned;
    } catch (e) {
      return {};
    }
  }

  function buildTargetLockKeys(merchantName, items, options = {}) {
    const includeMerchantLock = Boolean(options && options.includeMerchantLock);
    const keys = new Set();
    const normMerchant = normalizeKey(merchantName);

    if (includeMerchantLock && normMerchant) {
      keys.add(`merchant:${normMerchant}`);
    }

    const list = Array.isArray(items) ? items : [];
    list.forEach((it) => {
      if (!it || typeof it !== "object") return;
      const pid = normalizeKey(it.id || it.productId || "");
      const title = normalizeKey(it.title || it.name || "");
      const itMerchant = normalizeKey(it.merchant || it.merchantName || merchantName || "");
      if (pid) keys.add(`product:${pid}`);
      if (title) keys.add(`title:${title}`);
      if (includeMerchantLock && itMerchant) {
        keys.add(`merchant:${itMerchant}`);
      }
    });
    return Array.from(keys);
  }

  function isTargetAlreadyRated(merchantName, items, options = { includeMerchantLock: false }) {
    const locks = getTargetLockMap();
    const keys = buildTargetLockKeys(merchantName, items, options);
    if (!keys.length) return false;
    const now = Date.now();
    return keys.some((k) => {
      const ts = Number(locks[k] || 0);
      return ts > 0 && now - ts < RATING_COOLDOWN_MS;
    });
  }

  function markTargetsRated(merchantName, items, options = { includeMerchantLock: true }) {
    try {
      const locks = getTargetLockMap();
      const keys = buildTargetLockKeys(merchantName, items, options);
      const now = Date.now();
      keys.forEach((k) => {
        locks[k] = now;
      });
      localStorage.setItem(LOCAL_TARGET_LOCKS_KEY, JSON.stringify(locks));
    } catch (e) {}
  }

  function findRatingEntry(mapObj, rawKey) {
    if (!mapObj || typeof mapObj !== "object" || !rawKey) return null;
    const exact = mapObj[rawKey] || mapObj[String(rawKey).trim()];
    if (exact && Number(exact.count || 0) > 0) return exact;

    const target = normalizeKey(rawKey);
    for (const k of Object.keys(mapObj)) {
      if (normalizeKey(k) === target) {
        const entry = mapObj[k];
        if (entry && Number(entry.count || 0) > 0) return entry;
      }
    }
    return null;
  }

  function resolveProductInfo(pid, title) {
    const titleKey = title ? `title:${normalizeKey(title)}` : "";
    return (
      (pid && findRatingEntry(ratingsState.products, pid)) ||
      (titleKey && findRatingEntry(ratingsState.products, titleKey)) ||
      (title && findRatingEntry(ratingsState.products, title)) ||
      null
    );
  }

  function findProductRecord(pid, title) {
    const cleanPid = String(pid || "").trim();
    const normTitle = normalizeKey(title);
    const pools = [
      window.ALL_PRODUCTS,
      window.PRODUCTS,
      window.PRODUCTS_CATALOG,
      window.storeProducts,
      window.products
    ];

    for (const pool of pools) {
      if (!Array.isArray(pool)) continue;
      for (const item of pool) {
        if (!item || typeof item !== "object") continue;
        const itemId = String(item.id || item.productId || "").trim();
        const itemTitle = normalizeKey(item.title || item.name || "");
        if ((cleanPid && itemId === cleanPid) || (normTitle && itemTitle === normTitle)) {
          return item;
        }
      }
    }
    return null;
  }

  function resolveProductCategoryLabel(pid, title, previewModal) {
    const rec = findProductRecord(pid, title);
    const rawCat =
      (rec && (rec.category || (Array.isArray(rec.categories) && rec.categories[0]))) ||
      (previewModal &&
        previewModal.querySelector("[data-category]")?.getAttribute("data-category")) ||
      "";
    const key = String(rawCat || "").trim().toLowerCase();
    if (!key) return "";
    return CATEGORY_LABELS[key] || String(rawCat).trim();
  }

  function loadLocalCache() {
    try {
      const raw = localStorage.getItem(LOCAL_CACHE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === "object") {
          ratingsState.merchants = parsed.merchants || {};
          ratingsState.products = parsed.products || {};
        }
      }
    } catch (e) {}

    try {
      const rawReviews = localStorage.getItem(LOCAL_REVIEWS_KEY);
      if (rawReviews) {
        const parsedReviews = JSON.parse(rawReviews);
        if (Array.isArray(parsedReviews)) {
          ratingsState.reviews = parsedReviews;
        }
      }
    } catch (e) {}
  }

  function saveLocalCache() {
    try {
      localStorage.setItem(
        LOCAL_CACHE_KEY,
        JSON.stringify({
          merchants: ratingsState.merchants,
          products: ratingsState.products,
          updatedAt: Date.now()
        })
      );
    } catch (e) {}

    try {
      localStorage.setItem(
        LOCAL_REVIEWS_KEY,
        JSON.stringify((ratingsState.reviews || []).slice(0, 120))
      );
    } catch (e) {}
  }

  function recordLocalReview(entry) {
    if (!entry || typeof entry !== "object") return;
    const normalized = {
      id: entry.id || `rev-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      orderId: String(entry.orderId || ""),
      merchantName: String(entry.merchantName || "متجر كارامل").trim(),
      productId: String(entry.productId || "").trim(),
      productTitle: String(entry.productTitle || "").trim(),
      fitChoice: String(entry.fitChoice || "recommended").trim(),
      merchantRating: Number(entry.merchantRating || 0),
      productRating: Number(entry.productRating || 5),
      comment: String(entry.comment || "").trim(),
      createdAt: entry.createdAt || Date.now()
    };
    ratingsState.reviews = [normalized, ...(ratingsState.reviews || [])].slice(0, 120);
  }

  function getMatchingReviewsForProduct(pid, title) {
    const cleanPid = String(pid || "").trim();
    const normTitle = normalizeKey(title);
    const list = Array.isArray(ratingsState.reviews) ? ratingsState.reviews : [];

    if (!cleanPid && !normTitle) return [];

    return list.filter((rev) => {
      if (!rev) return false;
      const revPid = String(rev.productId || "").trim();
      const revTitle = normalizeKey(rev.productTitle || "");
      const pidMatch = Boolean(cleanPid && revPid && revPid === cleanPid);
      const titleMatch = Boolean(normTitle && revTitle && revTitle === normTitle);
      return pidMatch || titleMatch;
    });
  }

  function getSubmittedOrdersMap() {
    try {
      return JSON.parse(localStorage.getItem(LOCAL_SUBMITTED_KEY) || "{}") || {};
    } catch (e) {
      return {};
    }
  }

  function markOrderSubmitted(orderId, data) {
    try {
      const map = getSubmittedOrdersMap();
      map[String(orderId)] = { ...data, savedAt: Date.now() };
      localStorage.setItem(LOCAL_SUBMITTED_KEY, JSON.stringify(map));
    } catch (e) {}
  }

  async function postRatingPayload(apiUrl, payload) {
    const controller = typeof AbortController !== "undefined" ? new AbortController() : null;
    const timer = controller ? setTimeout(() => controller.abort(), 12000) : null;

    try {
      const resp = await fetch(apiUrl, {
        method: "POST",
        headers: {
          "Content-Type": "text/plain;charset=utf-8"
        },
        body: JSON.stringify(payload),
        signal: controller ? controller.signal : undefined
      });
      if (!resp.ok) {
        throw new Error(`HTTP ${resp.status}`);
      }
      const text = await resp.text();
      try {
        return JSON.parse(text);
      } catch (e) {
        return { ok: true };
      }
    } finally {
      if (timer) clearTimeout(timer);
    }
  }

  let __lastToastMsg = "";
  let __lastToastAt = 0;

  function notifyRatingSuccess(msg) {
    const now = Date.now();
    if (msg === __lastToastMsg && now - __lastToastAt < 1800) return;
    __lastToastMsg = msg;
    __lastToastAt = now;

    if (typeof showCaramelToast === "function") {
      showCaramelToast(msg);
    } else if (typeof window.showToast === "function") {
      window.showToast(msg);
    }
  }

  function injectStylesOnce() {
    if (typeof document === "undefined" || document.getElementById("caramelRealRatingsStyles")) return;
    const style = document.createElement("style");
    style.id = "caramelRealRatingsStyles";
    style.textContent = `
      .caramel-real-rating-pill {
        display: inline-flex;
        align-items: center;
        gap: 4px;
        padding: 3px 9px;
        border-radius: 999px;
        font-size: 0.74rem;
        font-weight: 800;
        background: rgba(245, 158, 11, 0.14);
        color: #d97706;
        border: 1px solid rgba(245, 158, 11, 0.35);
      }
      .caramel-real-rating-pill.is-unrated {
        background: rgba(148, 163, 184, 0.14);
        color: var(--text-muted, #64748b);
        border-color: rgba(148, 163, 184, 0.28);
      }
      .caramel-card-rating-slot {
        margin-top: 4px;
        margin-bottom: 4px;
      }
      .caramel-preview-rate-btn,
      .caramel-rate-order-btn {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 6px;
        padding: 8px 12px;
        border-radius: 11px;
        border: 1px solid rgba(245, 158, 11, 0.42);
        background: rgba(245, 158, 11, 0.14);
        color: #d97706;
        font-weight: 800;
        font-size: 0.8rem;
        cursor: pointer;
        margin-top: 8px;
      }
      .caramel-preview-rate-btn.is-rated,
      .caramel-rate-order-btn.is-rated {
        border-color: rgba(16, 185, 129, 0.42);
        background: rgba(16, 185, 129, 0.14);
        color: #059669;
      }
      .preview-image-fit-bar {
        display: flex;
        gap: 8px;
        margin: 8px 0 4px;
      }
      .preview-fit-btn {
        flex: 1 1 0;
        padding: 7px 10px;
        border-radius: 10px;
        border: 1px solid rgba(148, 163, 184, 0.3);
        background: rgba(148, 163, 184, 0.1);
        color: inherit;
        font-size: 0.78rem;
        font-weight: 800;
        cursor: pointer;
      }
      .preview-fit-btn.active {
        background: rgba(245, 158, 11, 0.18);
        border-color: #f59e0b;
        color: #fbbf24;
      }
      .cr-live-summary-card {
        margin-top: 10px;
        padding: 12px;
        border-radius: 16px;
        border: 1px solid var(--caramel-border, rgba(148, 163, 184, 0.24));
        background: var(--caramel-surface-soft, rgba(148, 163, 184, 0.08));
      }
      .cr-live-top-row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
      }
      .cr-live-title-meta {
        flex: 1 1 auto;
        min-width: 0;
        text-align: right;
      }
      .cr-live-badge-row {
        display: flex;
        align-items: center;
        gap: 6px;
        flex-wrap: wrap;
        margin-bottom: 5px;
      }
      .cr-live-category-chip {
        display: inline-flex;
        align-items: center;
        padding: 2px 8px;
        border-radius: 6px;
        background: rgba(200, 150, 102, 0.22);
        color: var(--caramel-text, #fafaf9);
        font-size: 0.7rem;
        font-weight: 800;
        line-height: 1.3;
      }
      .cr-live-merchant-tag {
        display: inline-flex;
        align-items: center;
        padding: 2px 8px;
        border-radius: 6px;
        background: rgba(148, 163, 184, 0.16);
        color: var(--caramel-text, #fafaf9);
        font-size: 0.72rem;
        font-weight: 800;
      }
      .cr-live-product-name {
        font-size: 0.85rem;
        font-weight: 800;
        line-height: 1.45;
        color: var(--caramel-text, #fafaf9);
        word-break: break-word;
      }
      .cr-live-score-trigger {
        flex-shrink: 0;
        display: inline-flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        min-width: 86px;
        padding: 6px 10px;
        border-radius: 12px;
        border: 1px solid rgba(245, 158, 11, 0.35);
        background: rgba(245, 158, 11, 0.14);
        color: #f59e0b;
        font-weight: 900;
        line-height: 1.2;
        cursor: pointer;
        direction: rtl;
        transition: transform 0.16s ease, background 0.16s ease;
      }
      .cr-live-score-trigger.is-unrated {
        border-color: rgba(148, 163, 184, 0.32);
        background: rgba(148, 163, 184, 0.12);
        color: var(--text-muted, #94a3b8);
      }
      .cr-live-score-trigger:hover {
        transform: translateY(-1px);
        background: rgba(245, 158, 11, 0.22);
      }
      .cr-live-score-main {
        display: inline-flex;
        align-items: center;
        gap: 4px;
        font-size: 0.88rem;
        direction: ltr;
      }
      .cr-live-score-sub {
        font-size: 0.68rem;
        font-weight: 800;
        opacity: 0.92;
        margin-top: 2px;
      }
      .cr-live-reviews-preview {
        margin-top: 10px;
        display: flex;
        flex-direction: column;
        gap: 6px;
      }
      .cr-review-mini-item {
        padding: 8px 10px;
        border-radius: 11px;
        background: rgba(0, 0, 0, 0.18);
        border: 1px solid rgba(148, 163, 184, 0.16);
        font-size: 0.76rem;
        line-height: 1.45;
      }
      .cr-review-mini-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        margin-bottom: 3px;
        font-weight: 800;
        color: #fbbf24;
      }
      .cr-modal-card {
        width: 100%;
        max-width: 450px;
        max-height: 88vh;
        overflow-y: auto;
        background: var(--caramel-surface, var(--card-bg, #1c1917));
        color: var(--caramel-text, var(--text-color, #fafaf9));
        border: 1px solid var(--caramel-border, rgba(148, 163, 184, 0.24));
        border-radius: 20px;
        padding: 18px;
        position: relative;
        box-shadow: 0 24px 54px rgba(0, 0, 0, 0.45);
      }
      .cr-hero-summary-box {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        padding: 12px;
        border-radius: 14px;
        background: rgba(245, 158, 11, 0.1);
        border: 1px solid rgba(245, 158, 11, 0.28);
        margin-bottom: 12px;
      }
      .cr-hero-score-num {
        font-size: 1.35rem;
        font-weight: 900;
        color: #fbbf24;
        line-height: 1.2;
        direction: ltr;
        text-align: right;
      }
      .cr-section-box {
        padding: 10px 12px;
        border-radius: 13px;
        border: 1px solid var(--caramel-border, rgba(148, 163, 184, 0.25));
        background: var(--caramel-surface-soft, rgba(148, 163, 184, 0.06));
        margin-bottom: 10px;
      }
      .cr-stars-row {
        display: flex;
        gap: 6px;
        flex-wrap: wrap;
        margin-top: 8px;
      }
      .cr-star-btn {
        padding: 6px 10px;
        border-radius: 9px;
        border: 1px solid rgba(148, 163, 184, 0.32);
        background: transparent;
        color: inherit;
        font-weight: 800;
        font-size: 0.78rem;
        cursor: pointer;
      }
      .cr-star-btn.active {
        background: rgba(245, 158, 11, 0.2);
        border-color: #f59e0b;
        color: #fbbf24;
      }
      .cr-reviews-feed {
        display: flex;
        flex-direction: column;
        gap: 8px;
        margin-top: 8px;
      }
      .cr-review-card {
        padding: 10px 12px;
        border-radius: 12px;
        border: 1px solid var(--caramel-border, rgba(148, 163, 184, 0.2));
        background: rgba(0, 0, 0, 0.16);
        font-size: 0.78rem;
      }
      .cr-review-card-top {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        margin-bottom: 4px;
        font-weight: 800;
      }
      .cr-locked-notice {
        padding: 10px 12px;
        border-radius: 12px;
        background: rgba(16, 185, 129, 0.12);
        border: 1px solid rgba(16, 185, 129, 0.35);
        color: #10b981;
        font-size: 0.78rem;
        font-weight: 800;
        margin-bottom: 10px;
      }
    `;
    document.head.appendChild(style);
  }

  function refreshScrollLockAfterRating() {
    if (typeof syncBodyScrollLock === "function") {
      syncBodyScrollLock();
      return;
    }
    const ratingOpen = Boolean(
      document.getElementById("caramelRealRatingModal")?.classList.contains("open")
    );
    const previewOpen = Boolean(
      document.getElementById("imageModal")?.classList.contains("open")
    );
    document.body.classList.toggle("modal-open", ratingOpen || previewOpen);
  }

  function restorePausedPreviewModal(reopen = false) {
    const shouldReopen = Boolean(reopen && __pausedPreviewModal);
    __pausedPreviewModal = false;

    const previewModal = document.getElementById("imageModal");
    if (!previewModal) return;

    if (shouldReopen) {
      previewModal.style.display = "";
      previewModal.classList.add("open");
      if (typeof syncPreviewGalleryUI === "function") {
        syncPreviewGalleryUI();
      }
      if (typeof pushOverlayState === "function") {
        pushOverlayState("image");
      }
    } else {
      previewModal.classList.remove("open");
      previewModal.style.display = "";
      if (Array.isArray(window.overlayStack)) {
        window.overlayStack = window.overlayStack.filter((n) => n !== "image");
      }
    }
  }

  function closeRatingModal(reopenPreview = true) {
    const modal = document.getElementById("caramelRealRatingModal");
    if (modal) {
      modal.classList.remove("open");
      modal.style.display = "none";
    }
    if (Array.isArray(window.overlayStack)) {
      window.overlayStack = window.overlayStack.filter((n) => n !== "realRating");
    }
    __activeRatingModalContext = null;

    restorePausedPreviewModal(reopenPreview);
    refreshScrollLockAfterRating();
  }

  function mergeServerAndLocalRatings(serverData) {
    const serverMerchants = (serverData && serverData.merchants) || {};
    const serverProducts = (serverData && serverData.products) || {};
    const serverReviews = Array.isArray(serverData && serverData.reviews) ? serverData.reviews : [];

    ratingsState.merchants = { ...ratingsState.merchants, ...serverMerchants };
    ratingsState.products = { ...ratingsState.products, ...serverProducts };

    if (serverReviews.length > 0) {
      const seen = new Set();
      const merged = [];
      [...serverReviews, ...(ratingsState.reviews || [])].forEach((r) => {
        if (!r) return;
        const key = `${r.orderId || ""}|${r.productId || ""}|${normalizeKey(r.productTitle)}|${normalizeKey(r.comment)}`;
        if (!seen.has(key)) {
          seen.add(key);
          merged.push(r);
        }
      });
      ratingsState.reviews = merged.slice(0, 120);
    }
  }

  async function fetchRealRatings() {
    loadLocalCache();
    renderAllRatingsBadges();

    const apiUrl = getApiUrl();
    if (!apiUrl) {
      console.warn("[CaramelRealRatings] Missing ratings API URL.");
      return;
    }

    try {
      const sep = apiUrl.includes("?") ? "&" : "?";
      const resp = await fetch(`${apiUrl}${sep}action=getRatings&ts=${Date.now()}`, {
        cache: "no-store"
      });
      if (!resp.ok) {
        console.error("[CaramelRealRatings] HTTP error on getRatings:", resp.status);
        return;
      }
      const data = await resp.json();
      if (data && data.ok) {
        mergeServerAndLocalRatings(data);
        ratingsState.loaded = true;
        saveLocalCache();
        renderAllRatingsBadges();
      } else {
        console.warn("[CaramelRealRatings] Unexpected getRatings response:", data);
      }
    } catch (e) {
      console.error("[CaramelRealRatings] Failed to fetch ratings:", e);
    }
  }

  function formatRatingBadgeHtml(entry, labelPrefix, fallbackText) {
    if (!entry || !entry.count || Number(entry.count) <= 0) {
      if (!fallbackText) return "";
      return `<span class="caramel-real-rating-pill is-unrated">${escapeHtml(fallbackText)}</span>`;
    }
    const avg = Number(entry.average || 0).toFixed(2);
    const count = Number(entry.count || 0);
    return `<span class="caramel-real-rating-pill" title="تقييم فعلي من العملاء">★ ${avg} <small>(${count})</small>${labelPrefix ? ` • ${labelPrefix}` : ""}</span>`;
  }

  function removeCardRateButtonsAndLegacyStars() {
    document.querySelectorAll(".caramel-card-rate-btn").forEach((btn) => btn.remove());
    document.querySelectorAll(".product-card").forEach((card) => {
      card.querySelectorAll("button, span, div").forEach((el) => {
        if (el.closest(".caramel-card-rating-slot") || el.closest(".card-btns")) return;
        const txt = String(el.textContent || "").trim();
        if (txt === "★ تقييم" || txt.includes("قيّم المنتج") || /^[☆★\s]{5,}$/.test(txt)) {
          el.remove();
        }
      });
      card.querySelectorAll(".card-btns button").forEach((btn) => {
        const txt = String(btn.textContent || "").trim();
        if (txt === "★ تقييم") {
          btn.remove();
        }
      });
    });
  }

  function resolveProductIdFromCard(card) {
    const idEl = card.matches("[data-product-id], [data-id]")
      ? card
      : card.querySelector("[data-product-id], [data-id]");
    if (idEl) {
      const val = String(
        idEl.getAttribute("data-product-id") || idEl.getAttribute("data-id") || ""
      ).trim();
      if (val) return val;
    }
    const titleEl = card.querySelector(".product-title, .card-title, h3, h4");
    const title = titleEl ? String(titleEl.textContent || "").trim() : "";
    const rec = findProductRecord("", title);
    if (rec && (rec.id || rec.productId)) {
      return String(rec.id || rec.productId).trim();
    }
    return title ? `title:${normalizeKey(title)}` : "";
  }

  function renderPreviewImageFitBar(previewModal, previewBody, pid, title, merchantName) {
    const topMedia = previewModal ? previewModal.querySelector(".preview-top-media") : null;
    if (!topMedia || !previewBody) return;

    const existingNativeFit = previewBody.querySelector(".fit-buttons, .preview-fit-group");
    if (existingNativeFit) {
      const customBar = document.getElementById("caramelPreviewImageFitBar");
      if (customBar) customBar.remove();
      return;
    }

    const stateKey = pid || normalizeKey(title) || "default";
    const activeFit = __selectedQuickFitMap[stateKey] || "cut";

    let fitBar = document.getElementById("caramelPreviewImageFitBar");
    if (!fitBar) {
      fitBar = document.createElement("div");
      fitBar.id = "caramelPreviewImageFitBar";
      fitBar.className = "preview-image-fit-bar";
      fitBar.setAttribute("role", "group");
      fitBar.setAttribute("aria-label", "قطع والتوصية");
      if (topMedia.parentNode) {
        topMedia.parentNode.insertBefore(fitBar, topMedia.nextSibling);
      }
    }

    fitBar.innerHTML = `
      <button type="button" class="preview-fit-btn ${activeFit === "cut" ? "active" : ""}" data-fit-choice="cut">قطع</button>
      <button type="button" class="preview-fit-btn ${activeFit === "recommended" ? "active" : ""}" data-fit-choice="recommended">التوصية</button>
    `;

    fitBar.querySelectorAll("[data-fit-choice]").forEach((btn) => {
      btn.onclick = function () {
        const chosen = btn.getAttribute("data-fit-choice") || "recommended";
        __selectedQuickFitMap[stateKey] = chosen;
        fitBar.querySelectorAll("[data-fit-choice]").forEach((b) => {
          b.classList.toggle("active", b === btn);
        });
        const tag = `PREVIEW-${pid || Date.now()}-${Date.now()}`;
        openOrderRatingModal(
          {
            orderId: tag,
            merchantName: merchantName,
            initialFit: chosen,
            items: [
              {
                id: pid,
                title: title,
                merchant: merchantName
              }
            ]
          },
          tag
        );
      };
    });
  }

  function renderLivePreviewRatingCard(previewModal, previewBody, pid, title, merchantName, pInfo) {
    if (!previewBody) return;

    renderPreviewImageFitBar(previewModal, previewBody, pid, title, merchantName);

    let liveCard = document.getElementById("caramelLiveRatingSummaryCard");
    if (!liveCard) {
      liveCard = document.createElement("div");
      liveCard.id = "caramelLiveRatingSummaryCard";
      liveCard.className = "cr-live-summary-card";
      const actionsRow = previewBody.querySelector(".preview-actions-row");
      const priceLine = previewBody.querySelector(".preview-price-line");
      if (priceLine && priceLine.parentNode) {
        priceLine.parentNode.insertBefore(liveCard, priceLine.nextSibling);
      } else if (actionsRow && actionsRow.parentNode) {
        actionsRow.parentNode.insertBefore(liveCard, actionsRow);
      } else {
        previewBody.appendChild(liveCard);
      }
    }

    const hasScore = Boolean(pInfo && Number(pInfo.count || 0) > 0);
    const alreadyRated = isTargetAlreadyRated(
      "",
      [{ id: pid, title: title, merchant: merchantName }],
      { includeMerchantLock: false }
    );
    const scoreText = hasScore ? `${Number(pInfo.average || 0).toFixed(2)} ★` : "بانتظار التقييم";
    const countText = hasScore
      ? `(${Number(pInfo.count || 0)} تقييم)`
      : alreadyRated
        ? "تم التقييم"
        : "أضف أول تقييم";
    const categoryLabel = resolveProductCategoryLabel(pid, title, previewModal);
    const matchedReviews = getMatchingReviewsForProduct(pid, title).slice(0, 2);

    const reviewsMiniHtml = matchedReviews.length
      ? `
        <div class="cr-live-reviews-preview">
          ${matchedReviews
            .map((rev) => {
              const fitLabel = rev.fitChoice === "cut" ? "قطع" : "التوصية";
              const rStars = Number(rev.productRating || 5);
              return `
                <div class="cr-review-mini-item">
                  <div class="cr-review-mini-head">
                    <span>★ ${rStars}.0 • ${escapeHtml(rev.merchantName || merchantName)}</span>
                    <span>${escapeHtml(fitLabel)}</span>
                  </div>
                  <div>${escapeHtml(rev.comment || "تقييم حقيقي من عميل المتجر.")}</div>
                </div>
              `;
            })
            .join("")}
        </div>
      `
      : "";

    const nextHtml = `
      <div class="cr-live-top-row">
        <div class="cr-live-title-meta">
          <div class="cr-live-badge-row">
            ${categoryLabel ? `<span class="cr-live-category-chip">${escapeHtml(categoryLabel)}</span>` : ""}
            <span class="cr-live-merchant-tag">${escapeHtml(merchantName)}</span>
          </div>
          <div class="cr-live-product-name">${escapeHtml(title)}</div>
        </div>
        <button type="button" class="cr-live-score-trigger ${hasScore ? "" : "is-unrated"}" id="crOpenFullReviewsBtn" title="عرض التقييمات وإضافة تقييم">
          <span class="cr-live-score-main">${escapeHtml(scoreText)}</span>
          <span class="cr-live-score-sub">${escapeHtml(countText)}</span>
        </button>
      </div>

      ${reviewsMiniHtml}
    `;

    if (liveCard.innerHTML !== nextHtml) {
      liveCard.innerHTML = nextHtml;
    }

    const openFullBtn = document.getElementById("crOpenFullReviewsBtn");
    if (openFullBtn) {
      openFullBtn.onclick = function () {
        const tag = `PREVIEW-${pid || Date.now()}-${Date.now()}`;
        openOrderRatingModal(
          {
            orderId: tag,
            merchantName: merchantName,
            items: [
              {
                id: pid,
                title: title,
                merchant: merchantName
              }
            ]
          },
          tag
        );
      };
    }
  }

  function getPreviewContext() {
    const previewModal = document.getElementById("imageModal");
    const previewBody = previewModal ? previewModal.querySelector(".preview-body") : null;
    if (!previewModal || !previewBody) return null;

    const modalImg = document.getElementById("modalImagePreview");
    const titleEl = previewBody.querySelector(".preview-title");
    const merchantBtn = previewBody.querySelector(".preview-merchant-btn");
    const title = titleEl ? String(titleEl.textContent || "").trim() : "منتج";

    let pid = modalImg ? String(modalImg.getAttribute("data-product-id") || "").trim() : "";
    if (!pid && title) {
      const rec = findProductRecord("", title);
      if (rec && (rec.id || rec.productId)) {
        pid = String(rec.id || rec.productId).trim();
      }
    }

    const merchantName = merchantBtn
      ? String(merchantBtn.textContent || "").replace(/^(متجر|التاجر)\s*:?\s*/i, "").trim() || "متجر كارامل"
      : "متجر كارامل";

    return { previewModal, previewBody, pid, title, merchantName, titleEl };
  }

  function injectPreviewModalRateButton() {
    const ctx = getPreviewContext();
    if (!ctx) return;
    const { previewBody, pid, title, merchantName } = ctx;

    const alreadyRated = isTargetAlreadyRated(
      "",
      [{ id: pid, title: title, merchant: merchantName }],
      { includeMerchantLock: false }
    );

    let rateBtn = document.getElementById("caramelPreviewRateBtn");
    if (!rateBtn) {
      rateBtn = document.createElement("button");
      rateBtn.type = "button";
      rateBtn.id = "caramelPreviewRateBtn";
      rateBtn.className = "caramel-preview-rate-btn";
      const actionsRow = previewBody.querySelector(".preview-actions-row");
      if (actionsRow) {
        previewBody.insertBefore(rateBtn, actionsRow);
      } else {
        previewBody.appendChild(rateBtn);
      }
    }

    rateBtn.className = "caramel-preview-rate-btn" + (alreadyRated ? " is-rated" : "");
    rateBtn.textContent = alreadyRated
      ? "✓ تم تسجيل تقييمك لهذا المنتج"
      : "★ تقييم هذا المنتج والتاجر";

    rateBtn.onclick = function () {
      const tag = `PREVIEW-${pid || Date.now()}-${Date.now()}`;
      openOrderRatingModal(
        {
          orderId: tag,
          merchantName: merchantName,
          items: [
            {
              id: pid,
              title: title,
              merchant: merchantName
            }
          ]
        },
        tag
      );
    };
  }

  function renderAllRatingsBadges() {
    if (__isRenderingRatings) return;
    __isRenderingRatings = true;

    try {
      removeCardRateButtonsAndLegacyStars();

      document.querySelectorAll(".product-card").forEach((card) => {
        const pid = resolveProductIdFromCard(card);
        const titleEl = card.querySelector(".product-title, .card-title, h3, h4");
        const title = titleEl ? String(titleEl.textContent || "").trim() : "";
        const info = resolveProductInfo(pid, title);

        let slot = card.querySelector(".caramel-card-rating-slot");
        if (!info || !info.count) {
          if (slot) slot.remove();
          return;
        }

        if (!slot) {
          slot = document.createElement("div");
          slot.className = "caramel-card-rating-slot";
          if (titleEl && titleEl.parentNode) {
            titleEl.parentNode.insertBefore(slot, titleEl.nextSibling);
          } else {
            card.appendChild(slot);
          }
        }
        const nextHtml = formatRatingBadgeHtml(info, "", "");
        if (slot.innerHTML !== nextHtml) {
          slot.innerHTML = nextHtml;
        }
      });

      const merchantBanner = document.getElementById("activeMerchantBanner");
      const merchantNameEl = document.getElementById("merchantBannerName");
      const merchantMetaEl = document.getElementById("merchantBannerCount");
      if (merchantBanner && merchantNameEl) {
        const mName = merchantNameEl.textContent.trim();
        if (mName) {
          const mInfo = findRatingEntry(ratingsState.merchants, mName);
          let mSlot = document.getElementById("merchantBannerRatingSlot");
          if (!mSlot) {
            mSlot = document.createElement("div");
            mSlot.id = "merchantBannerRatingSlot";
            if (merchantMetaEl && merchantMetaEl.parentNode) {
              merchantMetaEl.parentNode.insertBefore(mSlot, merchantMetaEl.nextSibling);
            } else {
              merchantNameEl.parentNode.appendChild(mSlot);
            }
          }
          const nextMerchantHtml = formatRatingBadgeHtml(
            mInfo,
            "تقييم التاجر",
            "بانتظار أول تقييم للتاجر"
          );
          if (mSlot.innerHTML !== nextMerchantHtml) {
            mSlot.innerHTML = nextMerchantHtml;
          }
        }
      }

      const previewCtx = getPreviewContext();
      if (previewCtx) {
        const { previewModal, previewBody, pid, title, merchantName, titleEl } = previewCtx;
        const pInfo = resolveProductInfo(pid, title);

        let pSlot = document.getElementById("previewModalRatingSlot");
        const anchorEl =
          previewBody.querySelector(".preview-price-line") ||
          titleEl ||
          previewBody.firstElementChild;

        if (anchorEl) {
          if (!pSlot) {
            pSlot = document.createElement("div");
            pSlot.id = "previewModalRatingSlot";
            anchorEl.parentNode.insertBefore(pSlot, anchorEl.nextSibling);
          }
          const nextPreviewHtml = formatRatingBadgeHtml(
            pInfo,
            "تقييم المشترين",
            pInfo && Number(pInfo.count || 0) > 0 ? "" : "بانتظار أول تقييم"
          );
          if (pSlot.innerHTML !== nextPreviewHtml) {
            pSlot.innerHTML = nextPreviewHtml;
          }
        }

        renderLivePreviewRatingCard(previewModal, previewBody, pid, title, merchantName, pInfo);
      }

      injectPreviewModalRateButton();
      injectOrderRatingButtons();
    } finally {
      __isRenderingRatings = false;
    }
  }

  function getReceivedOrdersList() {
    try {
      const raw = localStorage.getItem("caramel_received_orders_v1");
      const list = JSON.parse(raw || "[]");
      return Array.isArray(list) ? list : [];
    } catch (e) {
      return [];
    }
  }

  function injectOrderRatingButtons() {
    const container =
      document.getElementById("receivedOrdersContainer") ||
      document.getElementById("receivedOrdersList");
    if (!container) return;
    const orders = getReceivedOrdersList();
    if (!orders.length) return;

    const submittedMap = getSubmittedOrdersMap();
    const cards = Array.from(
      container.querySelectorAll(".order-card.received, .order-card, .caramel-cart-card")
    );

    cards.forEach((cardEl, idx) => {
      if (cardEl.querySelector(".caramel-rate-order-btn")) return;
      const order = orders[idx];
      if (!order) return;

      const orderId = String(order.orderId || order.id || `ORD-${idx}`);
      const isRated = Boolean(
        submittedMap[orderId] ||
          order.isRated ||
          isTargetAlreadyRated(order.merchantName, order.items, { includeMerchantLock: true })
      );

      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "caramel-rate-order-btn" + (isRated ? " is-rated" : "");
      btn.textContent = isRated
        ? "✓ تم تقييم هذا الطلب بنجاح"
        : "★ تقييم المنتجات والتاجر لهذا الطلب";

      if (!isRated) {
        btn.onclick = function () {
          openOrderRatingModal(order, orderId);
        };
      }
      cardEl.appendChild(btn);
    });
  }

  function applyOptimisticSummary(merchantName, merchantRating, items, productRatings, fitChoice, comment) {
    const mKey = String(merchantName || "").trim();
    if (mKey && merchantRating > 0) {
      const prevM = findRatingEntry(ratingsState.merchants, mKey) || { count: 0, average: 0 };
      const nextCount = Number(prevM.count || 0) + 1;
      const nextAvg =
        (Number(prevM.average || 0) * Number(prevM.count || 0) + Number(merchantRating)) / nextCount;
      ratingsState.merchants[mKey] = {
        count: nextCount,
        average: Number(nextAvg.toFixed(2))
      };
    }

    const listItems = Array.isArray(items) && items.length > 0
      ? items
      : [{ id: "", title: "" }];

    listItems.forEach((it, i) => {
      const pid = String(it.id || it.productId || (items.length ? `item-${i}` : "")).trim();
      const title = String(it.title || it.name || "").trim();
      const rateVal = Number(productRatings[pid] || 5);
      const keys = [
        pid,
        title ? `title:${normalizeKey(title)}` : "",
        title || ""
      ].filter(Boolean);

      const existing = resolveProductInfo(pid, title) || { count: 0, average: 0 };
      const nextCount = Number(existing.count || 0) + 1;
      const nextAvg =
        (Number(existing.average || 0) * Number(existing.count || 0) + rateVal) / nextCount;
      const updatedSummary = {
        count: nextCount,
        average: Number(nextAvg.toFixed(2))
      };

      keys.forEach((k) => {
        ratingsState.products[k] = updatedSummary;
      });

      if (title || pid || comment) {
        recordLocalReview({
          merchantName: String(it.merchant || it.merchantName || merchantName || "متجر كارامل").trim(),
          productId: pid,
          productTitle: title,
          fitChoice: fitChoice || "recommended",
          merchantRating: i === 0 ? merchantRating : 0,
          productRating: rateVal,
          comment: comment || "تقييم حقيقي من عميل المتجر."
        });
      }
    });

    saveLocalCache();
  }

  function openOrderRatingModal(order, orderId) {
    const previewModal = document.getElementById("imageModal");
    if (previewModal && previewModal.classList.contains("open")) {
      __pausedPreviewModal = true;
      previewModal.classList.remove("open");
      previewModal.style.display = "none";
      if (Array.isArray(window.overlayStack)) {
        window.overlayStack = window.overlayStack.filter((n) => n !== "image");
      }
    } else {
      __pausedPreviewModal = false;
    }

    let modal = document.getElementById("caramelRealRatingModal");
    if (!modal) {
      modal = document.createElement("div");
      modal.id = "caramelRealRatingModal";
      modal.className = "image-modal";
      modal.onclick = function (e) {
        if (e.target === modal) closeRatingModal(true);
      };
      document.body.appendChild(modal);
    }

    const items = Array.isArray(order.items) ? order.items : [];
    const merchantName = String(
      order.merchantName ||
        (items[0] && (items[0].merchant || items[0].merchantName)) ||
        "متجر كارامل"
    ).trim();

    const isOrderModal =
      String(orderId || "").indexOf("PROD-") !== 0 &&
      String(orderId || "").indexOf("PREVIEW-") !== 0;

    const submittedMap = getSubmittedOrdersMap();
    const lockedByTarget = isTargetAlreadyRated(
      isOrderModal ? merchantName : "",
      items,
      { includeMerchantLock: isOrderModal }
    );
    const lockedByOrder = isOrderModal && Boolean(submittedMap[String(orderId || "")]);
    const isAlreadyRated = lockedByTarget || lockedByOrder;

    const firstPid = items[0] ? String(items[0].id || items[0].productId || "").trim() : "";
    const firstTitle = items[0] ? String(items[0].title || items[0].name || "").trim() : "";
    const pSummary = resolveProductInfo(firstPid, firstTitle);
    const hasSummary = Boolean(pSummary && Number(pSummary.count || 0) > 0);
    const avgDisplay = hasSummary ? `${Number(pSummary.average || 0).toFixed(2)} ★` : "بانتظار التقييم";
    const countDisplay = hasSummary
      ? `(${Number(pSummary.count || 0)} تقييم حقيقي)`
      : "لا توجد تقييمات بعد";

    const state = {
      merchantRating: 5,
      fitChoice: order.initialFit === "cut" ? "cut" : "recommended",
      productRatings: {}
    };
    items.forEach((it, i) => {
      const pid = String(it.id || it.productId || `item-${i}`);
      state.productRatings[pid] = 5;
    });

    __activeRatingModalContext = {
      order: order,
      orderId: orderId,
      items: items,
      merchantName: merchantName,
      state: state
    };

    const itemsHtml = items
      .map((it, i) => {
        const pid = String(it.id || it.productId || `item-${i}`);
        const title = String(it.title || it.name || `منتج ${i + 1}`);
        return `
          <div class="cr-section-box" data-rate-pid="${escapeHtml(pid)}">
            <div style="font-weight:800;font-size:0.82rem;">تقييم المنتج: ${escapeHtml(title)}</div>
            <div class="cr-stars-row">
              ${[1, 2, 3, 4, 5]
                .map(
                  (n) =>
                    `<button type="button" class="cr-star-btn ${n === 5 ? "active" : ""}" data-val="${n}" ${isAlreadyRated ? "disabled" : ""}>${n} ★</button>`
                )
                .join("")}
            </div>
          </div>
        `;
      })
      .join("");

    const matchingReviews = getMatchingReviewsForProduct(firstPid, firstTitle);
    const reviewsListHtml = matchingReviews.length
      ? `
        <div class="cr-section-box">
          <div style="font-weight:800;font-size:0.82rem;margin-bottom:4px;">آراء وتقييمات العملاء الحقيقية (${matchingReviews.length})</div>
          <div class="cr-reviews-feed">
            ${matchingReviews
              .map((rev) => {
                const stars = Number(rev.productRating || rev.merchantRating || 5);
                const fitTxt = rev.fitChoice === "cut" ? "قطع" : "التوصية";
                return `
                  <div class="cr-review-card">
                    <div class="cr-review-card-top">
                      <span style="color:#fbbf24;">★ ${stars}.0 • ${escapeHtml(rev.merchantName || merchantName)}</span>
                      <span style="opacity:0.8;">${escapeHtml(fitTxt)}</span>
                    </div>
                    <div style="opacity:0.92;">${escapeHtml(rev.comment || "تقييم موثق من عميل المتجر.")}</div>
                  </div>
                `;
              })
              .join("")}
          </div>
        </div>
      `
      : "";

    const lockedNoticeHtml = isAlreadyRated
      ? `<div class="cr-locked-notice">✓ لقد قمت بتسجيل تقييم لهذا المنتج مسبقاً؛ لا يُسمح بتكرار التقييم لمنع التلاعب بالعداد.</div>`
      : "";

    modal.innerHTML = `
      <div class="cr-modal-card" role="dialog" aria-modal="true">
        <button type="button" class="close-modal-btn" id="crCloseModalBtn" aria-label="إغلاق">✕</button>
        <h3 style="margin:0 0 4px;font-size:1.02rem;font-weight:900;">التقييمات الحقيقية وتجربة الشراء</h3>
        <p style="margin:0 0 12px;font-size:0.76rem;opacity:0.78;">تقييمك يظهر فوراً في صفحة المنتج والتاجر ويساعد العملاء.</p>

        ${lockedNoticeHtml}

        <div class="cr-hero-summary-box">
          <div>
            <div class="cr-hero-score-num">${escapeHtml(avgDisplay)}</div>
            <div style="font-size:0.75rem;font-weight:700;opacity:0.85;">${escapeHtml(countDisplay)}</div>
          </div>
          <div style="text-align:left;font-size:0.76rem;font-weight:800;">
            <div>التاجر: ${escapeHtml(merchantName)}</div>
            ${firstTitle ? `<div style="opacity:0.82;margin-top:2px;">${escapeHtml(firstTitle)}</div>` : ""}
          </div>
        </div>

        <div class="cr-section-box" id="crMerchantBox">
          <div style="font-weight:800;font-size:0.82rem;">تقييم التاجر: ${escapeHtml(merchantName)}</div>
          <div class="cr-stars-row">
            ${[1, 2, 3, 4, 5]
              .map(
                (n) =>
                  `<button type="button" class="cr-star-btn ${n === 5 ? "active" : ""}" data-val="${n}" ${isAlreadyRated ? "disabled" : ""}>${n} ★</button>`
              )
              .join("")}
          </div>
        </div>

        <div class="cr-section-box" id="crFitBox">
          <div style="font-weight:800;font-size:0.82rem;">رأيك في القياس والتوصية (قطع / التوصية)</div>
          <div class="cr-stars-row">
            <button type="button" class="cr-star-btn ${state.fitChoice === "cut" ? "active" : ""}" data-fit="cut" ${isAlreadyRated ? "disabled" : ""}>قطع</button>
            <button type="button" class="cr-star-btn ${state.fitChoice === "recommended" ? "active" : ""}" data-fit="recommended" ${isAlreadyRated ? "disabled" : ""}>التوصية</button>
          </div>
        </div>

        ${itemsHtml}

        <div class="cr-section-box">
          <label style="display:block;font-size:0.76rem;font-weight:700;margin-bottom:6px;">اكتب تقييمك أو ملاحظتك الحقيقية</label>
          <input type="text" id="crCommentInput" class="option-note-input" placeholder="مثال: الخامة ممتازة والمقاس مضبوط جداً..." ${isAlreadyRated ? "disabled" : ""}>
        </div>

        <button type="button" class="option-confirm-btn" id="crSubmitRatingBtn" ${isAlreadyRated ? "disabled" : ""}>${
          isAlreadyRated ? "تم تسجيل التقييم مسبقاً" : "إرسال التقييم الفعلي"
        }</button>

        ${reviewsListHtml}
      </div>
    `;

    modal.style.display = "flex";
    modal.classList.add("open");
    if (Array.isArray(window.overlayStack)) {
      window.overlayStack = window.overlayStack.filter((n) => n !== "realRating");
      window.overlayStack.push("realRating");
    }
    refreshScrollLockAfterRating();

    document.getElementById("crCloseModalBtn").onclick = function () {
      closeRatingModal(true);
    };

    if (isAlreadyRated) {
      return;
    }

    modal.querySelectorAll("#crMerchantBox .cr-star-btn").forEach((btn) => {
      btn.onclick = function () {
        const v = Number(btn.getAttribute("data-val"));
        state.merchantRating = v;
        modal.querySelectorAll("#crMerchantBox .cr-star-btn").forEach((b) => {
          b.classList.toggle("active", Number(b.getAttribute("data-val")) <= v);
        });
      };
    });

    modal.querySelectorAll("#crFitBox .cr-star-btn").forEach((btn) => {
      btn.onclick = function () {
        const f = btn.getAttribute("data-fit") || "recommended";
        state.fitChoice = f;
        modal.querySelectorAll("#crFitBox .cr-star-btn").forEach((b) => {
          b.classList.toggle("active", b === btn);
        });
      };
    });

    modal.querySelectorAll("[data-rate-pid]").forEach((box) => {
      const pid = box.getAttribute("data-rate-pid");
      box.querySelectorAll(".cr-star-btn").forEach((btn) => {
        btn.onclick = function () {
          const v = Number(btn.getAttribute("data-val"));
          state.productRatings[pid] = v;
          box.querySelectorAll(".cr-star-btn").forEach((b) => {
            b.classList.toggle("active", Number(b.getAttribute("data-val")) <= v);
          });
        };
      });
    });

    document.getElementById("crSubmitRatingBtn").onclick = async function () {
      const submitBtn = this;
      if (submitBtn.dataset.submitting === "1") return;

      if (
        isTargetAlreadyRated(
          isOrderModal ? merchantName : "",
          items,
          { includeMerchantLock: isOrderModal }
        )
      ) {
        alert("لقد قمت بتقييم هذا المنتج مسبقاً.");
        submitBtn.disabled = true;
        submitBtn.textContent = "تم تسجيل التقييم مسبقاً";
        return;
      }

      const apiUrl = getApiUrl();
      if (!apiUrl) {
        alert("يرجى إضافة رابط Google Apps Script في window.RATINGS_API_URL أولاً.");
        return;
      }

      submitBtn.dataset.submitting = "1";
      submitBtn.disabled = true;
      submitBtn.textContent = "جاري حفظ التقييم...";

      const comment = String(document.getElementById("crCommentInput").value || "").trim();

      try {
        let lastSummary = null;
        if (items.length === 0) {
          lastSummary = await postRatingPayload(apiUrl, {
            orderId: orderId,
            merchantName: merchantName,
            productId: "",
            productTitle: "",
            fitChoice: state.fitChoice,
            merchantRating: state.merchantRating,
            productRating: 0,
            comment: comment
          });
        } else {
          const payloads = items.map((it, i) => {
            const pid = String(it.id || it.productId || `item-${i}`);
            const title = String(it.title || it.name || `منتج ${i + 1}`);
            return {
              orderId: orderId,
              merchantName: String(it.merchant || it.merchantName || merchantName).trim(),
              productId: pid,
              productTitle: title,
              fitChoice: state.fitChoice,
              merchantRating: i === 0 ? state.merchantRating : 0,
              productRating: state.productRatings[pid] || 5,
              comment: i === 0 ? comment : ""
            };
          });

          const results = await Promise.allSettled(
            payloads.map((p) => postRatingPayload(apiUrl, p))
          );

          const fulfilled = results
            .filter((r) => r.status === "fulfilled" && r.value)
            .map((r) => r.value);

          if (!fulfilled.length) {
            throw new Error("All rating requests failed");
          }
          lastSummary = fulfilled[fulfilled.length - 1];
        }

        if (lastSummary && lastSummary.ok && (lastSummary.merchants || lastSummary.products)) {
          mergeServerAndLocalRatings(lastSummary);
          const listItems = items.length > 0 ? items : [{ id: "", title: "" }];
          listItems.forEach((it, i) => {
            const pid = String(it.id || it.productId || (items.length ? `item-${i}` : "")).trim();
            const title = String(it.title || it.name || "").trim();
            if (title || pid || comment) {
              recordLocalReview({
                merchantName: String(it.merchant || it.merchantName || merchantName || "متجر كارامل").trim(),
                productId: pid,
                productTitle: title,
                fitChoice: state.fitChoice,
                merchantRating: i === 0 ? state.merchantRating : 0,
                productRating: Number(state.productRatings[pid] || 5),
                comment: comment || "تقييم حقيقي من عميل المتجر."
              });
            }
          });
          saveLocalCache();
        } else {
          applyOptimisticSummary(
            merchantName,
            state.merchantRating,
            items,
            state.productRatings,
            state.fitChoice,
            comment
          );
        }

        markTargetsRated(
          isOrderModal ? merchantName : "",
          items,
          { includeMerchantLock: isOrderModal }
        );

        if (isOrderModal) {
          markOrderSubmitted(orderId, state);
        }

        closeRatingModal(true);
        renderAllRatingsBadges();
        notifyRatingSuccess("شكراً لك! تم تسجيل تقييمك الفعلي بنجاح ★");

        setTimeout(() => {
          fetchRealRatings();
        }, 1200);
      } catch (err) {
        console.error("[CaramelRealRatings] Submit failed:", err);
        submitBtn.dataset.submitting = "0";
        submitBtn.disabled = false;
        submitBtn.textContent = "إرسال التقييم الفعلي";
        alert("حدث خطأ أثناء إرسال التقييم، تأكد من الاتصال وحاول مرة أخرى.");
      }
    };
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function bindUiEvents() {
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") {
        const modal = document.getElementById("caramelRealRatingModal");
        if (modal && modal.classList.contains("open")) {
          closeRatingModal(true);
        }
      }
    });

    document.addEventListener("click", function (e) {
      if (
        e.target.closest(".product-card") ||
        e.target.closest(".preview-merchant-btn") ||
        e.target.closest("#merchantBannerName") ||
        e.target.closest("[data-tab='received']") ||
        e.target.closest("#tabBtnReceivedOrders")
      ) {
        scheduleRenderAllRatingsBadges(120);
      }
    });

    if (typeof MutationObserver !== "undefined" && document.body) {
      const observer = new MutationObserver((mutations) => {
        if (__isRenderingRatings) return;
        for (const m of mutations) {
          if (m.type === "childList" && (m.addedNodes.length > 0 || m.removedNodes.length > 0)) {
            scheduleRenderAllRatingsBadges(150);
            break;
          }
          if (
            m.type === "attributes" &&
            m.target &&
            (m.target.id === "imageModal" || m.target.id === "activeMerchantBanner")
          ) {
            scheduleRenderAllRatingsBadges(150);
            break;
          }
        }
      });

      observer.observe(document.body, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ["class", "style"]
      });
    }

    window.addEventListener(
      "load",
      function () {
        scheduleRenderAllRatingsBadges(350);
      },
      { once: true }
    );
  }

  function bootRealRatings() {
    injectStylesOnce();
    fetchRealRatings();
    bindUiEvents();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", bootRealRatings, { once: true });
  } else {
    bootRealRatings();
  }

  window.CaramelRealRatings = {
    refresh: fetchRealRatings,
    renderBadges: renderAllRatingsBadges,
    openModal: openOrderRatingModal,
    getState: function () {
      return ratingsState;
    }
  };
})();
