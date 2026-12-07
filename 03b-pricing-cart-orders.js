// ============================================================================
// 03b-pricing-cart-orders.js — PRICING, CART, ORDERS & CHECKOUT (MODERN UI)
// ============================================================================

const OWNER_WHATSAPP_NUMBER = "201055436305";
const GOOGLE_APPS_SCRIPT_ORDER_CONFIG = {
    webAppUrl: "https://script.google.com/macros/s/AKfycbxF_9VvE7lce4T7N6wXMyRcITIVhVnExkfKO1JK-go9c9s-82hqwDs83KgKaHViUot42A/exec",
    toEmail: "caramelstore030@gmail.com",
    timeoutMs: 12000
};

const CART_STORAGE_KEY_SAFE = (typeof CART_STORAGE_KEY === "string" && CART_STORAGE_KEY.trim()) ? CART_STORAGE_KEY.trim() : "caramel_store_cart_v1";
const ACTIVE_ORDERS_STORAGE_KEY_SAFE = (typeof ACTIVE_ORDERS_STORAGE_KEY === "string" && ACTIVE_ORDERS_STORAGE_KEY.trim())
    ? ACTIVE_ORDERS_STORAGE_KEY.trim()
    : "caramel_active_orders_v1";
const RECEIVED_ORDERS_STORAGE_KEY_SAFE = (typeof RECEIVED_ORDERS_STORAGE_KEY === "string" && RECEIVED_ORDERS_STORAGE_KEY.trim())
    ? RECEIVED_ORDERS_STORAGE_KEY.trim()
    : "caramel_received_orders_v1";
const CUSTOMER_PROFILE_KEY_SAFE = (typeof CUSTOMER_PROFILE_KEY === "string" && CUSTOMER_PROFILE_KEY.trim())
    ? CUSTOMER_PROFILE_KEY.trim()
    : "caramel_customer_profile_v1";

const ORDER_RATE_LIMIT_KEY = "caramel_last_order_ts_v1";
const ORDER_COOLDOWN_MS = 8000;
const MAX_ITEM_QTY = 99;
const MAX_NOTE_LENGTH = 200;

let cart = [];
let activeOrders = [];
let receivedOrders = [];
let isCheckoutSubmitting = false;
let isSyncingPendingOrders = false;
const syncingOrderIds = new Set();
const expandedOrderIds = new Set();

const UI_ICONS = {
    plus: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg>`,
    minus: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="5" y1="12" x2="19" y2="12"></line></svg>`,
    trash: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"></path><path d="M10 11v6"></path><path d="M14 11v6"></path><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"></path></svg>`,
    bagAdd: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z"></path><path d="M3 6h18"></path><path d="M16 10a4 4 0 0 1-8 0"></path></svg>`,
    checkSmall: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"></polyline></svg>`,
    bagEmpty: `<svg width="38" height="38" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"></path><line x1="3" y1="6" x2="21" y2="6"></line><path d="M16 10a4 4 0 0 1-8 0"></path></svg>`,
    checkCircle: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path><polyline points="22 4 12 14.01 9 11.01"></polyline></svg>`,
    clock: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"></circle><polyline points="12 6 12 12 16 14"></polyline></svg>`,
    sync: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="23 4 23 10 17 10"></polyline><polyline points="1 20 1 14 7 14"></polyline><path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"></path></svg>`,
    whatsapp: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"></path></svg>`,
    note: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path></svg>`,
    box: `<svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"></path><polyline points="3.27 6.96 12 12.01 20.73 6.96"></polyline><line x1="12" y1="22.08" x2="12" y2="12"></line></svg>`,
    chevronDown: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="6 9 12 15 18 9"></polyline></svg>`,
    packageCheck: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M16 16l2 2 4-4"></path><path d="M21 10V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l2-1.14"></path><path d="M3.27 6.96 12 12.01l8.73-5.05"></path><path d="M12 22.08V12"></path></svg>`,
    cancelOrder: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"></circle><line x1="15" y1="9" x2="9" y2="15"></line><line x1="9" y1="9" x2="15" y2="15"></line></svg>`,
    user: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path><circle cx="12" cy="7" r="4"></circle></svg>`,
    phone: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"></path></svg>`
};

function renderCartAddButtonContent(isAdded = false) {
    if (isAdded) {
        return `<span class="add-cart-icon">${UI_ICONS.checkSmall}</span><span>تمت الإضافة</span>`;
    }
    return `<span class="add-cart-icon">${UI_ICONS.bagAdd}</span><span>أضف للسلة</span>`;
}

function formatPriceSafe(val) {
    if (typeof formatPriceNumber === "function") return formatPriceNumber(val);
    const num = Number(val);
    return Number.isFinite(num) ? num.toLocaleString("ar-EG") : "0";
}

function normalizeImageSafe(src) {
    if (typeof normalizeProductImageUrl === "function") return normalizeProductImageUrl(src);
    return sanitizeImageSrcSafe(src);
}

if (typeof readGlobalState !== "function") {
    function readGlobalState(name, fallback) {
        try {
            if (typeof name !== "string" || !name) return fallback;
            if (typeof window !== "undefined" && name in window && window[name] !== undefined) {
                return window[name];
            }
            return fallback;
        } catch (e) {
            return fallback;
        }
    }
}

if (typeof writeGlobalState !== "function") {
    function writeGlobalState(name, value) {
        try {
            if (typeof window !== "undefined") {
                window[name] = value;
            }
        } catch (e) {}
    }
}

function showSafeToast(message) {
    try {
        if (typeof showCaramelToast === "function") {
            showCaramelToast(message);
            return;
        }
    } catch (_) {}
    const toast = typeof document !== "undefined" ? document.getElementById("caramelToast") : null;
    if (toast) {
        toast.textContent = message;
        toast.classList.add("show");
        clearTimeout(window.__caramelOrdersToastTimer);
        window.__caramelOrdersToastTimer = setTimeout(() => toast.classList.remove("show"), 2800);
    }
}

function generateSafeOrderId() {
    try {
        if (typeof generateOrderNumber === "function") {
            const generated = generateOrderNumber();
            if (generated) return String(generated);
        }
    } catch (_) {}
    if (typeof crypto !== "undefined" && typeof crypto.getRandomValues === "function") {
        const arr = new Uint32Array(1);
        crypto.getRandomValues(arr);
        const rnd = 100000 + (arr[0] % 900000);
        return `CR-${rnd}`;
    }
    const rnd = Math.floor(100000 + Math.random() * 900000);
    return `CR-${rnd}`;
}

function sanitizePlainText(val, maxLen = 300) {
    return String(val ?? "")
        .replace(/[\u0000-\u001F\u007F]/g, " ")
        .trim()
        .slice(0, maxLen);
}

function sanitizeImageSrcSafe(src) {
    const raw = String(src || "").trim();
    if (!raw) return "";
    if (/^(javascript|data|vbscript|file):/i.test(raw)) return "";
    return raw;
}

function clampSafeQty(qty) {
    const parsed = Math.floor(Number(qty) || 1);
    return Math.min(MAX_ITEM_QTY, Math.max(1, parsed));
}

function resolveAuthoritativeCatalogItem(item) {
    if (!item || item.id === undefined || item.id === null) return null;
    const prods = readGlobalState("PRODUCTS", []);
    if (!Array.isArray(prods) || !prods.length) return null;
    return prods.find(p => p && String(p.id) === String(item.id)) || null;
}

function computeAuthoritativeUnitPrice(item, catalogProduct = null) {
    const qty = clampSafeQty(item?.qty);
    const prod = catalogProduct || resolveAuthoritativeCatalogItem(item);
    const selectedSize = sanitizePlainText(item?.selectedSize, 80);

    if (prod) {
        if (typeof resolveEffectiveUnitPriceForQty === "function") {
            const val = Number(resolveEffectiveUnitPriceForQty(prod, selectedSize, qty, prod.price));
            if (Number.isFinite(val) && val >= 0) return val;
        }
        const baseCatalogPrice = Number(prod.price);
        if (Number.isFinite(baseCatalogPrice) && baseCatalogPrice >= 0) return baseCatalogPrice;
    }

    const fallbackPrice = Number(item?.price);
    return Number.isFinite(fallbackPrice) && fallbackPrice >= 0 ? fallbackPrice : 0;
}

function computeSafeItemLineTotal(item) {
    const qty = clampSafeQty(item?.qty);
    const catalogProd = resolveAuthoritativeCatalogItem(item);
    const unitPrice = computeAuthoritativeUnitPrice(item, catalogProd);

    if (item && typeof item === "object" && Number.isFinite(unitPrice) && unitPrice >= 0) {
        item.price = unitPrice;
        item.qty = qty;
        if (catalogProd) {
            if (catalogProd.title) item.title = sanitizePlainText(catalogProd.title, 180);
            if (catalogProd.merchant) item.merchant = sanitizePlainText(catalogProd.merchant, 100);
        }
    }

    if (catalogProd && typeof getCartItemLineTotal === "function") {
        try {
            const normalizedForHelper = {
                ...item,
                qty,
                price: unitPrice,
                title: catalogProd.title || item.title,
                merchant: catalogProd.merchant || item.merchant
            };
            const val = Number(getCartItemLineTotal(normalizedForHelper));
            if (Number.isFinite(val) && val >= 0) return val;
        } catch (_) {}
    }

    const total = Number((qty * unitPrice).toFixed(2));
    return Number.isFinite(total) && total >= 0 ? total : 0;
}

function normalizeStoredCartItem(rawItem) {
    if (!rawItem || rawItem.id === undefined || rawItem.id === null) return null;
    const catalogProd = resolveAuthoritativeCatalogItem(rawItem);
    const qty = clampSafeQty(rawItem.qty);
    const selectedSize = sanitizePlainText(rawItem.selectedSize, 80);
    const selectedColor = sanitizePlainText(rawItem.selectedColor, 80);
    const note = sanitizePlainText(rawItem.note, MAX_NOTE_LENGTH);
    const img = sanitizeImageSrcSafe(normalizeImageSafe(rawItem.img || catalogProd?.img || ""));
    const unitPrice = computeAuthoritativeUnitPrice(
        { ...rawItem, qty, selectedSize, selectedColor },
        catalogProd
    );

    return {
        id: catalogProd ? catalogProd.id : rawItem.id,
        cartKey: buildCartItemKey(catalogProd ? catalogProd.id : rawItem.id, selectedSize, selectedColor, img),
        title: sanitizePlainText(catalogProd?.title || rawItem.title || "منتج", 180),
        price: unitPrice,
        img,
        merchant: sanitizePlainText(catalogProd?.merchant || rawItem.merchant || "متجر كارامل", 100),
        qty,
        selectedSize,
        selectedColor,
        note
    };
}

