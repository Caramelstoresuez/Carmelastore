(function () {
  "use strict";

  const DEFAULT_RATINGS_API_URL =
    "https://script.google.com/macros/s/AKfycbzu4AbUXYSqZIZ8WpmZd4n9Ao72Ble9ZQZhUriedsEpg6WsSTBHt6v2HyR4XBJDmq2JpA/exec";
  const LOCAL_CACHE_KEY = "caramel_real_ratings_summary_v1";
  const LOCAL_SUBMITTED_KEY = "caramel_submitted_order_ratings_v1";

  let ratingsState = {
    merchants: {},
    products: {},
    loaded: false
  };

  let __pausedPreviewModal = false;

  function getApiUrl() {
    const fromCfg =
      window.STORE_CONFIG &&
      (window.STORE_CONFIG.ratingsApiUrl || window.STORE_CONFIG.RATINGS_API_URL);
    const url = String(window.RATINGS_API_URL || fromCfg || DEFAULT_RATINGS_API_URL || "").trim();
    return url.startsWith("http") ? url : "";
  }

  function normalizeKey(str) {
    return String(str || "")
      .replace(/\s+/g, " ")
      .trim()
      .toLowerCase();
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

  function loadLocalCache() {
    try {
      const raw = localStorage.getItem(LOCAL_CACHE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === "object") {
        ratingsState.merchants = parsed.merchants || {};
        ratingsState.products = parsed.products || {};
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
    const resp = await fetch(apiUrl, {
      method: "POST",
      headers: {
        "Content-Type": "text/plain;charset=utf-8"
      },
      body: JSON.stringify(payload)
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
  }

  function notifyRatingSuccess(msg) {
    if (typeof showCaramelToast === "function") {
      showCaramelToast(msg);
    } else if (typeof window.showToast === "function") {
      window.showToast(msg);
    }
  }

  function closeRatingModal() {
    const modal = document.getElementById("caramelRealRatingModal");
    if (!modal) return;
    modal.classList.remove("open");
    modal.style.display = "none";

    if (__pausedPreviewModal) {
      __pausedPreviewModal = false;
      const previewModal = document.getElementById("imageModal");
      if (previewModal) {
        previewModal.classList.add("open");
        previewModal.style.display = "flex";
      }
    }

    if (typeof syncBodyScrollLock === "function") {
      syncBodyScrollLock();
    }
  }

  async function fetchRealRatings() {
    loadLocalCache();
    renderAllRatingsBadges();

    const apiUrl = getApiUrl();
    if (!apiUrl) return;

    try {
      const sep = apiUrl.includes("?") ? "&" : "?";
      const resp = await fetch(`${apiUrl}${sep}action=getRatings&ts=${Date.now()}`, {
        cache: "no-store"
      });
      if (!resp.ok) return;
      const data = await resp.json();
      if (data && data.ok) {
        ratingsState.merchants = data.merchants || {};
        ratingsState.products = data.products || {};
        ratingsState.loaded = true;
        saveLocalCache();
        renderAllRatingsBadges();
      }
    } catch (e) {}
  }

  function formatRatingBadgeHtml(entry, labelPrefix, fallbackText) {
    if (!entry || !entry.count || Number(entry.count) <= 0) {
      if (!fallbackText) return "";
      return `<span class="caramel-real-rating-pill is-unrated" title="متجر موثق في كارامل">${escapeHtml(fallbackText)}</span>`;
    }
    const avg = Number(entry.average || 0).toFixed(1);
    const count = Number(entry.count || 0);
    return `<span class="caramel-real-rating-pill" title="تقييم فعلي من العملاء">★ ${avg} <small>(${count})</small>${labelPrefix ? ` • ${labelPrefix}` : ""}</span>`;
  }

  function injectStylesOnce() {
    if (document.getElementById("caramelRealRatingsStyles")) return;
    const style = document.createElement("style");
    style.id = "caramelRealRatingsStyles";
    style.textContent = `
      .caramel-real-rating-pill {
        display: inline-flex;
        align-items: center;
        gap: 4px;
        background: var(--accent-tint, rgba(184, 129, 74, 0.14));
        color: var(--accent-deep, #875526);
        border: 1px solid var(--border-gold, rgba(184, 129, 74, 0.34));
        border-radius: 999px;
        padding: 3px 9px;
        font-family: 'Cairo', sans-serif;
        font-size: 0.7rem;
        font-weight: 800;
        line-height: 1.4;
        margin-top: 5px;
      }
      body.dark-theme .caramel-real-rating-pill {
        color: var(--caramel-light, #e8c39b);
      }
      .caramel-real-rating-pill.is-unrated {
        opacity: 0.88;
        font-weight: 700;
      }
      .caramel-real-rating-pill small {
        opacity: 0.88;
        font-weight: 700;
      }
      .caramel-card-rate-btn {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 4px;
        padding: 8px 10px;
        border-radius: 13px;
        border: 1px solid var(--border-gold, rgba(184, 129, 74, 0.28));
        background: var(--surface-soft, #f2ede5);
        color: var(--accent-deep, #875526);
        font-family: 'Cairo', sans-serif;
        font-size: 0.7rem;
        font-weight: 800;
        cursor: pointer;
        white-space: nowrap;
        transition: transform 0.16s ease, background-color 0.18s ease, border-color 0.18s ease;
      }
      body.dark-theme .caramel-card-rate-btn {
        color: var(--caramel-light, #e8c39b);
      }
      .caramel-card-rate-btn:hover {
        transform: translateY(-1px);
        background: var(--accent-tint, rgba(184, 129, 74, 0.14));
        border-color: var(--caramel-accent, #c89666);
      }
      .caramel-preview-rate-btn {
        width: 100%;
        margin-top: 8px;
        padding: 10px 12px;
        border-radius: var(--btn-radius-modern, 14px);
        border: 1px solid var(--border-gold, rgba(184, 129, 74, 0.28));
        background: var(--surface-soft, #f2ede5);
        color: var(--caramel-text, #191512);
        font-family: 'Cairo', sans-serif;
        font-size: 0.78rem;
        font-weight: 800;
        cursor: pointer;
        transition: transform 0.16s ease, background-color 0.18s ease, border-color 0.18s ease;
      }
      .caramel-preview-rate-btn:hover {
        transform: translateY(-1px);
        background: var(--accent-tint, rgba(184, 129, 74, 0.14));
        border-color: var(--caramel-accent, #c89666);
      }
      .caramel-rate-order-btn {
        width: 100%;
        margin-top: 8px;
        padding: 9px 12px;
        border-radius: 12px;
        border: 1px solid var(--border-gold, rgba(184, 129, 74, 0.35));
        background: var(--accent-tint, rgba(184, 129, 74, 0.12));
        color: var(--accent-deep, #875526);
        font-family: 'Cairo', sans-serif;
        font-size: 0.76rem;
        font-weight: 800;
        cursor: pointer;
        transition: transform 0.15s ease, background-color 0.18s ease;
      }
      body.dark-theme .caramel-rate-order-btn {
        color: var(--caramel-light, #e8c39b);
      }
      .caramel-rate-order-btn:hover {
        background: rgba(184, 129, 74, 0.2);
      }
      .caramel-rate-order-btn:active {
        transform: scale(0.98);
      }
      .caramel-rate-order-btn.is-rated {
        border-color: rgba(22, 163, 74, 0.4);
        background: rgba(22, 163, 74, 0.14);
        color: #15803d;
        cursor: default;
      }
      body.dark-theme .caramel-rate-order-btn.is-rated {
        color: #4ade80;
      }
      .cr-modal-card {
        background: var(--surface-elevated, #ffffff);
        color: var(--caramel-text, #191512);
        border: 1px solid var(--border-gold, rgba(184, 129, 74, 0.28));
        border-radius: 24px;
        width: min(440px, 94vw);
        max-height: 86vh;
        overflow-y: auto;
        padding: 18px;
        position: relative;
        box-shadow: 0 24px 54px -14px rgba(0, 0, 0, 0.5);
        font-family: 'Cairo', sans-serif;
      }
      .cr-section-box {
        background: var(--surface-soft, #f2ede5);
        border: 1px solid var(--caramel-border, rgba(25, 21, 18, 0.08));
        border-radius: 14px;
        padding: 12px;
        margin-bottom: 10px;
      }
      .cr-stars-row {
        display: flex;
        gap: 6px;
        margin-top: 8px;
      }
      .cr-star-btn {
        background: var(--surface-elevated, #ffffff);
        border: 1px solid var(--caramel-border, rgba(25, 21, 18, 0.08));
        color: var(--text-muted, #5e554c);
        border-radius: 10px;
        padding: 6px 8px;
        font-size: 0.78rem;
        cursor: pointer;
        flex: 1;
        font-family: 'Cairo', sans-serif;
        font-weight: 800;
        transition: transform 0.14s ease, background-color 0.16s ease, border-color 0.16s ease;
      }
      .cr-star-btn.active {
        background: var(--caramel-gold-grad, linear-gradient(135deg, #ecc99e 0%, #c89666 55%, #9f6d3f 100%));
        border-color: transparent;
        color: #16110d;
      }
    `;
    document.head.appendChild(style);
  }

  function resolveProductIdFromCard(card) {
    const idEl = card.matches("[data-product-id]")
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
    return title ? `title:${normalizeKey(title)}` : "";
  }

  function extractProductCardData(card) {
    const pid = resolveProductIdFromCard(card);
    const titleEl = card.querySelector(".product-title, .card-title, h3, h4");
    const title = titleEl ? String(titleEl.textContent || "").trim() : "منتج";

    const bannerNameEl = document.getElementById("merchantBannerName");
    const bannerVisible =
      bannerNameEl &&
      bannerNameEl.textContent.trim() &&
      !(
        document.getElementById("activeMerchantBanner") &&
        getComputedStyle(document.getElementById("activeMerchantBanner")).display === "none"
      );

    const merchantEl = card.querySelector(".merchant-mini-name, .product-merchant-link");
    const merchantName = merchantEl
      ? String(merchantEl.textContent || "").replace(/^متجر\s*/, "").trim() || "متجر كارامل"
      : bannerVisible
        ? bannerNameEl.textContent.trim()
        : "متجر كارامل";

    return { id: pid, title, merchantName };
  }

  function injectProductCardRateButtons() {
    document.querySelectorAll(".product-card").forEach((card) => {
      const btnsRow = card.querySelector(".card-btns");
      if (!btnsRow || btnsRow.querySelector(".caramel-card-rate-btn")) return;

      const info = extractProductCardData(card);
      if (!info.id && !info.title) return;

      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "caramel-card-rate-btn";
      btn.title = "تقييم المنتج والتاجر";
      btn.setAttribute("aria-label", `تقييم ${info.title}`);
      btn.textContent = "★ تقييم";
      btn.onclick = function (e) {
        e.preventDefault();
        e.stopPropagation();
        const tag = `PROD-${info.id || Date.now()}-${Date.now()}`;
        openOrderRatingModal(
          {
            orderId: tag,
            merchantName: info.merchantName,
            items: [
              {
                id: info.id,
                title: info.title,
                merchant: info.merchantName
              }
            ]
          },
          tag
        );
      };
      btnsRow.appendChild(btn);
    });
  }

  function injectPreviewModalRateButton() {
    const previewModal = document.getElementById("imageModal");
    const previewBody = previewModal ? previewModal.querySelector(".preview-body") : null;
    if (!previewModal || !previewBody) return;

    let rateBtn = document.getElementById("caramelPreviewRateBtn");
    if (!rateBtn) {
      rateBtn = document.createElement("button");
      rateBtn.type = "button";
      rateBtn.id = "caramelPreviewRateBtn";
      rateBtn.className = "caramel-preview-rate-btn";
      rateBtn.textContent = "★ تقييم هذا المنتج والتاجر";
      const actionsRow = previewBody.querySelector(".preview-actions-row");
      if (actionsRow) {
        previewBody.insertBefore(rateBtn, actionsRow);
      } else {
        previewBody.appendChild(rateBtn);
      }
    }

    const modalImg = document.getElementById("modalImagePreview");
    const pid = modalImg ? String(modalImg.getAttribute("data-product-id") || "").trim() : "";
    const titleEl = previewBody.querySelector(".preview-title");
    const merchantBtn = previewBody.querySelector(".preview-merchant-btn");
    const title = titleEl ? String(titleEl.textContent || "").trim() : "منتج";
    const merchantName = merchantBtn
      ? String(merchantBtn.textContent || "").replace(/^متجر\s*/, "").trim() || "متجر كارامل"
      : "متجر كارامل";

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
    // 1. شارات التقييم على كروت المنتجات
    document.querySelectorAll(".product-card").forEach((card) => {
      const pid = resolveProductIdFromCard(card);
      if (!pid) return;
      const info = findRatingEntry(ratingsState.products, pid);
      let slot = card.querySelector(".caramel-card-rating-slot");

      if (!info || !info.count) {
        if (slot) slot.remove();
        return;
      }

      if (!slot) {
        slot = document.createElement("div");
        slot.className = "caramel-card-rating-slot";
        const titleEl =
          card.querySelector(".product-title, .card-title, h3, h4") || card.firstElementChild;
        if (titleEl && titleEl.parentNode) {
          titleEl.parentNode.insertBefore(slot, titleEl.nextSibling);
        } else {
          card.appendChild(slot);
        }
      }
      slot.innerHTML = formatRatingBadgeHtml(info, "", "");
    });

    // 2. شارة التقييم في بنر صفحة التاجر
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
        mSlot.innerHTML = formatRatingBadgeHtml(
          mInfo,
          "تقييم التاجر",
          "★ تقييم التاجر: بانتظار أول تقييم"
        );
      }
    }

    // 3. شارة التقييم في مودال المعاينة
    const modalImg = document.getElementById("modalImagePreview");
    const previewPriceLine = document.querySelector("#imageModal .preview-price-line");
    if (modalImg && previewPriceLine) {
      const pid = String(modalImg.getAttribute("data-product-id") || "").trim();
      const pInfo = findRatingEntry(ratingsState.products, pid);
      let pSlot = document.getElementById("previewModalRatingSlot");
      if (pInfo && pInfo.count > 0) {
        if (!pSlot) {
          pSlot = document.createElement("div");
          pSlot.id = "previewModalRatingSlot";
          previewPriceLine.parentNode.insertBefore(pSlot, previewPriceLine.nextSibling);
        }
        pSlot.innerHTML = formatRatingBadgeHtml(pInfo, "تقييم المشترين", "");
      } else if (pSlot) {
        pSlot.remove();
      }
    }

    injectProductCardRateButtons();
    injectPreviewModalRateButton();
    injectOrderRatingButtons();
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
      const isRated = Boolean(submittedMap[orderId] || order.isRated);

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

  function openOrderRatingModal(order, orderId) {
    const previewModal = document.getElementById("imageModal");
    if (previewModal && previewModal.classList.contains("open")) {
      __pausedPreviewModal = true;
      previewModal.classList.remove("open");
      previewModal.style.display = "none";
    } else {
      __pausedPreviewModal = false;
    }

    let modal = document.getElementById("caramelRealRatingModal");
    if (!modal) {
      modal = document.createElement("div");
      modal.id = "caramelRealRatingModal";
      modal.className = "image-modal";
      modal.onclick = function (e) {
        if (e.target === modal) closeRatingModal();
      };
      document.body.appendChild(modal);
    }

    const items = Array.isArray(order.items) ? order.items : [];
    const merchantName = String(
      order.merchantName ||
        (items[0] && (items[0].merchant || items[0].merchantName)) ||
        "متجر كارامل"
    ).trim();

    const state = {
      merchantRating: 5,
      productRatings: {}
    };
    items.forEach((it, i) => {
      const pid = String(it.id || it.productId || `item-${i}`);
      state.productRatings[pid] = 5;
    });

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
                    `<button type="button" class="cr-star-btn ${n === 5 ? "active" : ""}" data-val="${n}">${n} ★</button>`
                )
                .join("")}
            </div>
          </div>
        `;
      })
      .join("");

    modal.innerHTML = `
      <div class="cr-modal-card" role="dialog" aria-modal="true">
        <button type="button" class="close-modal-btn" id="crCloseModalBtn" aria-label="إغلاق">✕</button>
        <h3 style="margin:0 0 4px;font-size:1rem;font-weight:900;">تقييم تجربة الشراء</h3>
        <p style="margin:0 0 12px;font-size:0.76rem;color:var(--text-muted);">تقييمك يظهر لباقي العملاء ويساعد في تحسين جودة الخدمة.</p>

        <div class="cr-section-box" id="crMerchantBox">
          <div style="font-weight:800;font-size:0.82rem;">تقييم التاجر: ${escapeHtml(merchantName)}</div>
          <div class="cr-stars-row">
            ${[1, 2, 3, 4, 5]
              .map(
                (n) =>
                  `<button type="button" class="cr-star-btn ${n === 5 ? "active" : ""}" data-val="${n}">${n} ★</button>`
              )
              .join("")}
          </div>
        </div>

        ${itemsHtml}

        <div class="cr-section-box">
          <label style="display:block;font-size:0.76rem;font-weight:700;margin-bottom:6px;">ملاحظة أو رأيك في الطلب (اختياري)</label>
          <input type="text" id="crCommentInput" class="option-note-input" placeholder="مثال: الخامة ممتازة والتوصيل سريع...">
        </div>

        <button type="button" class="option-confirm-btn" id="crSubmitRatingBtn">إرسال التقييم الفعلي</button>
      </div>
    `;

    modal.style.display = "flex";
    modal.classList.add("open");
    if (typeof syncBodyScrollLock === "function") {
      syncBodyScrollLock();
    }

    document.getElementById("crCloseModalBtn").onclick = closeRatingModal;

    modal.querySelectorAll("#crMerchantBox .cr-star-btn").forEach((btn) => {
      btn.onclick = function () {
        const v = Number(btn.getAttribute("data-val"));
        state.merchantRating = v;
        modal.querySelectorAll("#crMerchantBox .cr-star-btn").forEach((b) => {
          b.classList.toggle("active", Number(b.getAttribute("data-val")) <= v);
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
      const apiUrl = getApiUrl();
      if (!apiUrl) {
        alert("يرجى إضافة رابط Google Apps Script في window.RATINGS_API_URL أولاً.");
        return;
      }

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
            merchantRating: state.merchantRating,
            productRating: 0,
            comment: comment
          });
        } else {
          for (let i = 0; i < items.length; i++) {
            const it = items[i];
            const pid = String(it.id || it.productId || `item-${i}`);
            const title = String(it.title || it.name || `منتج ${i + 1}`);
            lastSummary = await postRatingPayload(apiUrl, {
              orderId: orderId,
              merchantName: String(it.merchant || it.merchantName || merchantName).trim(),
              productId: pid,
              productTitle: title,
              merchantRating: i === 0 ? state.merchantRating : 0,
              productRating: state.productRatings[pid] || 5,
              comment: i === 0 ? comment : ""
            });
          }
        }

        if (lastSummary && lastSummary.ok) {
          ratingsState.merchants = lastSummary.merchants || ratingsState.merchants;
          ratingsState.products = lastSummary.products || ratingsState.products;
          saveLocalCache();
        } else {
          await fetchRealRatings();
        }

        if (
          String(orderId).indexOf("PROD-") !== 0 &&
          String(orderId).indexOf("PREVIEW-") !== 0
        ) {
          markOrderSubmitted(orderId, state);
        }
        __pausedPreviewModal = false;
        closeRatingModal();
        notifyRatingSuccess("شكراً لك! تم تسجيل تقييمك الفعلي بنجاح ★");
        renderAllRatingsBadges();
      } catch (err) {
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

  function startObserver() {
    let timer = null;
    const observer = new MutationObserver(function () {
      if (timer) return;
      timer = requestAnimationFrame(function () {
        timer = null;
        renderAllRatingsBadges();
      });
    });
    observer.observe(document.body, { childList: true, subtree: true });

    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") {
        const modal = document.getElementById("caramelRealRatingModal");
        if (modal && modal.classList.contains("open")) {
          closeRatingModal();
        }
      }
    });
  }

  document.addEventListener("DOMContentLoaded", function () {
    injectStylesOnce();
    fetchRealRatings();
    startObserver();
  });

  window.CaramelRealRatings = {
    refresh: fetchRealRatings,
    getState: function () {
      return ratingsState;
    }
  };
})();
