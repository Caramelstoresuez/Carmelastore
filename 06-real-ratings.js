<script>
  window.RATINGS_API_URL = "https://script.google.com/macros/s/AKfycbzu4AbUXYSqZIZ8WpmZd4n9Ao72Ble9ZQZhUriedsEpg6WsSTBHt6v2HyR4XBJDmq2JpA/exec";
</script>
<script src="./06-real-ratings.js?v=v20261205-02" defer></script>
```[span_6](start_span)[span_6](end_span)[span_7](start_span)[span_7](end_span)

---

### 2. ملف `06-real-ratings.js` المحدّث

```javascript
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

  function getApiUrl() {
    const fromCfg =
      window.STORE_CONFIG &&
      (window.STORE_CONFIG.ratingsApiUrl || window.STORE_CONFIG.RATINGS_API_URL);
    const url = String(window.RATINGS_API_URL || fromCfg || DEFAULT_RATINGS_API_URL || "").trim();
    return url.startsWith("http") ? url : "";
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
    modal.style.display = "none";
    modal.classList.remove("active", "open", "show");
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

  function formatRatingBadgeHtml(entry, labelPrefix) {
    if (!entry || !entry.count || Number(entry.count) <= 0) return "";
    const avg = Number(entry.average || 0).toFixed(1);
    const count = Number(entry.count || 0);
    return `<span class="caramel-real-rating-pill" title="تقييم فعلي من عمليات شراء مكتملة">★ ${avg} <small>(${count})</small>${labelPrefix ? ` • ${labelPrefix}` : ""}</span>`;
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
        background: rgba(245, 158, 11, 0.14);
        color: #f59e0b;
        border: 1px solid rgba(245, 158, 11, 0.35);
        border-radius: 999px;
        padding: 2px 8px;
        font-size: 11px;
        font-weight: 800;
        line-height: 1.4;
        margin-top: 4px;
      }
      .caramel-real-rating-pill small {
        opacity: 0.85;
        font-weight: 700;
      }
      .caramel-rate-order-btn {
        width: 100%;
        margin-top: 8px;
        padding: 9px 12px;
        border-radius: 10px;
        border: 1px solid rgba(245, 158, 11, 0.45);
        background: linear-gradient(135deg, rgba(245, 158, 11, 0.18), rgba(217, 119, 6, 0.12));
        color: #fbbf24;
        font-family: inherit;
        font-size: 13px;
        font-weight: 800;
        cursor: pointer;
        transition: transform 0.15s ease, opacity 0.15s ease;
      }
      .caramel-rate-order-btn:active {
        transform: scale(0.98);
      }
      .caramel-rate-order-btn.is-rated {
        border-color: rgba(34, 197, 94, 0.4);
        background: rgba(34, 197, 94, 0.12);
        color: #4ade80;
        cursor: default;
      }
      .cr-modal-card {
        background: #1b1815;
        color: #f8fafc;
        border: 1px solid rgba(255, 255, 255, 0.12);
        border-radius: 18px;
        width: min(440px, 94vw);
        max-height: 86vh;
        overflow-y: auto;
        padding: 18px;
        position: relative;
        box-shadow: 0 20px 50px rgba(0,0,0,0.55);
      }
      .cr-section-box {
        background: rgba(255, 255, 255, 0.04);
        border: 1px solid rgba(255, 255, 255, 0.08);
        border-radius: 12px;
        padding: 12px;
        margin-bottom: 10px;
      }
      .cr-stars-row {
        display: flex;
        gap: 6px;
        margin-top: 8px;
      }
      .cr-star-btn {
        background: rgba(255, 255, 255, 0.06);
        border: 1px solid rgba(255, 255, 255, 0.12);
        color: #94a3b8;
        border-radius: 8px;
        padding: 6px 10px;
        font-size: 16px;
        cursor: pointer;
        flex: 1;
        font-family: inherit;
        font-weight: 800;
      }
      .cr-star-btn.active {
        background: rgba(245, 158, 11, 0.22);
        border-color: #f59e0b;
        color: #fbbf24;
      }
    `;
    document.head.appendChild(style);
  }

  function renderAllRatingsBadges() {
    document.querySelectorAll("[data-product-id]").forEach((el) => {
      const pid = String(el.getAttribute("data-product-id") || "").trim();
      if (!pid) return;
      const card = el.closest(".product-card, article, .grid-item") || el;
      const info = ratingsState.products[pid];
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
      slot.innerHTML = formatRatingBadgeHtml(info, "");
    });

    const merchantNameEl = document.getElementById("merchantBannerName");
    const merchantMetaEl = document.getElementById("merchantBannerCount");
    if (merchantNameEl && merchantMetaEl) {
      const mName = merchantNameEl.textContent.trim();
      const mInfo = ratingsState.merchants[mName];
      let mSlot = document.getElementById("merchantBannerRatingSlot");
      if (mInfo && mInfo.count > 0) {
        if (!mSlot) {
          mSlot = document.createElement("div");
          mSlot.id = "merchantBannerRatingSlot";
          merchantMetaEl.parentNode.appendChild(mSlot);
        }
        mSlot.innerHTML = formatRatingBadgeHtml(mInfo, "تقييم التاجر");
      } else if (mSlot) {
        mSlot.remove();
      }
    }

    const modalImg = document.getElementById("modalImagePreview");
    const previewPriceLine = document.querySelector("#imageModal .preview-price-line");
    if (modalImg && previewPriceLine) {
      const pid = String(modalImg.getAttribute("data-product-id") || "").trim();
      const pInfo = ratingsState.products[pid];
      let pSlot = document.getElementById("previewModalRatingSlot");
      if (pInfo && pInfo.count > 0) {
        if (!pSlot) {
          pSlot = document.createElement("div");
          pSlot.id = "previewModalRatingSlot";
          previewPriceLine.parentNode.insertBefore(pSlot, previewPriceLine.nextSibling);
        }
        pSlot.innerHTML = formatRatingBadgeHtml(pInfo, "تقييم المشترين");
      } else if (pSlot) {
        pSlot.remove();
      }
    }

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
    const container = document.getElementById("receivedOrdersContainer");
    if (!container) return;
    const orders = getReceivedOrdersList();
    if (!orders.length) return;

    const submittedMap = getSubmittedOrdersMap();
    const cards = Array.from(container.children);

    cards.forEach((cardEl, idx) => {
      if (cardEl.querySelector(".caramel-rate-order-btn")) return;
      const order = orders[idx];
      if (!order) return;

      const orderId = String(order.id || order.orderId || `ORD-${idx}`);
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
    const merchantName =
      String(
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
            <div style="font-weight:800;font-size:13px;">تقييم المنتج: ${escapeHtml(title)}</div>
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
        <h3 style="margin:0 0 4px;font-size:17px;">تقييم تجربة الشراء</h3>
        <p style="margin:0 0 12px;font-size:12px;opacity:0.8;">تقييمك يظهر لباقي العملاء ويساعد في تحسين جودة الخدمة.</p>

        <div class="cr-section-box" id="crMerchantBox">
          <div style="font-weight:800;font-size:13px;">تقييم التاجر: ${escapeHtml(merchantName)}</div>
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
          <label style="display:block;font-size:12px;font-weight:700;margin-bottom:6px;">ملاحظة أو رأيك في الطلب (اختياري)</label>
          <input type="text" id="crCommentInput" class="option-note-input" placeholder="مثال: الخامة ممتازة والتوصيل سريع...">
        </div>

        <button type="button" class="option-confirm-btn" id="crSubmitRatingBtn">إرسال التقييم الفعلي</button>
      </div>
    `;

    modal.style.display = "flex";
    modal.classList.add("active", "open", "show");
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

        markOrderSubmitted(orderId, state);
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
    const observer = new MutationObserver(function () {
      renderAllRatingsBadges();
    });
    observer.observe(document.body, { childList: true, subtree: true });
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
```[span_8](start_span)[span_8](end_span)

---

### نقطة مهمة في كود Google Apps Script نفسه
عشان شارات التقييم تظهر للزوار في المتجر بدون ما تحتاج تعديل يدوي في الشيت، تأكد إن السكريبت المرتبط بالرابط ده بيعمل حاجتين:
* **`doGet(e)`**: لما يجيله `action=getRatings` يرجع JSON بالشكل ده:
  `{"ok": true, "merchants": {"اسم التاجر": {"average": 4.8, "count": 12}}, "products": {"معرف_المنتج": {"average": 4.9, "count": 7}}}`
* **`doPost(e)`**: يحفظ الصف الجديد في الشيت ويرجع نفس الـ `merchants` و `products` بعد إعادة الحساب، وصلاحيات النشر (Deploy as Web App) مضبوطة على **Anyone**[span_9](start_span)[span_9](end_span).

لو حابب أراجع كود الـ Apps Script نفسه أو تضيف أي شكل عرض معين للتقييمات، ابعتهولي وهنظبطه سوا.