function extractImageFileNameFromSrc(src) {
    if (!src) return "";
    const clean = String(src).split("?")[0].split("#")[0];
    const parts = clean.split("/");
    return decodeURIComponent(parts[parts.length - 1] || "").trim();
}

function buildOrderAppsScriptPayload(orderData, statusLabel, cancelReason = "لا يوجد") {
    const fmtPrice = formatPriceSafe;
    const safeItems = Array.isArray(orderData?.items) ? orderData.items : [];
    const totalPieces = safeItems.reduce((sum, it) => sum + clampSafeQty(it.qty), 0);
    const totalAmount = safeItems.reduce((sum, it) => sum + computeSafeItemLineTotal(it), 0);

    const merchants = Array.from(
        new Set(safeItems.map(it => sanitizePlainText(it.merchant, 100)).filter(Boolean))
    );
    const merchantName = merchants.length ? merchants.join("، ") : "متجر كارامل";

    const imageNames = Array.from(
        new Set(
            safeItems.flatMap(it => {
                const list = Array.isArray(it.images) && it.images.length ? it.images : [it.img];
                return list.map(extractImageFileNameFromSrc).filter(Boolean);
            })
        )
    );
    const imageNamesText = imageNames.length ? imageNames.join("، ") : "لا توجد صور";

    const itemsRowsHtml = safeItems.length
        ? safeItems.map((it, idx) => {
            const qty = clampSafeQty(it.qty);
            const lineTotal = computeSafeItemLineTotal(it);
            const extras = [
                it.merchant ? `التاجر: ${sanitizePlainText(it.merchant, 100)}` : "",
                it.selectedSize ? `المقاس/الخيار: ${sanitizePlainText(it.selectedSize, 80)}` : "",
                it.selectedColor ? `اللون: ${sanitizePlainText(it.selectedColor, 80)}` : "",
                it.note ? `ملاحظة: ${sanitizePlainText(it.note, MAX_NOTE_LENGTH)}` : ""
            ].filter(Boolean).join(" | ");
            return `<div style="margin-bottom:6px;">${idx + 1}. <strong>${escapeHtmlText(sanitizePlainText(it.title || "منتج", 180))}</strong> × ${qty} (${escapeHtmlText(fmtPrice(lineTotal))} جنيه)${extras ? `<br><span style="font-size:12px;color:#4b5563;">[${escapeHtmlText(extras)}]</span>` : ""}</div>`;
        }).join("")
        : "<p>غير محدد</p>";

    const itemsPlainText = safeItems.length
        ? safeItems.map((it, idx) => {
            const qty = clampSafeQty(it.qty);
            const lineTotal = computeSafeItemLineTotal(it);
            const extras = [
                it.merchant ? `التاجر: ${sanitizePlainText(it.merchant, 100)}` : "",
                it.selectedSize ? `المقاس/الخيار: ${sanitizePlainText(it.selectedSize, 80)}` : "",
                it.selectedColor ? `اللون: ${sanitizePlainText(it.selectedColor, 80)}` : "",
                it.note ? `ملاحظة: ${sanitizePlainText(it.note, MAX_NOTE_LENGTH)}` : ""
            ].filter(Boolean).join(" | ");
            return `${idx + 1}. ${sanitizePlainText(it.title || "منتج", 180)} × ${qty} (${fmtPrice(lineTotal)} جنيه)${extras ? ` [${extras}]` : ""}`;
        }).join("\n")
        : "غير محدد";

    const addressCombined = [
        sanitizePlainText(orderData?.customerAddress, 300),
        orderData?.locationUrl ? `الموقع: ${sanitizePlainText(orderData.locationUrl, 300)}` : ""
    ].filter(Boolean).join(" — ");

    const safeStatus = sanitizePlainText(statusLabel || "طلب جديد", 60);
    const safeOrderId = sanitizePlainText(orderData?.orderId, 40);
    const safeCustomerName = sanitizePlainText(orderData?.customerName, 120);
    const safeCustomerPhone = sanitizePlainText(orderData?.customerPhone, 30);
    const safeAddress = addressCombined || "غير محدد";
    const safeTotalPrice = `${fmtPrice(totalAmount)} جنيه (${totalPieces} قطعة)`;
    const safeCancelReason = sanitizePlainText(cancelReason || "لا يوجد", 250);

    const formattedOrderHtml = `<div dir="rtl" style="text-align: right; font-family: Arial, Tahoma, sans-serif; line-height: 1.7; color: #1f2937;">
  <p><strong>الحالة:</strong> ${escapeHtmlText(safeStatus)}</p>
  <p><strong>رقم الطلب:</strong> ${escapeHtmlText(safeOrderId)}</p>
  <p><strong>التاجر:</strong> ${escapeHtmlText(merchantName)}</p>

  <hr style="border: 0; border-top: 1px solid #e5e7eb; margin: 12px 0;">

  <p><strong>بيانات العميل:</strong></p>
  <p>الاسم: ${escapeHtmlText(safeCustomerName)}</p>
  <p>الهاتف: ${escapeHtmlText(safeCustomerPhone)}</p>
  <p>العنوان: ${escapeHtmlText(safeAddress)}</p>

  <hr style="border: 0; border-top: 1px solid #e5e7eb; margin: 12px 0;">

  <p><strong>المنتجات:</strong></p>
  <div>${itemsRowsHtml}</div>

  <hr style="border: 0; border-top: 1px solid #e5e7eb; margin: 12px 0;">

  <p><strong>أسماء الصور:</strong> ${escapeHtmlText(imageNamesText)}</p>
  <p><strong>الإجمالي:</strong> ${escapeHtmlText(safeTotalPrice)}</p>
  <p><strong>سبب الإلغاء:</strong> ${escapeHtmlText(safeCancelReason)}</p>
</div>`;

    return {
        to_email: (GOOGLE_APPS_SCRIPT_ORDER_CONFIG.toEmail || "caramelstore030@gmail.com").trim(),
        order_status: safeStatus,
        order_id: safeOrderId,
        merchant_name: merchantName,
        customer_name: safeCustomerName,
        customer_phone: safeCustomerPhone,
        shipping_address: safeAddress,
        order_items_text: itemsPlainText,
        order_items_html: itemsRowsHtml,
        image_names: imageNamesText,
        total_amount_numeric: totalAmount,
        total_pieces_numeric: totalPieces,
        total_price: safeTotalPrice,
        cancel_reason: safeCancelReason,
        order_html: formattedOrderHtml
    };
}

function sendOrderNotificationEmail(orderData, statusLabel, cancelReason = "لا يوجد") {
    const endpoint = String(GOOGLE_APPS_SCRIPT_ORDER_CONFIG.webAppUrl || "").trim();
    if (!orderData || !endpoint || typeof fetch !== "function") {
        return Promise.resolve({ ok: false, error: "missing_apps_script_web_app_url" });
    }

    const payload = buildOrderAppsScriptPayload(orderData, statusLabel, cancelReason);
    const timeoutMs = Math.max(4000, Number(GOOGLE_APPS_SCRIPT_ORDER_CONFIG.timeoutMs) || 12000);
    const controller = typeof AbortController !== "undefined" ? new AbortController() : null;
    const timerId = controller ? setTimeout(() => controller.abort(), timeoutMs) : null;

    return fetch(endpoint, {
        method: "POST",
        headers: {
            "Content-Type": "text/plain;charset=utf-8"
        },
        body: JSON.stringify(payload),
        signal: controller ? controller.signal : undefined
    })
        .then(async (res) => {
            if (!res.ok) {
                throw new Error(`apps_script_http_${res.status}`);
            }
            let parsed = null;
            try {
                const txt = await res.text();
                parsed = txt ? JSON.parse(txt) : null;
            } catch (_) {}

            if (parsed && parsed.ok === false) {
                throw new Error(String(parsed.error || "apps_script_failed"));
            }
            return { ok: true, response: parsed || { status: res.status } };
        })
        .catch((err) => {
            const detailedErr = err?.name === "AbortError"
                ? "apps_script_timeout"
                : (err?.message || (typeof err === "string" ? err : JSON.stringify(err)) || "apps_script_error");
            console.error("[Apps Script Email Error]:", err, "Details:", detailedErr);
            return { ok: false, error: String(detailedErr) };
        })
        .finally(() => {
            if (timerId) clearTimeout(timerId);
        });
}

function getSyncedCart() {
    const winCart = readGlobalState("cart", null);
    if (Array.isArray(winCart) && winCart !== cart) {
        cart = winCart;
    }
    return cart;
}

function setSyncedCart(nextCart) {
    cart = Array.isArray(nextCart) ? nextCart : [];
    writeGlobalState("cart", cart);
    return cart;
}

function getSyncedActiveOrders() {
    const winOrders = readGlobalState("activeOrders", null);
    if (Array.isArray(winOrders)) {
        if (winOrders !== activeOrders) {
            activeOrders = winOrders;
        }
        return activeOrders;
    }
    if (!Array.isArray(activeOrders)) {
        activeOrders = [];
    }
    writeGlobalState("activeOrders", activeOrders);
    return activeOrders;
}

function setSyncedActiveOrders(nextOrders) {
    activeOrders = Array.isArray(nextOrders) ? nextOrders : [];
    writeGlobalState("activeOrders", activeOrders);
    return activeOrders;
}

function getSyncedReceivedOrders() {
    const winReceived = readGlobalState("receivedOrders", null);
    if (Array.isArray(winReceived)) {
        if (winReceived !== receivedOrders) {
            receivedOrders = winReceived;
        }
        return receivedOrders;
    }
    if (!Array.isArray(receivedOrders)) {
        receivedOrders = [];
    }
    writeGlobalState("receivedOrders", receivedOrders);
    return receivedOrders;
}

function setSyncedReceivedOrders(nextOrders) {
    receivedOrders = Array.isArray(nextOrders) ? nextOrders : [];
    writeGlobalState("receivedOrders", receivedOrders);
    return receivedOrders;
}

function syncOrdersBadgesCount() {
    const activeCount = getSyncedActiveOrders().length;
    const receivedCount = getSyncedReceivedOrders().length;

    const activeBadge = document.getElementById("activeOrdersCountBadge");
    const pendingChip = document.getElementById("pendingOrdersPageChip");
    const receivedBadge = document.getElementById("receivedOrdersCountBadge");
    const receivedChip = document.getElementById("receivedOrdersPageChip");

    if (activeBadge) activeBadge.textContent = String(activeCount);
    if (pendingChip) pendingChip.textContent = `${activeCount} طلب`;
    if (receivedBadge) receivedBadge.textContent = String(receivedCount);
    if (receivedChip) receivedChip.textContent = `${receivedCount} طلب`;
}

function escapeHtmlText(val) {
    return String(val ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
}

function isValidProductId(val) {
    return val !== undefined && val !== null && String(val).trim() !== "";
}

function escapeAttrSafe(val) {
    if (typeof escapeHtmlAttr === "function") return escapeHtmlAttr(val);
    return String(val ?? "")
        .replace(/&/g, "&amp;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;");
}

function normalizeWhatsAppPhone(rawPhone) {
    let digits = String(rawPhone || "").replace(/\D/g, "");
    if (!digits) return "";
    if (digits.startsWith("00")) digits = digits.slice(2);
    if (digits.startsWith("0") && digits.length === 11) {
        digits = "20" + digits.slice(1);
    }
    return digits;
}

function isValidEgyptianOrIntlPhone(rawPhone) {
    const digits = String(rawPhone || "").replace(/\D/g, "");
    if (!digits) return false;
    if (/^01[0125]\d{8}$/.test(digits)) return true;
    if (/^201[0125]\d{8}$/.test(digits)) return true;
    if (/^00201[0125]\d{8}$/.test(digits)) return true;
    return digits.length >= 10 && digits.length <= 15 && !/^(\d)\1+$/.test(digits);
}

if (typeof getSafeWhatsAppNumber !== "function") {
    function getSafeWhatsAppNumber() {
        if (typeof resolveDefaultWhatsAppNumber === "function") {
            const resolved = normalizeWhatsAppPhone(resolveDefaultWhatsAppNumber());
            if (resolved) return resolved;
        }
        if (typeof WHATSAPP_NUMBER === "string" && WHATSAPP_NUMBER.trim()) {
            const normalized = normalizeWhatsAppPhone(WHATSAPP_NUMBER);
            if (normalized) return normalized;
        }
        return "201055436305";
    }
}

function getOwnerWhatsAppTargetNumber() {
    const configured = normalizeWhatsAppPhone(OWNER_WHATSAPP_NUMBER);
    return configured || "201055436305";
}

function openWhatsAppUrlDirect(url) {
    if (!url) return;
    if (typeof launchWhatsAppTarget === "function") {
        launchWhatsAppTarget(url);
        return;
    }
    try {
        const opened = window.open(url, "_blank", "noopener,noreferrer");
        if (opened && !opened.closed) {
            try { opened.focus(); } catch (e) {}
            return;
        }
    } catch (e) {}
    try {
        window.location.href = url;
    } catch (e) {}
}

if (typeof safeLaunchWhatsApp !== "function") {
    function safeLaunchWhatsApp(url) {
        if (!url) return;
        if (url.includes("wa.me/") || url.includes("api.whatsapp.com")) {
            openWhatsAppUrlDirect(url);
            return;
        }
        if (typeof launchWhatsAppTarget === "function") {
            try {
                launchWhatsAppTarget(url);
                return;
            } catch (e) {}
        }
        openWhatsAppUrlDirect(url);
    }
}

function loadCartFromStorage() {
    try {
        const savedCart = localStorage.getItem(CART_STORAGE_KEY_SAFE);
        if (!savedCart) return [];
        const parsed = JSON.parse(savedCart);
        if (!Array.isArray(parsed)) return [];
        return parsed
            .map(normalizeStoredCartItem)
            .filter(Boolean);
    } catch (e) { return []; }
}

function revalidateCartAgainstCatalog() {
    const currentCart = getSyncedCart();
    if (!Array.isArray(currentCart) || !currentCart.length) return false;
    let changed = false;
    const normalized = currentCart.map((item) => {
        const nextItem = normalizeStoredCartItem(item);
        if (!nextItem) {
            changed = true;
            return null;
        }
        if (
            nextItem.price !== item.price ||
            nextItem.qty !== item.qty ||
            nextItem.title !== item.title ||
            nextItem.merchant !== item.merchant
        ) {
            changed = true;
        }
        return nextItem;
    }).filter(Boolean);

    if (changed) {
        setSyncedCart(normalized);
        saveCart();
    }
    return changed;
}

function loadActiveOrdersFromStorage() {
    try {
        const raw = localStorage.getItem(ACTIVE_ORDERS_STORAGE_KEY_SAFE);
        if (!raw) return [];
        const parsed = JSON.parse(raw);
        return Array.isArray(parsed) ? parsed.filter(o => o && o.orderId) : [];
    } catch (e) { return []; }
}

function saveActiveOrders() {
    const current = getSyncedActiveOrders();
    try {
        localStorage.setItem(ACTIVE_ORDERS_STORAGE_KEY_SAFE, JSON.stringify(current));
    } catch (e) {}
    writeGlobalState("activeOrders", current);
    syncOrdersBadgesCount();
}

function loadReceivedOrdersFromStorage() {
    try {
        const raw = localStorage.getItem(RECEIVED_ORDERS_STORAGE_KEY_SAFE);
        if (!raw) return [];
        const parsed = JSON.parse(raw);
        return Array.isArray(parsed) ? parsed.filter(o => o && o.orderId) : [];
    } catch (e) { return []; }
}

function saveReceivedOrders() {
    const current = getSyncedReceivedOrders();
    try {
        localStorage.setItem(RECEIVED_ORDERS_STORAGE_KEY_SAFE, JSON.stringify(current));
    } catch (e) {}
    writeGlobalState("receivedOrders", current);
    syncOrdersBadgesCount();
}

setSyncedCart(loadCartFromStorage());
setSyncedActiveOrders(loadActiveOrdersFromStorage());
setSyncedReceivedOrders(loadReceivedOrdersFromStorage());

function clearCartStateCompletely() {
    setSyncedCart([]);
    try {
        localStorage.removeItem(CART_STORAGE_KEY_SAFE);
        localStorage.setItem(CART_STORAGE_KEY_SAFE, "[]");
    } catch (e) {}

    try {
        const extraKeys = ["caramel_cart", "cart", "caramel_cart_items"];
        extraKeys.forEach(k => {
            if (k !== CART_STORAGE_KEY_SAFE && localStorage.getItem(k) !== null) {
                localStorage.setItem(k, "[]");
            }
        });
    } catch (e) {}

    writeGlobalState("cart", cart);
    if (typeof bumpCatalogStateVersion === "function") {
        try { bumpCatalogStateVersion(); } catch (e) {}
    }
}

function saveCart() {
    const current = getSyncedCart();
    try {
        localStorage.setItem(CART_STORAGE_KEY_SAFE, JSON.stringify(current));
    } catch (e) {}
    writeGlobalState("cart", current);
    if (typeof bumpCatalogStateVersion === "function") {
        try { bumpCatalogStateVersion(); } catch (e) {}
    }
}

function buildCartItemKey(id, selectedSize = "", selectedColor = "", img = "") {
    const normImg = normalizeImageSafe(img);
    return `${id}__${selectedSize || ""}__${selectedColor || ""}__${normImg}`;
}

function syncMyDataButtonBadge() {
    const btn = document.getElementById("myDataTopBtn");
    if (!btn) return;
    try {
        const raw = localStorage.getItem(CUSTOMER_PROFILE_KEY_SAFE);
        const prof = raw ? JSON.parse(raw) : null;
        const hasSaved = Boolean(prof && (prof.name || prof.phone));
        btn.classList.toggle("has-data", hasSaved);
    } catch (e) {}
}

function toggleProfileEditorPanel(forceOpen = null) {
    const panel = document.getElementById("myDataEditorPanel");
    const btn = document.getElementById("myDataTopBtn");
    if (!panel) return;
    const shouldOpen = typeof forceOpen === "boolean" ? forceOpen : panel.classList.contains("is-hidden");
    panel.classList.toggle("is-hidden", !shouldOpen);
    if (btn) btn.classList.toggle("active", shouldOpen);
}

function saveCustomerProfileInputs(name, phone, address = "") {
    try {
        localStorage.setItem(CUSTOMER_PROFILE_KEY_SAFE, JSON.stringify({
            name: sanitizePlainText(name, 120),
            phone: sanitizePlainText(phone, 30),
            address: sanitizePlainText(address, 300)
        }));
    } catch (e) {}
    syncMyDataButtonBadge();
}

function saveCustomerProfileFromPanel() {
    const nameInput = document.getElementById("checkoutCustomerName");
    const phoneInput = document.getElementById("checkoutCustomerPhone");
    const addrInput = document.getElementById("checkoutCustomerAddress");
    const nameVal = sanitizePlainText(nameInput?.value, 120);
    const phoneVal = sanitizePlainText(phoneInput?.value, 30);
    const addrVal = sanitizePlainText(addrInput?.value, 300);

    if (!nameVal && !phoneVal) {
        showSafeToast("اكتب الاسم أو رقم التواصل أولاً");
        return;
    }

    if (phoneVal && !isValidEgyptianOrIntlPhone(phoneVal)) {
        showSafeToast("برجاء إدخال رقم هاتف صحيح");
        phoneInput?.focus();
        return;
    }

    saveCustomerProfileInputs(nameVal, phoneVal, addrVal);
    syncMyDataButtonBadge();
    toggleProfileEditorPanel(false);
    showSafeToast("تم حفظ بياناتك بنجاح ✓");
}

function loadCustomerProfileToInputs() {
    try {
        const raw = localStorage.getItem(CUSTOMER_PROFILE_KEY_SAFE);
        if (!raw) {
            syncMyDataButtonBadge();
            return;
        }
        const prof = JSON.parse(raw);
        const nameEl = document.getElementById("checkoutCustomerName");
        const phoneEl = document.getElementById("checkoutCustomerPhone");
        const addrEl = document.getElementById("checkoutCustomerAddress");
        if (nameEl && prof.name && !nameEl.value) nameEl.value = sanitizePlainText(prof.name, 120);
        if (phoneEl && prof.phone && !phoneEl.value) phoneEl.value = sanitizePlainText(prof.phone, 30);
        if (addrEl && prof.address && !addrEl.value) addrEl.value = sanitizePlainText(prof.address, 300);
    } catch (e) {}
    syncMyDataButtonBadge();
}

function syncCartTabFooterVisibility() {
    const curTab = readGlobalState("activeCartOrdersTab", "cart");
    const isCartTab = curTab === "cart";
    const totalRow = document.getElementById("currentCartTotalRow");
    const checkoutActions = document.getElementById("currentCartCheckoutActions");
    const quickOrdersActions = document.getElementById("ordersTabQuickActions");
    const cartBody = document.getElementById("cartDrawerPagesContainer");

    if (totalRow) totalRow.classList.toggle("is-hidden", !isCartTab);
    if (checkoutActions) checkoutActions.classList.toggle("is-hidden", !isCartTab);
    if (quickOrdersActions) quickOrdersActions.classList.toggle("is-hidden", isCartTab);
    if (cartBody) cartBody.scrollTop = 0;
}

function switchCartOrdersTab(tabName) {
    let nextTab = "cart";
    if (tabName === "received") nextTab = "received";
    else if (tabName === "pending" || tabName === "active") nextTab = "pending";
    writeGlobalState("activeCartOrdersTab", nextTab);

    const cartBtn = document.getElementById("tabBtnCurrentCart");
    const pendingBtn = document.getElementById("tabBtnPendingOrders");
    const receivedBtn = document.getElementById("tabBtnReceivedOrders");
    const currentCartSec = document.getElementById("currentCartSection");
    const pendingSec = document.getElementById("activeOrdersSection");
    const receivedSec = document.getElementById("receivedOrdersSection");

    if (cartBtn) cartBtn.classList.toggle("active", nextTab === "cart");
    if (pendingBtn) pendingBtn.classList.toggle("active", nextTab === "pending");
    if (receivedBtn) receivedBtn.classList.toggle("active", nextTab === "received");

    if (currentCartSec) currentCartSec.classList.toggle("is-hidden", nextTab !== "cart");
    if (pendingSec) pendingSec.classList.toggle("is-hidden", nextTab !== "pending");
    if (receivedSec) receivedSec.classList.toggle("is-hidden", nextTab !== "received");

    try { renderActiveOrdersSection(); } catch (e) { console.error(e); }
    try { renderReceivedOrdersSection(); } catch (e) { console.error(e); }

    if (nextTab === "pending") {
        retryUnsyncedActiveOrders({ silent: true });
    }

    syncCartTabFooterVisibility();
}

function toggleOrderAccordion(orderId) {
    const key = String(orderId || "");
    if (!key) return;
    if (expandedOrderIds.has(key)) expandedOrderIds.delete(key);
    else expandedOrderIds.add(key);

    const detailsEl = document.getElementById(`orderDetails_${key}`);
    const triggerBtn = document.querySelector(`[data-order-toggle="${escapeAttrSafe(key)}"]`);
    if (detailsEl) {
        detailsEl.classList.toggle("is-collapsed", !expandedOrderIds.has(key));
    }
    if (triggerBtn) {
        triggerBtn.setAttribute("aria-expanded", String(expandedOrderIds.has(key)));
    }
}

function markOrderAsReceived(orderId) {
    const key = String(orderId || "");
    if (!key) return;

    const currentActive = [...getSyncedActiveOrders()];
    const idx = currentActive.findIndex(o => String(o.orderId) === key);
    if (idx === -1) {
        showSafeToast("لم يتم العثور على الطلب");
        return;
    }

    const [moved] = currentActive.splice(idx, 1);
    const receivedAtText = new Date().toLocaleString("ar-EG", {
        hour: "2-digit",
        minute: "2-digit",
        day: "numeric",
        month: "short"
    });

    const receivedOrder = {
        ...moved,
        stage: "received",
        receivedAtText,
        updatedAtText: receivedAtText
    };

    const currentReceived = [...getSyncedReceivedOrders()];
    currentReceived.unshift(receivedOrder);

    setSyncedActiveOrders(currentActive);
    setSyncedReceivedOrders(currentReceived);
    saveActiveOrders();
    saveReceivedOrders();
    expandedOrderIds.delete(key);

    renderActiveOrdersSection();
    renderReceivedOrdersSection();
    switchCartOrdersTab("received");
    showSafeToast(`تم نقل الطلب ${key} إلى المستلمة ✓`);
}

function executeCancelActiveOrder(orderId, cancelReason = "") {
    const key = String(orderId || "");
    if (!key) return;

    const currentActive = [...getSyncedActiveOrders()];
    const idx = currentActive.findIndex(o => String(o.orderId) === key);
    if (idx === -1) {
        showSafeToast("لم يتم العثور على الطلب");
        return;
    }

    const [cancelledOrder] = currentActive.splice(idx, 1);
    setSyncedActiveOrders(currentActive);
    saveActiveOrders();
    expandedOrderIds.delete(key);
    renderActiveOrdersSection();

    if (!cancelledOrder.emailSent) {
        showSafeToast(`تم إلغاء الطلب ${key} محلياً (لم يكن قد أُرسل عبر الإيميل بعد)`);
        return;
    }

    const reasonText = sanitizePlainText(cancelReason, 250) || "إلغاء من العميل";
    showSafeToast(`تم إلغاء الطلب ${key} — جاري إرسال الإشعار عبر الإيميل...`);

    sendOrderNotificationEmail(cancelledOrder, "إلغاء طلب", reasonText)
        .then((res) => {
            if (res && res.ok) {
                showSafeToast(`تم إرسال إشعار إلغاء الطلب ${key} عبر الإيميل ✓`);
            } else {
                showSafeToast(`تم إلغاء الطلب ${key} محلياً`);
            }
        })
        .catch(() => {
            showSafeToast(`تم إلغاء الطلب ${key} محلياً`);
        });
}

function openCancelOrderReasonModal(orderId) {
    const key = String(orderId || "");
    if (!key || typeof document === "undefined") {
        executeCancelActiveOrder(key, "");
        return;
    }

    const existing = document.getElementById("caramelCancelOrderModal");
    if (existing) existing.remove();

    const backdrop = document.createElement("div");
    backdrop.id = "caramelCancelOrderModal";
    backdrop.style.cssText = `
        position: fixed; inset: 0; z-index: 99999;
        background: rgba(15, 23, 42, 0.58); backdrop-filter: blur(3px);
        display: flex; align-items: center; justify-content: center; padding: 16px;
    `;

    backdrop.innerHTML = `
        <div style="width:100%;max-width:380px;background:#fff;color:#0f172a;border-radius:18px;padding:18px;box-shadow:0 20px 50px rgba(0,0,0,.25);direction:rtl;">
            <div style="font-size:15px;font-weight:800;margin-bottom:6px;">إلغاء الطلب #${escapeHtmlText(key)}</div>
            <div style="font-size:12.5px;color:#475569;margin-bottom:12px;">هل أنت متأكد من إلغاء هذا الطلب؟ يمكنك إضافة سبب الإلغاء (اختياري):</div>
            <input id="caramelCancelReasonInput" type="text" maxlength="250" placeholder="سبب الإلغاء (اختياري)..." style="width:100%;box-sizing:border-box;padding:10px 12px;border-radius:11px;border:1px solid #cbd5e1;font-size:13px;margin-bottom:14px;outline:none;">
            <div style="display:flex;gap:8px;justify-content:flex-end;">
                <button type="button" id="caramelCancelDismissBtn" style="padding:8px 14px;border-radius:10px;border:1px solid #cbd5e1;background:#f8fafc;color:#334155;font-weight:700;font-size:12.5px;cursor:pointer;">تراجع</button>
                <button type="button" id="caramelCancelConfirmBtn" style="padding:8px 14px;border-radius:10px;border:none;background:#ef4444;color:#fff;font-weight:700;font-size:12.5px;cursor:pointer;">تأكيد الإلغاء</button>
            </div>
        </div>
    `;

    document.body.appendChild(backdrop);
    const inputEl = document.getElementById("caramelCancelReasonInput");
    const dismissBtn = document.getElementById("caramelCancelDismissBtn");
    const confirmBtn = document.getElementById("caramelCancelConfirmBtn");

    const closeModal = () => {
        if (backdrop && backdrop.parentNode) backdrop.parentNode.removeChild(backdrop);
    };

    dismissBtn?.addEventListener("click", closeModal);
    backdrop.addEventListener("click", (e) => {
        if (e.target === backdrop) closeModal();
    });
    confirmBtn?.addEventListener("click", () => {
        const reasonVal = sanitizePlainText(inputEl?.value, 250);
        closeModal();
        executeCancelActiveOrder(key, reasonVal);
    });
    inputEl?.addEventListener("keydown", (e) => {
        if (e.key === "Enter") {
            e.preventDefault();
            const reasonVal = sanitizePlainText(inputEl?.value, 250);
            closeModal();
            executeCancelActiveOrder(key, reasonVal);
        } else if (e.key === "Escape") {
            closeModal();
        }
    });

    setTimeout(() => inputEl?.focus(), 30);
}

function cancelActiveOrder(orderId) {
    const key = String(orderId || "");
    if (!key) return;
    if (typeof document !== "undefined" && document.body) {
        openCancelOrderReasonModal(key);
    } else {
        executeCancelActiveOrder(key, "");
    }
}

function renderActiveOrdersSection() {
    const orders = getSyncedActiveOrders();
    syncOrdersBadgesCount();

    const container =
        document.getElementById("activeOrdersContainer") ||
        document.getElementById("activeOrdersList");
    if (!container) return;

    const fmtPrice = formatPriceSafe;

    if (!orders.length) {
        container.innerHTML = `
            <div class="orders-empty caramel-modern-empty">
                <div class="caramel-modern-empty-icon">${UI_ICONS.box}</div>
                <div class="caramel-modern-empty-title">لا توجد طلبات قيد التنفيذ</div>
                <div class="caramel-modern-empty-sub">عند تأكيد طلبك سيظهر هنا برقم الطلب ويمكنك فتح تفاصيله أو متابعة موعد وصوله.</div>
            </div>
        `;
        return;
    }

    container.innerHTML = orders.map((order) => {
        const orderIdStr = String(order.orderId);
        const isExpanded = expandedOrderIds.has(orderIdStr);
        const items = Array.isArray(order.items) ? order.items : [];
        const totalPieces = items.reduce((s, it) => s + clampSafeQty(it.qty), 0);
        const totalAmount = items.reduce((s, it) => s + computeSafeItemLineTotal(it), 0);
        const isSyncing = syncingOrderIds.has(orderIdStr);

        const emailOk = Boolean(order.emailSent);
        const statusDotClass = emailOk ? "is-synced" : "is-unsynced";
        const statusDotTitle = emailOk
            ? "تم إرسال الطلب عبر الإيميل"
            : "لم يصل الطلب بعد — اضغط لإعادة الإرسال";
        const statusDotHtml = `<span class="caramel-order-status-dot ${statusDotClass}" title="${statusDotTitle}" aria-label="${statusDotTitle}"></span>`;

        let syncBadgeHtml = "";
        if (isSyncing) {
            syncBadgeHtml = `<span class="caramel-sync-pill syncing"><span class="caramel-spin">${UI_ICONS.sync}</span> جاري الإرسال...</span>`;
        } else if (emailOk) {
            syncBadgeHtml = `<span class="caramel-sync-pill synced">${UI_ICONS.checkCircle} وصل عبر الإيميل</span>`;
        } else {
            syncBadgeHtml = `<span class="caramel-sync-pill pending">${UI_ICONS.clock} لم يصل بعد</span>`;
        }

        const itemsHtml = items.map(it => {
            const qty = clampSafeQty(it.qty);
            const lineTotal = computeSafeItemLineTotal(it);
            const metaParts = [
                it.selectedSize ? `مقاس/خيار: ${it.selectedSize}` : "",
                it.selectedColor ? `لون: ${it.selectedColor}` : "",
                it.note ? `ملاحظة: ${it.note}` : ""
            ].filter(Boolean).join(" • ");

            return `
                <div class="order-item-row" style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px;padding:7px 0;border-bottom:1px dashed rgba(148,163,184,.22);">
                    <div>
                        <div style="font-size:12.5px;font-weight:700;">${escapeHtmlText(it.title)} <span>× ${qty}</span></div>
                        ${metaParts ? `<div style="font-size:11px;opacity:.76;margin-top:2px;">${escapeHtmlText(metaParts)}</div>` : ""}
                    </div>
                    <strong style="font-size:12.5px;white-space:nowrap;">${fmtPrice(lineTotal)} جنيه</strong>
                </div>
            `;
        }).join("");

        const retryBtnHtml = !emailOk
            ? `<button type="button" class="caramel-action-pill-btn" onclick="retrySingleOrderSync('${escapeAttrSafe(orderIdStr)}')">
                <span class="${isSyncing ? "caramel-spin" : ""}">${UI_ICONS.sync}</span>
                <span>${isSyncing ? "جاري الإرسال..." : "إعادة إرسال الإيميل"}</span>
               </button>`
            : "";

        return `
            <div class="order-card caramel-cart-card" data-order-id="${escapeAttrSafe(orderIdStr)}">
                <button type="button" class="caramel-order-accordion-btn" data-order-toggle="${escapeAttrSafe(orderIdStr)}" aria-expanded="${String(isExpanded)}" onclick="toggleOrderAccordion('${escapeAttrSafe(orderIdStr)}')">
                    <div>
                        <div style="display:flex;align-items:center;gap:7px;flex-wrap:wrap;">
                            ${statusDotHtml}
                            <strong style="font-size:14.5px;">طلب #${escapeHtmlText(orderIdStr)}</strong>
                            <span style="padding:2px 8px;border-radius:999px;font-size:10.5px;font-weight:700;background:rgba(245,158,11,.18);color:#d97706;">قيد التنفيذ</span>
                            ${syncBadgeHtml}
                        </div>
                        <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;font-size:11.5px;opacity:.8;margin-top:4px;">
                            <span>${escapeHtmlText(order.createdAtText || "")}</span>
                            <span>•</span>
                            <span>${totalPieces} قطعة</span>
                            <span>•</span>
                            <strong style="color:#d97706;">${fmtPrice(totalAmount)} جنيه</strong>
                        </div>
                    </div>
                    <span class="caramel-order-chevron">${UI_ICONS.chevronDown}</span>
                </button>

                <div class="caramel-order-details-collapse ${isExpanded ? "" : "is-collapsed"}" id="orderDetails_${escapeAttrSafe(orderIdStr)}">
                    <div class="order-customer-info" style="font-size:12px;line-height:1.7;margin-bottom:8px;padding:8px 10px;border-radius:10px;background:rgba(148,163,184,.1);">
                        <div style="display:flex;align-items:center;gap:6px;">${UI_ICONS.user} <span>الاسم:</span> <strong>${escapeHtmlText(order.customerName || "")}</strong></div>
                        <div style="display:flex;align-items:center;gap:6px;">${UI_ICONS.phone} <span>الهاتف:</span> <strong>${escapeHtmlText(order.customerPhone || "")}</strong></div>
                        ${order.customerAddress ? `<div>العنوان: ${escapeHtmlText(order.customerAddress)}</div>` : ""}
                    </div>

                    <div class="order-items-box" style="margin-bottom:8px;">${itemsHtml}</div>

                    <div style="display:flex;justify-content:space-between;align-items:center;font-size:12.5px;padding-top:2px;">
                        <span>الإجمالي الكلي:</span>
                        <strong style="color:#d97706;font-size:13.5px;">${fmtPrice(totalAmount)} جنيه</strong>
                    </div>
                </div>

                <div class="caramel-order-actions-bar">
                    <button type="button" class="caramel-action-pill-btn wa-track" onclick="sendOrderToWhatsAppById('${escapeAttrSafe(orderIdStr)}')">
                        ${UI_ICONS.whatsapp}
                        <span>اعرف وقت وصول طلبك</span>
                    </button>
                    <button type="button" class="caramel-action-pill-btn receive-btn" onclick="markOrderAsReceived('${escapeAttrSafe(orderIdStr)}')">
                        ${UI_ICONS.packageCheck}
                        <span>استلام الطلب</span>
                    </button>
                    <button type="button" class="caramel-action-pill-btn cancel-order-btn" onclick="cancelActiveOrder('${escapeAttrSafe(orderIdStr)}')">
                        ${UI_ICONS.cancelOrder}
                        <span>إلغاء الطلب</span>
                    </button>
                    ${retryBtnHtml}
                </div>
            </div>
        `;
    }).join("");
}

function renderReceivedOrdersSection() {
    const orders = getSyncedReceivedOrders();
    syncOrdersBadgesCount();

    const container =
        document.getElementById("receivedOrdersContainer") ||
        document.getElementById("receivedOrdersList");
    if (!container) return;

    const fmtPrice = formatPriceSafe;

    if (!orders.length) {
        container.innerHTML = `
            <div class="orders-empty caramel-modern-empty">
                <div class="caramel-modern-empty-icon">${UI_ICONS.checkCircle}</div>
                <div class="caramel-modern-empty-title">لا توجد طلبات مستلمة بعد</div>
                <div class="caramel-modern-empty-sub">الطلبات التي تؤكد استلامها ستظهر هنا في سجل المستلمة.</div>
            </div>
        `;
        return;
    }

    container.innerHTML = orders.map(order => {
        const items = Array.isArray(order.items) ? order.items : [];
        const totalPieces = items.reduce((s, it) => s + clampSafeQty(it.qty), 0);
        const totalAmount = items.reduce((s, it) => s + computeSafeItemLineTotal(it), 0);
        return `
            <div class="order-card received caramel-cart-card">
                <div class="order-card-header" style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:6px;flex-wrap:wrap;">
                    <strong>طلب #${escapeHtmlText(order.orderId)}</strong>
                    <span class="caramel-sync-pill synced">${UI_ICONS.checkCircle} مستلم (${escapeHtmlText(order.receivedAtText || order.createdAtText || "مكتمل")})</span>
                </div>
                <div style="display:flex;justify-content:space-between;align-items:center;font-size:12.5px;">
                    <span>${totalPieces} قطعة</span>
                    <strong>${fmtPrice(totalAmount)} جنيه</strong>
                </div>
            </div>
        `;
    }).join("");
}

function addToCart(product, clickedBtnId = null, sourceBtnEl = null, qtyToAdd = 1, selectedSize = "", selectedColor = "", note = "", customImg = "") {
    if (!product || !isValidProductId(product.id)) return;
    const catalogProd = resolveAuthoritativeCatalogItem(product) || product;
    if (typeof trackProductInterest === "function") trackProductInterest(catalogProd, 3, true);

    const currentCart = getSyncedCart();
    const addQty = clampSafeQty(qtyToAdd);
    const cleanSize = sanitizePlainText(selectedSize, 80);
    const cleanColor = sanitizePlainText(selectedColor, 80);
    const cleanNote = sanitizePlainText(note, MAX_NOTE_LENGTH);

    const chosenImg = sanitizeImageSrcSafe(normalizeImageSafe(customImg || catalogProd.img));

    const itemKey = buildCartItemKey(catalogProd.id, cleanSize, cleanColor, chosenImg);
    const existingItem = currentCart.find(item =>
        (item.cartKey || buildCartItemKey(item.id, item.selectedSize, item.selectedColor, item.img)) === itemKey &&
        sanitizePlainText(item.note, MAX_NOTE_LENGTH) === cleanNote
    );

    if (existingItem) {
        existingItem.qty = clampSafeQty((Number(existingItem.qty) || 1) + addQty);
        existingItem.price = computeAuthoritativeUnitPrice(existingItem, catalogProd);
        if (chosenImg) existingItem.img = chosenImg;
    } else {
        const draftItem = {
            id: catalogProd.id,
            cartKey: itemKey,
            title: sanitizePlainText(catalogProd.title || "منتج", 180),
            price: 0,
            img: chosenImg,
            merchant: sanitizePlainText(catalogProd.merchant || "متجر كارامل", 100),
            qty: addQty,
            selectedSize: cleanSize,
            selectedColor: cleanColor,
            note: cleanNote
        };
        draftItem.price = computeAuthoritativeUnitPrice(draftItem, catalogProd);
        currentCart.push(draftItem);
    }

    setSyncedCart(currentCart);
    saveCart();
    updateCartUI();

    const btn = sourceBtnEl || (clickedBtnId ? document.getElementById(clickedBtnId) : null) || document.getElementById(`btn-${catalogProd.id}`);
    if (btn) {
        btn.innerHTML = renderCartAddButtonContent(true);
        btn.classList.add("added");
        setTimeout(() => {
            if (typeof syncAddToCartButtonsWithState === "function") syncAddToCartButtonsWithState();
            else {
                btn.innerHTML = renderCartAddButtonContent(false);
                btn.classList.remove("added");
            }
        }, 1200);
    }

    showSafeToast(`تمت إضافة "${catalogProd.title}" إلى السلة ✓`);
}

function updateItemQuantity(index, delta) {
    const currentCart = getSyncedCart();
    if (!currentCart[index]) return;
    const nextQty = (Number(currentCart[index].qty) || 1) + delta;
    if (nextQty <= 0) {
        removeFromCart(index);
        return;
    }
    currentCart[index].qty = clampSafeQty(nextQty);
    currentCart[index].price = computeAuthoritativeUnitPrice(currentCart[index]);
    setSyncedCart(currentCart);
    saveCart();
    updateCartUI();
}

function updateCartItemOption(index, kind, value) {
    const currentCart = getSyncedCart();
    if (!currentCart[index]) return;
    if (kind === "size") currentCart[index].selectedSize = sanitizePlainText(value, 80);
    else if (kind === "color") currentCart[index].selectedColor = sanitizePlainText(value, 80);
    else if (kind === "note") currentCart[index].note = sanitizePlainText(value, MAX_NOTE_LENGTH);
    currentCart[index].price = computeAuthoritativeUnitPrice(currentCart[index]);
    setSyncedCart(currentCart);
    saveCart();
    updateCartUI();
}

function removeFromCart(index) {
    const currentCart = getSyncedCart();
    if (!currentCart[index]) return;
    currentCart.splice(index, 1);
    setSyncedCart(currentCart);
    saveCart();
    updateCartUI();
}

function clearCart() {
    const currentCart = getSyncedCart();
    if (!currentCart.length) return;
    clearCartStateCompletely();
    updateCartUI();
    showSafeToast("تم إفراغ السلة");
}

function updateCartUI() {
    revalidateCartAgainstCatalog();
    const currentCart = getSyncedCart();
    const cartItemsContainer = document.getElementById("cartItemsContainer");
    const cartTotalPrice = document.getElementById("cartTotalPrice");
    const bottomBadge = document.getElementById("bottomCartBadge");
    const cartCountChip = document.getElementById("cartCountChip");
    const cartSummaryMeta = document.getElementById("cartSummaryMeta");

    let totalQty = 0;
    let totalAmount = 0;
    const uniqueMerchants = new Set();

    currentCart.forEach(item => {
        const qty = clampSafeQty(item.qty);
        totalQty += qty;
        totalAmount += computeSafeItemLineTotal(item);
        if (item.merchant) uniqueMerchants.add(item.merchant);
    });

    const fmtPrice = formatPriceSafe;

    if (bottomBadge) {
        bottomBadge.textContent = String(totalQty);
        bottomBadge.classList.toggle("visible", totalQty > 0);
    }
    if (cartCountChip) cartCountChip.textContent = `${totalQty} منتج`;
    if (cartSummaryMeta) {
        cartSummaryMeta.textContent = totalQty > 0
            ? `إجمالي القطع: ${totalQty} • عدد التجار: ${uniqueMerchants.size || 1}`
            : "لا توجد منتجات في السلة";
    }
    if (cartTotalPrice) cartTotalPrice.textContent = `${fmtPrice(totalAmount)} جنيه`;

    if (cartItemsContainer) {
        if (!currentCart.length) {
            cartItemsContainer.innerHTML = `
                <div class="cart-empty caramel-modern-empty">
                    <div class="caramel-modern-empty-icon">${UI_ICONS.bagEmpty}</div>
                    <div class="caramel-modern-empty-title">سلتك فارغة حالياً</div>
                    <div class="caramel-modern-empty-sub">أضف منتجاتك المفضلة من المتجر لتظهر هنا وتتمكن من تأكيد طلبك بسهولة.</div>
                </div>
            `;
        } else {
            const prods = readGlobalState("PRODUCTS", []);
            cartItemsContainer.innerHTML = currentCart.map((item, idx) => {
                const qty = clampSafeQty(item.qty);
                const lineTotal = computeSafeItemLineTotal(item);
                const prod = prods.find(p => String(p.id) === String(item.id));
                const variantCfg = (prod && typeof getProductVariantConfig === "function") ? getProductVariantConfig(prod) : null;
                const safeItemImg = sanitizeImageSrcSafe(normalizeImageSafe(item.img || prod?.img || ""));
                const isItemSoldOut = typeof isProductImageSoldOut === "function"
                    ? isProductImageSoldOut(prod, safeItemImg)
                    : false;

                let sizeHtml = "";
                if (variantCfg && Array.isArray(variantCfg.sizes) && variantCfg.sizes.length) {
                    const resolveLbl = typeof resolveSizeOptionLabel === "function" ? resolveSizeOptionLabel : (s => String(s));
                    const sizeHeading = variantCfg.sizeHeading || (typeof resolveProductOptionHeading === "function" ? resolveProductOptionHeading(prod) : "المقاس / النوع");
                    sizeHtml = `
                        <select class="cart-option-select" aria-label="${escapeAttrSafe(sizeHeading)}" onchange="updateCartItemOption(${idx}, 'size', this.value)">
                            ${variantCfg.sizes.map(sz => {
                                const lbl = resolveLbl(sz);
                                return `<option value="${escapeAttrSafe(lbl)}" ${item.selectedSize === lbl ? "selected" : ""}>${escapeAttrSafe(sizeHeading)}: ${escapeHtmlText(lbl)}</option>`;
                            }).join("")}
                        </select>
                    `;
                } else if (item.selectedSize) {
                    sizeHtml = `<span class="cart-item-sub">الخيار: ${escapeHtmlText(item.selectedSize)}</span>`;
                }

                let colorHtml = "";
                if (variantCfg && Array.isArray(variantCfg.colors) && variantCfg.colors.length) {
                    const colorHeading = variantCfg.colorHeading || (typeof resolveProductColorHeading === "function" ? resolveProductColorHeading(prod) : "اللون");
                    colorHtml = `
                        <select class="cart-option-select" aria-label="${escapeAttrSafe(colorHeading)}" onchange="updateCartItemOption(${idx}, 'color', this.value)">
                            ${variantCfg.colors.map(col => `<option value="${escapeAttrSafe(col)}" ${item.selectedColor === col ? "selected" : ""}>${escapeAttrSafe(colorHeading)}: ${escapeHtmlText(col)}</option>`).join("")}
                        </select>
                    `;
                } else if (item.selectedColor) {
                    colorHtml = `<span class="cart-item-sub">اللون: ${escapeHtmlText(item.selectedColor)}</span>`;
                }

                return `
                    <div class="cart-item caramel-cart-card ${isItemSoldOut ? "is-product-soldout" : ""}">
                        <div class="cart-item-top">
                            <span class="media-soldout-wrap ${isItemSoldOut ? "is-soldout" : ""}">
                                <img class="caramel-item-img" src="${escapeAttrSafe(safeItemImg)}" alt="${escapeAttrSafe(item.title)}" onerror="handleProductImageError(this, '${escapeAttrSafe(item.id)}')">
                                ${isItemSoldOut ? `<span class="soldout-badge-overlay">نفدت الكمية</span>` : ""}
                            </span>
                            <div class="cart-item-info">
                                <div class="cart-item-title">${escapeHtmlText(item.title)}</div>
                                <div class="cart-item-sub">التاجر: ${escapeHtmlText(item.merchant || "متجر كارامل")}${isItemSoldOut ? " • نفدت الكمية" : ""}</div>
                                <div class="cart-item-price">${fmtPrice(lineTotal)} جنيه</div>
                            </div>
                            <div class="qty-controls caramel-qty-group">
                                <button type="button" class="qty-btn caramel-icon-btn" onclick="updateItemQuantity(${idx}, -1)" aria-label="تقليل الكمية">${UI_ICONS.minus}</button>
                                <span class="qty-val">${qty}</span>
                                <button type="button" class="qty-btn caramel-icon-btn" onclick="updateItemQuantity(${idx}, 1)" aria-label="زيادة الكمية">${UI_ICONS.plus}</button>
                                <button type="button" class="remove-item-btn caramel-icon-btn danger" onclick="removeFromCart(${idx})" aria-label="حذف المنتج">${UI_ICONS.trash}</button>
                            </div>
                        </div>
                        ${(sizeHtml || colorHtml) ? `<div class="cart-item-options">${sizeHtml}${colorHtml}</div>` : ""}
                        <div class="caramel-note-wrap">
                            <span class="caramel-note-icon">${UI_ICONS.note}</span>
                            <input type="text" class="cart-item-note-input caramel-note-input-modern" maxlength="${MAX_NOTE_LENGTH}" placeholder="ملاحظة خاصة بهذا المنتج (اختياري)..." value="${escapeAttrSafe(item.note || "")}" onchange="updateCartItemOption(${idx}, 'note', this.value)">
                        </div>
                    </div>
                `;
            }).join("");
        }
    }

    try { renderActiveOrdersSection(); } catch (e) { console.error(e); }
    try { renderReceivedOrdersSection(); } catch (e) { console.error(e); }
    syncCartTabFooterVisibility();
    if (typeof syncAddToCartButtonsWithState === "function") syncAddToCartButtonsWithState();
}

function getValidatedCheckoutDetails() {
    const currentCart = getSyncedCart();
    if (!currentCart.length) {
        showSafeToast("السلة فارغة — أضف منتجات أولاً");
        return null;
    }

    const nameInput = document.getElementById("checkoutCustomerName");
    const phoneInput = document.getElementById("checkoutCustomerPhone");
    const addrInput = document.getElementById("checkoutCustomerAddress");

    let customerName = sanitizePlainText(nameInput?.value, 120);
    let customerPhone = sanitizePlainText(phoneInput?.value, 30);
    let customerAddress = sanitizePlainText(addrInput?.value, 300);

    try {
        const raw = localStorage.getItem(CUSTOMER_PROFILE_KEY_SAFE);
        if (raw) {
            const prof = JSON.parse(raw);
            if (!customerName && prof.name) {
                customerName = sanitizePlainText(prof.name, 120);
                if (nameInput) nameInput.value = customerName;
            }
            if (!customerPhone && prof.phone) {
                customerPhone = sanitizePlainText(prof.phone, 30);
                if (phoneInput) phoneInput.value = customerPhone;
            }
            if (!customerAddress && prof.address) {
                customerAddress = sanitizePlainText(prof.address, 300);
                if (addrInput) addrInput.value = customerAddress;
            }
        }
    } catch (e) {}

    if (!customerName) {
        toggleProfileEditorPanel(true);
        showSafeToast("من فضلك اكتب اسمك أولاً");
        nameInput?.focus();
        return null;
    }
    if (!customerPhone) {
        toggleProfileEditorPanel(true);
        showSafeToast("من فضلك اكتب رقم الهاتف للتواصل");
        phoneInput?.focus();
        return null;
    }
    if (!isValidEgyptianOrIntlPhone(customerPhone)) {
        toggleProfileEditorPanel(true);
        showSafeToast("من فضلك اكتب رقم هاتف صحيح (مثال: 01012345678)");
        phoneInput?.focus();
        return null;
    }

    saveCustomerProfileInputs(customerName, customerPhone, customerAddress);

    const locState = readGlobalState("customerLocationState", null);
    const locationUrl = (locState && locState.lat && locState.lng)
        ? `https://maps.google.com/?q=${encodeURIComponent(locState.lat)},${encodeURIComponent(locState.lng)}`
        : "";

    const fmtPrice = formatPriceSafe;
    const orderId = generateSafeOrderId();

    const sanitizedItems = currentCart.map(item => {
        const catalogProd = resolveAuthoritativeCatalogItem(item);
        const qty = clampSafeQty(item.qty);
        const unitPrice = computeAuthoritativeUnitPrice(item, catalogProd);
        const safeImg = sanitizeImageSrcSafe(normalizeImageSafe(item.img || catalogProd?.img || ""));
        return {
            id: catalogProd ? catalogProd.id : item.id,
            title: sanitizePlainText(catalogProd?.title || item.title || "منتج", 180),
            price: unitPrice,
            qty,
            selectedSize: sanitizePlainText(item.selectedSize, 80),
            selectedColor: sanitizePlainText(item.selectedColor, 80),
            note: sanitizePlainText(item.note, MAX_NOTE_LENGTH),
            merchant: sanitizePlainText(catalogProd?.merchant || item.merchant || "متجر كارامل", 100),
            img: safeImg,
            images: safeImg ? [safeImg] : []
        };
    });

    const totalAmount = sanitizedItems.reduce((sum, it) => sum + computeSafeItemLineTotal(it), 0);
    const totalPieces = sanitizedItems.reduce((sum, it) => sum + clampSafeQty(it.qty), 0);

    const lines = sanitizedItems.map((item, idx) => {
        const qty = clampSafeQty(item.qty);
        const lineTotal = computeSafeItemLineTotal(item);
        const extras = [
            item.merchant ? `التاجر: ${item.merchant}` : "",
            item.selectedSize ? `المقاس/النوع: ${item.selectedSize}` : "",
            item.selectedColor ? `اللون: ${item.selectedColor}` : "",
            item.note ? `ملاحظة: ${item.note}` : ""
        ].filter(Boolean).join(" | ");
        return `${idx + 1}. ${item.title} × ${qty} (${fmtPrice(lineTotal)} جنيه)${extras ? ` [${extras}]` : ""}`;
    });

    const msgParts = [
        "مرحباً متجر كارامل، أود تأكيد الطلب التالي:",
        `رقم الطلب: ${orderId}`,
        `الاسم: ${customerName}`,
        `الهاتف: ${customerPhone}`,
        customerAddress ? `العنوان: ${customerAddress}` : "",
        locationUrl ? `الموقع الجغرافي: ${locationUrl}` : "",
        "--- المنتجات ---",
        ...lines,
        `إجمالي القطع: ${totalPieces}`,
        `الإجمالي الكلي: ${fmtPrice(totalAmount)} جنيه`
    ].filter(Boolean);

    const createdAtText = new Date().toLocaleString("ar-EG", {
        hour: "2-digit",
        minute: "2-digit",
        day: "numeric",
        month: "short"
    });

    return {
        orderId,
        customerName,
        customerPhone,
        customerAddress,
        locationUrl,
        items: sanitizedItems,
        totalAmount,
        totalPieces,
        createdAtText,
        messageText: msgParts.join("\n")
    };
}

function createOrderRecordFromDetails(details, options = {}) {
    const emailSent = Boolean(options.emailSent);
    return {
        orderId: details.orderId,
        stage: "active",
        emailSent,
        emailError: emailSent ? "" : sanitizePlainText(options.emailError || "لم يتم الإرسال بعد", 200),
        customerName: details.customerName,
        customerPhone: details.customerPhone,
        customerAddress: details.customerAddress,
        locationUrl: details.locationUrl,
        items: details.items,
        totalAmount: details.totalAmount,
        totalPieces: details.totalPieces,
        createdAtText: details.createdAtText,
        messageText: details.messageText
    };
}

function appendOrderToActiveOrders(orderRecord) {
    if (!orderRecord || !orderRecord.orderId) return;
    const current = [...getSyncedActiveOrders()];
    const existingIdx = current.findIndex(o => String(o.orderId) === String(orderRecord.orderId));
    if (existingIdx >= 0) {
        current[existingIdx] = { ...current[existingIdx], ...orderRecord };
    } else {
        current.unshift(orderRecord);
    }
    setSyncedActiveOrders(current);
    saveActiveOrders();
    expandedOrderIds.add(String(orderRecord.orderId));
}

function updateOrderEmailStatus(orderId, sent, errMsg = "") {
    const key = String(orderId || "");
    if (!key) return false;

    let updated = false;
    const currentActive = [...getSyncedActiveOrders()];
    const activeIdx = currentActive.findIndex(o => String(o.orderId) === key);
    if (activeIdx >= 0) {
        currentActive[activeIdx] = {
            ...currentActive[activeIdx],
            emailSent: Boolean(sent),
            emailError: sent ? "" : sanitizePlainText(errMsg || "تعذر الإرسال", 200),
            emailSyncedAt: sent ? new Date().toISOString() : currentActive[activeIdx].emailSyncedAt
        };
        setSyncedActiveOrders(currentActive);
        saveActiveOrders();
        updated = true;
    }

    const currentReceived = [...getSyncedReceivedOrders()];
    const recIdx = currentReceived.findIndex(o => String(o.orderId) === key);
    if (recIdx >= 0) {
        currentReceived[recIdx] = {
            ...currentReceived[recIdx],
            emailSent: Boolean(sent),
            emailError: sent ? "" : sanitizePlainText(errMsg || "تعذر الإرسال", 200)
        };
        setSyncedReceivedOrders(currentReceived);
        saveReceivedOrders();
        updated = true;
    }

    return updated;
}

function sendOrderToWhatsAppById(orderId) {
    const key = String(orderId || "");
    if (!key) return;
    const allOrders = [...getSyncedActiveOrders(), ...getSyncedReceivedOrders()];
    const order = allOrders.find(o => String(o.orderId) === key);
    if (!order) {
        showSafeToast("لم يتم العثور على بيانات الطلب");
        return;
    }

    const fmtPrice = formatPriceSafe;
    const items = Array.isArray(order.items) ? order.items : [];
    const totalPieces = items.reduce((s, it) => s + clampSafeQty(it.qty), 0);
    const totalAmount = items.reduce((s, it) => s + computeSafeItemLineTotal(it), 0);

    const lines = items.map((it, idx) => {
        const qty = clampSafeQty(it.qty);
        const lineTotal = computeSafeItemLineTotal(it);
        const extras = [
            it.merchant ? `التاجر: ${it.merchant}` : "",
            it.selectedSize ? `المقاس/النوع: ${it.selectedSize}` : "",
            it.selectedColor ? `اللون: ${it.selectedColor}` : "",
            it.note ? `ملاحظة: ${it.note}` : ""
        ].filter(Boolean).join(" | ");
        return `${idx + 1}. ${it.title} × ${qty} (${fmtPrice(lineTotal)} جنيه)${extras ? ` [${extras}]` : ""}`;
    });

    const msg = order.messageText || [
        "مرحباً متجر كارامل، أود الاستفسار عن موعد وصول طلبي:",
        `رقم الطلب: ${order.orderId}`,
        order.customerName ? `الاسم: ${order.customerName}` : "",
        order.customerPhone ? `الهاتف: ${order.customerPhone}` : "",
        order.customerAddress ? `العنوان: ${order.customerAddress}` : "",
        ...lines,
        `إجمالي القطع: ${totalPieces}`,
        `الإجمالي: ${fmtPrice(totalAmount)} جنيه`
    ].filter(Boolean).join("\n");

    const ownerPhone = getOwnerWhatsAppTargetNumber();
    const waUrl = `https://wa.me/${ownerPhone}?text=${encodeURIComponent(msg)}`;
    safeLaunchWhatsApp(waUrl);
}

function retrySingleOrderSync(orderId) {
    const key = String(orderId || "");
    if (!key || syncingOrderIds.has(key)) return;

    const allOrders = [...getSyncedActiveOrders(), ...getSyncedReceivedOrders()];
    const order = allOrders.find(o => String(o.orderId) === key);
    if (!order) return;

    syncingOrderIds.add(key);
    renderActiveOrdersSection();

    sendOrderNotificationEmail(order, "طلب جديد")
        .then((res) => {
            syncingOrderIds.delete(key);
            if (res && res.ok) {
                updateOrderEmailStatus(key, true, "");
                renderActiveOrdersSection();
                showSafeToast(`تم إرسال الطلب ${key} عبر الإيميل ✓`);
            } else {
                updateOrderEmailStatus(key, false, res?.error || "تعذر الإرسال");
                renderActiveOrdersSection();
                showSafeToast("تعذر الإرسال الآن — أعد المحاولة لاحقاً");
            }
        })
        .catch(() => {
            syncingOrderIds.delete(key);
            updateOrderEmailStatus(key, false, "خطأ في الاتصال");
            renderActiveOrdersSection();
            showSafeToast("تعذر الإرسال الآن — أعد المحاولة لاحقاً");
        });
}

function retryUnsyncedActiveOrders(opts = {}) {
    const silent = Boolean(opts && opts.silent);
    if (isSyncingPendingOrders) return Promise.resolve();

    const unsynced = getSyncedActiveOrders().filter(o => !o.emailSent && !syncingOrderIds.has(String(o.orderId)));
    if (!unsynced.length) return Promise.resolve();

    isSyncingPendingOrders = true;
    unsynced.forEach(o => syncingOrderIds.add(String(o.orderId)));
    renderActiveOrdersSection();

    let successCount = 0;

    return unsynced.reduce((chain, ord) => {
        return chain.then(() => sendOrderNotificationEmail(ord, "طلب جديد")).then((res) => {
            const k = String(ord.orderId);
            syncingOrderIds.delete(k);
            if (res && res.ok) {
                updateOrderEmailStatus(k, true, "");
                successCount += 1;
            } else {
                updateOrderEmailStatus(k, false, res?.error || "تعذر الإرسال");
            }
        }).catch(() => {
            const k = String(ord.orderId);
            syncingOrderIds.delete(k);
            updateOrderEmailStatus(k, false, "خطأ في الاتصال");
        });
    }, Promise.resolve()).finally(() => {
        isSyncingPendingOrders = false;
        renderActiveOrdersSection();
        if (!silent && successCount > 0) {
            showSafeToast(`تم إرسال ${successCount} طلب عبر الإيميل ✓`);
        }
    });
}

function checkoutViaWhatsApp() {
    if (isCheckoutSubmitting) return;

    try {
        const lastTs = Number(sessionStorage.getItem(ORDER_RATE_LIMIT_KEY) || 0);
        const nowTs = Date.now();
        if (lastTs && nowTs - lastTs < ORDER_COOLDOWN_MS) {
            const waitSec = Math.ceil((ORDER_COOLDOWN_MS - (nowTs - lastTs)) / 1000);
            showSafeToast(`برجاء الانتظار ${waitSec} ثانية قبل إرسال طلب جديد`);
            return;
        }
    } catch (_) {}

    const details = getValidatedCheckoutDetails();
    if (!details) return;

    isCheckoutSubmitting = true;
    try { sessionStorage.setItem(ORDER_RATE_LIMIT_KEY, String(Date.now())); } catch (_) {}

    const orderRecord = createOrderRecordFromDetails(details, { emailSent: false, emailError: "جاري الإرسال..." });
    appendOrderToActiveOrders(orderRecord);

    clearCartStateCompletely();
    updateCartUI();
    switchCartOrdersTab("pending");
    showSafeToast(`تم تسجيل الطلب ${details.orderId} — جاري الإرسال عبر الإيميل...`);

    const finishCheckout = () => {
        isCheckoutSubmitting = false;
    };

    sendOrderNotificationEmail(orderRecord, "طلب جديد")
        .then((emailRes) => {
            if (emailRes && emailRes.ok) {
                updateOrderEmailStatus(details.orderId, true, "");
                renderActiveOrdersSection();
                showSafeToast(`تم إرسال الطلب ${details.orderId} عبر الإيميل بنجاح ✓`);
            } else {
                updateOrderEmailStatus(details.orderId, false, emailRes?.error || "تعذر الإرسال عبر الإيميل");
                renderActiveOrdersSection();
                showSafeToast(`تم حفظ الطلب ${details.orderId} — لم يصل الإيميل بعد، اضغط لإعادة الإرسال`);
            }
        })
        .catch(() => {
            updateOrderEmailStatus(details.orderId, false, "خطأ في الاتصال");
            renderActiveOrdersSection();
            showSafeToast(`تم حفظ الطلب ${details.orderId} — لم يصل الإيميل بعد، اضغط لإعادة الإرسال`);
        })
        .finally(finishCheckout);
}

function copyOrderSummaryText() {
    const currentCart = getSyncedCart();
    if (!currentCart.length) {
        showSafeToast("السلة فارغة");
        return;
    }
    const fmtPrice = formatPriceSafe;
    let total = 0;
    const lines = currentCart.map((item, idx) => {
        const qty = clampSafeQty(item.qty);
        const lineTotal = computeSafeItemLineTotal(item);
        total += lineTotal;
        const extras = [
            item.merchant ? `التاجر: ${item.merchant}` : "",
            item.selectedSize ? `المقاس/النوع: ${item.selectedSize}` : "",
            item.selectedColor ? `اللون: ${item.selectedColor}` : "",
            item.note ? `ملاحظة: ${item.note}` : ""
        ].filter(Boolean).join(" | ");
        return `${idx + 1}. ${item.title} × ${qty} = ${fmtPrice(lineTotal)} جنيه${extras ? ` (${extras})` : ""}`;
    });
    const text = `ملخص طلب متجر كارامل:\n${lines.join("\n")}\nالإجمالي: ${fmtPrice(total)} جنيه`;

    if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(() => showSafeToast("تم نسخ ملخص الطلب ✓")).catch(() => fallbackCopyText(text));
    } else {
        fallbackCopyText(text);
    }
}

function fallbackCopyText(text) {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    try {
        document.execCommand("copy");
        showSafeToast("تم نسخ ملخص الطلب ✓");
    } catch (e) {
        showSafeToast("تعذر النسخ تلقائياً");
    }
    document.body.removeChild(ta);
}

function openDirectWhatsAppOrder() {
    const currentCart = getSyncedCart();
    const fmtPrice = formatPriceSafe;
    const ownerPhone = getOwnerWhatsAppTargetNumber();

    if (!currentCart.length) {
        const url = `https://wa.me/${ownerPhone}?text=${encodeURIComponent("مرحباً متجر كارامل، أود الاستفسار عن المنتجات والطلبات.")}`;
        safeLaunchWhatsApp(url);
        return;
    }

    let total = 0;
    const lines = currentCart.map((item, idx) => {
        const qty = clampSafeQty(item.qty);
        const lineTotal = computeSafeItemLineTotal(item);
        total += lineTotal;
        const extras = [
            item.merchant ? `التاجر: ${item.merchant}` : "",
            item.selectedSize ? `المقاس/النوع: ${item.selectedSize}` : "",
            item.selectedColor ? `اللون: ${item.selectedColor}` : "",
            item.note ? `ملاحظة: ${item.note}` : ""
        ].filter(Boolean).join(" | ");
        return `${idx + 1}. ${item.title} × ${qty} (${fmtPrice(lineTotal)} جنيه)${extras ? ` [${extras}]` : ""}`;
    });

    const msg = [
        "مرحباً متجر كارامل، أود التواصل بخصوص المنتجات التالية:",
        ...lines,
        `الإجمالي: ${fmtPrice(total)} جنيه`
    ].join("\n");

    const url = `https://wa.me/${ownerPhone}?text=${encodeURIComponent(msg)}`;
    safeLaunchWhatsApp(url);
}

function shareProductLink(productId, event = null) {
    if (event) { event.preventDefault(); event.stopPropagation(); }
    const prods = readGlobalState("PRODUCTS", []);
    const prod = prods.find(p => String(p.id) === String(productId));
    const shareUrl = new URL(window.location.href);
    shareUrl.searchParams.set("product", String(productId));
    const finalUrl = shareUrl.toString();
    const shareTitle = prod ? `${prod.title} | متجر كارامل` : "منتج من متجر كارامل";

    if (navigator.share) {
        navigator.share({ title: shareTitle, text: prod ? `${prod.title} - ${formatPriceSafe(prod.priceLabel || prod.price)} جنيه` : shareTitle, url: finalUrl }).catch(() => {});
        return;
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(finalUrl).then(() => showSafeToast("تم نسخ رابط المنتج ✓")).catch(() => fallbackCopyText(finalUrl));
    } else {
        fallbackCopyText(finalUrl);
    }
}

function requestNotificationPermission() {
    if (!("Notification" in window)) {
        showSafeToast("متصفحك لا يدعم إشعارات الويب المباشرة");
        return;
    }
    if (Notification.permission === "granted") {
        showSafeToast("الإشعارات مفعلة بالفعل ✓");
        if (typeof markFloatingPushPillSubscribed === "function") markFloatingPushPillSubscribed();
        return;
    }
    Notification.requestPermission().then(perm => {
        if (perm === "granted") {
            showSafeToast("تم تفعيل الإشعارات بنجاح ✓");
            if (typeof markFloatingPushPillSubscribed === "function") markFloatingPushPillSubscribed();
            try {
                new Notification("متجر كارامل", { body: "تم تفعيل إشعارات العروض والمنتجات الجديدة!" });
            } catch (e) {}
        } else {
            showSafeToast("لم يتم تفعيل الإشعارات");
        }
    }).catch(() => showSafeToast("تعذر طلب إذن الإشعارات"));
}

function initOneSignalPush() {
    if (window.__oneSignalInitDone) return;
    window.__oneSignalInitDone = true;
    try {
        if (typeof Notification !== "undefined" && Notification.permission === "granted") {
            if (typeof markFloatingPushPillSubscribed === "function") markFloatingPushPillSubscribed();
        }
    } catch (e) {}
}

let autoSyncTimerId = null;
let isAutoSyncInProgress = false;

async function syncProductsFromJsonAuto(options = {}) {
    const silent = Boolean(options && options.silent);
    if (isAutoSyncInProgress) return false;
    if (typeof loadMerchantProductsFromJson !== "function") return false;

    const currentProds = readGlobalState("PRODUCTS", []);
    const isInitialEmpty = !Array.isArray(currentProds) || currentProds.length === 0;

    isAutoSyncInProgress = true;
    try {
        const result = await loadMerchantProductsFromJson({
            forceRefresh: true,
            silent: true,
            skipRender: false
        });
        const merged = Boolean(result && (result.mergedCount > 0 || result.changed));
        if (merged) {
            revalidateCartAgainstCatalog();
            if (typeof renderProducts === "function") renderProducts();
            if (typeof renderDualSpotlights === "function") renderDualSpotlights();
            if (typeof updateCartUI === "function") updateCartUI();
            if (!silent && !isInitialEmpty) {
                showSafeToast("تم تحديث المنتجات تلقائياً ✓");
            }
        }
        return merged;
    } catch (e) {
        return false;
    } finally {
        isAutoSyncInProgress = false;
    }
}

function startAutomaticProductUpdates(intervalMs = 60000) {
    if (autoSyncTimerId) {
        clearInterval(autoSyncTimerId);
        autoSyncTimerId = null;
    }

    syncProductsFromJsonAuto({ silent: true });
    retryUnsyncedActiveOrders({ silent: true });

    autoSyncTimerId = setInterval(() => {
        if (typeof document !== "undefined" && document.visibilityState === "hidden") return;
        syncProductsFromJsonAuto({ silent: true });
        retryUnsyncedActiveOrders({ silent: true });
    }, Math.max(15000, Number(intervalMs) || 60000));

    if (typeof window !== "undefined" && !window.__caramelAutoSyncListenersBound) {
        window.__caramelAutoSyncListenersBound = true;
        document.addEventListener("visibilitychange", () => {
            if (document.visibilityState === "visible") {
                syncProductsFromJsonAuto({ silent: true });
                retryUnsyncedActiveOrders({ silent: true });
            }
        });
        window.addEventListener("online", () => {
            syncProductsFromJsonAuto({ silent: true });
            retryUnsyncedActiveOrders({ silent: true });
        });
    }
}

function initPricingAndOrdersModule() {
    setSyncedCart(loadCartFromStorage());
    setSyncedActiveOrders(loadActiveOrdersFromStorage());
    setSyncedReceivedOrders(loadReceivedOrdersFromStorage());

    loadCustomerProfileToInputs();
    updateCartUI();
    startAutomaticProductUpdates(60000);
}

if (typeof window !== "undefined") {
    window.syncOrdersBadgesCount = syncOrdersBadgesCount;
    window.renderActiveOrdersSection = renderActiveOrdersSection;
    window.renderReceivedOrdersSection = renderReceivedOrdersSection;
    window.switchCartOrdersTab = switchCartOrdersTab;
    window.toggleOrderAccordion = toggleOrderAccordion;
    window.markOrderAsReceived = markOrderAsReceived;
    window.cancelActiveOrder = cancelActiveOrder;
    window.sendOrderToWhatsAppById = sendOrderToWhatsAppById;
    window.retrySingleOrderSync = retrySingleOrderSync;
    window.retryUnsyncedActiveOrders = retryUnsyncedActiveOrders;
    window.checkoutViaWhatsApp = checkoutViaWhatsApp;
    window.copyOrderSummaryText = copyOrderSummaryText;
    window.openDirectWhatsAppOrder = openDirectWhatsAppOrder;
    window.syncProductsFromJsonAuto = syncProductsFromJsonAuto;
    window.startAutomaticProductUpdates = startAutomaticProductUpdates;

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", initPricingAndOrdersModule, { once: true });
    } else {
        initPricingAndOrdersModule();
    }
}
