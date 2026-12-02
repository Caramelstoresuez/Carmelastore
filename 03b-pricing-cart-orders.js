// ============================================================================
// 03b-pricing-cart-orders.js — PRICING, CART, ORDERS & CHECKOUT
// ============================================================================

// إرسال الطلبات تلقائياً إلى Google Sheets عند تأكيد الأوردر بدون فتح واتساب تلقائياً
const OWNER_WHATSAPP_NUMBER = "201055436305";
const DEFAULT_ORDERS_SHEET_WEBHOOK_URL = "https://script.google.com/macros/s/AKfycbys300J0BuGA3pM3QiQMy-UKx8ut8pA4bwgYCmes-fcTai_x_Atz3QLwDgOULjabS6M/exec";

const CART_STORAGE_KEY_SAFE = (typeof CART_STORAGE_KEY === "string" && CART_STORAGE_KEY.trim())
    ? CART_STORAGE_KEY.trim()
    : "caramel_cart_v1";
const ACTIVE_ORDERS_STORAGE_KEY_SAFE = (typeof ACTIVE_ORDERS_STORAGE_KEY === "string" && ACTIVE_ORDERS_STORAGE_KEY.trim())
    ? ACTIVE_ORDERS_STORAGE_KEY.trim()
    : "caramel_active_orders_v1";
const RECEIVED_ORDERS_STORAGE_KEY_SAFE = (typeof RECEIVED_ORDERS_STORAGE_KEY === "string" && RECEIVED_ORDERS_STORAGE_KEY.trim())
    ? RECEIVED_ORDERS_STORAGE_KEY.trim()
    : "caramel_received_orders_v1";
const CUSTOMER_PROFILE_KEY_SAFE = (typeof CUSTOMER_PROFILE_KEY === "string" && CUSTOMER_PROFILE_KEY.trim())
    ? CUSTOMER_PROFILE_KEY.trim()
    : "caramel_customer_profile_v1";

// حماية من الإرسال المتكرر السريع (Rate Limiting محلي)
const ORDER_RATE_LIMIT_KEY = "caramel_last_order_ts_v1";
const ORDER_COOLDOWN_MS = 8000;

let cart = [];
let activeOrders = [];
let receivedOrders = [];
let isCheckoutSubmitting = false;
let isSyncingPendingOrders = false;
const syncingOrderIds = new Set();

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
    try {
        console.log("[Caramel Toast]:", message);
    } catch (_) {}
}

function generateSafeOrderId() {
    try {
        if (typeof generateOrderNumber === "function") {
            const generated = generateOrderNumber();
            if (generated) return String(generated);
        }
    } catch (_) {}
    const rnd = Math.floor(1000 + Math.random() * 9000);
    return `ORD-${Date.now().toString().slice(-6)}-${rnd}`;
}

function computeSafeItemLineTotal(item) {
    const qty = Math.max(1, Number(item?.qty) || 1);
    const fallbackTotal = qty * (Number(item?.price) || 0);
    try {
        if (typeof getCartItemLineTotal === "function") {
            const val = Number(getCartItemLineTotal(item));
            if (Number.isFinite(val) && val >= 0) return val;
        }
    } catch (_) {}
    return Number.isFinite(fallbackTotal) ? fallbackTotal : 0;
}

// دوال توحيد المزامنة بين المتغيرات المحلية و window و localStorage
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
    if (configured === "201055436305") {
        return configured;
    }
    return "201055436305";
}

function getOrdersGoogleSheetsWebhookUrl() {
    if (DEFAULT_ORDERS_SHEET_WEBHOOK_URL && DEFAULT_ORDERS_SHEET_WEBHOOK_URL.trim()) {
        return DEFAULT_ORDERS_SHEET_WEBHOOK_URL.trim();
    }
    if (typeof resolveOrderWebhookUrl === "function") {
        const resolved = resolveOrderWebhookUrl();
        if (resolved) return String(resolved).trim();
    }
    if (typeof GOOGLE_SHEETS_ORDER_WEBHOOK_URL === "string" && GOOGLE_SHEETS_ORDER_WEBHOOK_URL.trim()) {
        return GOOGLE_SHEETS_ORDER_WEBHOOK_URL.trim();
    }
    if (typeof CARAMEL_BRAND_CONFIG === "object" && CARAMEL_BRAND_CONFIG?.orderWebhookUrl) {
        return String(CARAMEL_BRAND_CONFIG.orderWebhookUrl).trim();
    }
    return "";
}

function openWhatsAppUrlDirect(url) {
    if (!url) return;

    try {
        const opened = window.open(url, "_blank", "noopener,noreferrer");
        if (opened && !opened.closed) {
            try { opened.focus(); } catch (e) {}
            return;
        }
    } catch (e) {}

    try {
        const a = document.createElement("a");
        a.href = url;
        a.target = "_blank";
        a.rel = "noopener noreferrer";
        a.style.display = "none";
        document.body.appendChild(a);
        a.click();
        setTimeout(() => {
            if (a && a.parentNode) a.parentNode.removeChild(a);
        }, 250);
        return;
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
        return Array.isArray(parsed) ? parsed.filter(item => item && item.id !== undefined && item.id !== null) : [];
    } catch (e) { return []; }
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
    const normImg = typeof normalizeProductImageUrl === "function"
        ? normalizeProductImageUrl(img)
        : (img || "");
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
            name: String(name || "").trim(),
            phone: String(phone || "").trim(),
            address: String(address || "").trim()
        }));
    } catch (e) {}
    syncMyDataButtonBadge();
}

function saveCustomerProfileFromPanel() {
    const nameInput = document.getElementById("checkoutCustomerName");
    const phoneInput = document.getElementById("checkoutCustomerPhone");
    const addrInput = document.getElementById("checkoutCustomerAddress");
    const nameVal = (nameInput?.value || "").trim();
    const phoneVal = (phoneInput?.value || "").trim();
    const addrVal = (addrInput?.value || "").trim();

    if (!nameVal && !phoneVal) {
        showSafeToast("اكتب الاسم أو رقم التواصل أولاً");
        return;
    }

    saveCustomerProfileInputs(nameVal, phoneVal, addrVal);
    syncMyDataButtonBadge();
    toggleProfileEditorPanel(false);
    showSafeToast("تم حفظ بياناتك بنجاح");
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
        if (nameEl && prof.name && !nameEl.value) nameEl.value = prof.name;
        if (phoneEl && prof.phone && !phoneEl.value) phoneEl.value = prof.phone;
        if (addrEl && prof.address && !addrEl.value) addrEl.value = prof.address;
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

function renderActiveOrdersSection() {
    const orders = getSyncedActiveOrders();
    syncOrdersBadgesCount();

    const container =
        document.getElementById("activeOrdersContainer") ||
        document.getElementById("activeOrdersList");
    if (!container) return;

    const fmtPrice = typeof formatPriceNumber === "function"
        ? formatPriceNumber
        : (n => String(Number(n) || 0));

    if (!orders.length) {
        container.innerHTML = `<div class="orders-empty" style="padding:18px;text-align:center;opacity:.8;">لا توجد طلبات قيد التنفيذ حالياً.</div>`;
        return;
    }

    container.innerHTML = orders.map((order) => {
        const items = Array.isArray(order.items) ? order.items : [];
        const totalPieces = items.reduce((s, it) => s + (Math.max(1, Number(it.qty) || 1)), 0);
        const totalAmount = items.reduce((s, it) => s + computeSafeItemLineTotal(it), 0);
        const isSyncing = syncingOrderIds.has(String(order.orderId));
        const syncBadge = order.syncedToSheet
            ? "✓ تم الإرسال للجدول"
            : (isSyncing ? "🔄 جاري الإرسال للجدول..." : "⏳ بانتظار المزامنة");

        const itemsHtml = items.map(it => {
            const qty = Math.max(1, Number(it.qty) || 1);
            const lineTotal = computeSafeItemLineTotal(it);
            return `
                <div class="order-item-row" style="display:flex;justify-content:space-between;align-items:center;gap:8px;padding:6px 0;border-bottom:1px dashed rgba(255,255,255,.12);">
                    <span>${escapeAttrSafe(it.title)} × ${qty}</span>
                    <strong>${fmtPrice(lineTotal)} جنيه</strong>
                </div>
            `;
        }).join("");

        const retryBtnHtml = !order.syncedToSheet
            ? `<button type="button" class="btn-secondary" style="padding:6px 10px;border-radius:8px;cursor:pointer;" onclick="retrySingleOrderSync('${escapeAttrSafe(order.orderId)}')">${isSyncing ? "جاري الإرسال..." : "إعادة إرسال للجدول"}</button>`
            : "";

        return `
            <div class="order-card" data-order-id="${escapeAttrSafe(order.orderId)}" style="border:1px solid rgba(255,255,255,.14);border-radius:12px;padding:12px;margin-bottom:12px;background:rgba(255,255,255,.03);">
                <div class="order-card-header" style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px;margin-bottom:8px;">
                    <div>
                        <strong style="font-size:15px;">طلب #${escapeAttrSafe(order.orderId)}</strong>
                        <div class="order-meta" style="font-size:12px;opacity:.8;margin-top:2px;">${escapeAttrSafe(order.createdAtText || "")} • ${syncBadge}</div>
                    </div>
                    <span class="order-status-badge" style="padding:3px 9px;border-radius:999px;font-size:12px;background:rgba(217,119,6,.18);color:#f59e0b;">قيد التنفيذ</span>
                </div>
                <div class="order-customer-info" style="font-size:13px;line-height:1.6;margin-bottom:8px;padding:8px;border-radius:8px;background:rgba(0,0,0,.18);">
                    <div>الاسم: <strong>${escapeAttrSafe(order.customerName || "")}</strong></div>
                    <div>الهاتف: <strong>${escapeAttrSafe(order.customerPhone || "")}</strong></div>
                    ${order.customerAddress ? `<div>العنوان: ${escapeAttrSafe(order.customerAddress)}</div>` : ""}
                </div>
                <div class="order-items-box" style="margin-bottom:10px;">${itemsHtml}</div>
                <div class="order-card-footer" style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;padding-top:6px;">
                    <span>الإجمالي (${totalPieces} قطعة): <strong>${fmtPrice(totalAmount)} جنيه</strong></span>
                    <div style="display:flex;gap:6px;flex-wrap:wrap;">
                        ${retryBtnHtml}
                        <button type="button" class="btn-secondary" style="padding:6px 12px;border-radius:8px;cursor:pointer;" onclick="sendOrderToWhatsAppById('${escapeAttrSafe(order.orderId)}')">إرسال واتساب</button>
                    </div>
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

    const fmtPrice = typeof formatPriceNumber === "function"
        ? formatPriceNumber
        : (n => String(Number(n) || 0));

    if (!orders.length) {
        container.innerHTML = `<div class="orders-empty" style="padding:18px;text-align:center;opacity:.8;">لا توجد طلبات مستلمة بعد.</div>`;
        return;
    }

    container.innerHTML = orders.map(order => {
        const items = Array.isArray(order.items) ? order.items : [];
        const totalAmount = items.reduce((s, it) => s + computeSafeItemLineTotal(it), 0);
        return `
            <div class="order-card received" style="border:1px solid rgba(255,255,255,.14);border-radius:12px;padding:12px;margin-bottom:12px;background:rgba(255,255,255,.03);">
                <div class="order-card-header" style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:6px;">
                    <strong>طلب #${escapeAttrSafe(order.orderId)}</strong>
                    <span style="font-size:12px;opacity:.8;">${escapeAttrSafe(order.createdAtText || "")}</span>
                </div>
                <div>الإجمالي: <strong>${fmtPrice(totalAmount)} جنيه</strong></div>
            </div>
        `;
    }).join("");
}

function addToCart(product, clickedBtnId = null, sourceBtnEl = null, qtyToAdd = 1, selectedSize = "", selectedColor = "", note = "", customImg = "") {
    if (!product) return;
    if (typeof trackProductInterest === "function") trackProductInterest(product, 3, true);
    const currentCart = getSyncedCart();
    const addQty = Math.max(1, Number(qtyToAdd) || 1);
    const chosenImg = typeof normalizeProductImageUrl === "function"
        ? normalizeProductImageUrl(customImg || product.img)
        : (customImg || product.img || "");

    const unitPrice = typeof resolveEffectiveUnitPriceForQty === "function"
        ? resolveEffectiveUnitPriceForQty(product, selectedSize, addQty)
        : (Number(product.price) || 0);
    const itemKey = buildCartItemKey(product.id, selectedSize, selectedColor, chosenImg);
    const existingItem = currentCart.find(item => (item.cartKey || item.id) === itemKey && (item.note || "") === (note || ""));
    if (existingItem) {
        existingItem.qty = (Number(existingItem.qty) || 1) + addQty;
        existingItem.price = typeof resolveEffectiveUnitPriceForQty === "function"
            ? resolveEffectiveUnitPriceForQty(product, selectedSize, existingItem.qty, existingItem.price)
            : existingItem.price;
        if (chosenImg) existingItem.img = chosenImg;
    } else {
        currentCart.push({
            id: product.id,
            cartKey: itemKey,
            title: product.title,
            price: unitPrice,
            img: chosenImg,
            merchant: product.merchant || "متجر كارامل",
            qty: addQty,
            selectedSize: selectedSize || "",
            selectedColor: selectedColor || "",
            note: note || ""
        });
    }

    saveCart();
    updateCartUI();

    const btn = sourceBtnEl || (clickedBtnId ? document.getElementById(clickedBtnId) : null);
    if (btn) {
        const origText = btn.textContent;
        btn.textContent = "✓ تمت الإضافة";
        btn.classList.add("added");
        setTimeout(() => { btn.textContent = origText; btn.classList.remove("added"); }, 1100);
    }
    showSafeToast(`تمت إضافة "${product.title}" إلى السلة`);
}

function updateCartUI() {
    const currentCart = getSyncedCart();
    const prods = readGlobalState("PRODUCTS", []);
    const cartItemsContainer = document.getElementById("cartItemsContainer");
    const cartTotalAmount = document.getElementById("cartTotalAmount");
    const bottomCartCount = document.getElementById("bottomCartCount");
    const distinctCountEl = document.getElementById("cartDistinctCount");
    const totalPiecesEl = document.getElementById("cartTotalPieces");
    const currentCartBadge = document.getElementById("currentCartCountBadge");
    const currentCartChip = document.getElementById("currentCartPageChip");

    const distinctCount = currentCart.length;
    const totalPieces = currentCart.reduce((s, it) => s + (Math.max(1, Number(it.qty) || 1)), 0);
    const totalAmount = currentCart.reduce((s, it) => s + computeSafeItemLineTotal(it), 0);

    const fmtPrice = typeof formatPriceNumber === "function" ? formatPriceNumber : (n => String(Number(n) || 0));
    const normImg = typeof normalizeProductImageUrl === "function" ? normalizeProductImageUrl : (u => u || "");

    if (bottomCartCount) {
        bottomCartCount.textContent = String(totalPieces);
        bottomCartCount.classList.toggle("visible", totalPieces > 0);
    }
    if (currentCartBadge) currentCartBadge.textContent = String(totalPieces);
    if (currentCartChip) currentCartChip.textContent = `${totalPieces} قطعة`;
    if (distinctCountEl) distinctCountEl.textContent = String(distinctCount);
    if (totalPiecesEl) totalPiecesEl.textContent = String(totalPieces);
    if (cartTotalAmount) cartTotalAmount.textContent = `${fmtPrice(totalAmount)} جنيه`;

    if (cartItemsContainer) {
        if (currentCart.length === 0) {
            cartItemsContainer.innerHTML = `<div class="cart-empty">سلتك فارغة حالياً — أضف منتجات لبدء طلبك.</div>`;
        } else {
            cartItemsContainer.innerHTML = currentCart.map((item, index) => {
                const product = Array.isArray(prods) ? prods.find(p => p.id === item.id) : null;
                const variantCfg = typeof getProductVariantConfig === "function" ? getProductVariantConfig(product) : null;
                const safeQty = Math.max(1, Number(item.qty) || 1);
                const itemTotal = computeSafeItemLineTotal(item);
                const displayUnitPrice = Number((itemTotal / safeQty).toFixed(2));
                const safeImg = normImg(item.img);

                let sizeSelectHtml = "";
                if (variantCfg?.sizes?.length) {
                    const shortTag = variantCfg.shortTag || (typeof resolveCartOptionShortTag === "function" ? resolveCartOptionShortTag(product) : "المقاس");
                    const opts = variantCfg.sizes.map(sz => {
                        const lbl = typeof resolveSizeOptionLabel === "function" ? resolveSizeOptionLabel(sz) : String(sz);
                        return `<option value="${escapeAttrSafe(lbl)}" ${item.selectedSize === lbl ? "selected" : ""}>${escapeAttrSafe(lbl)}</option>`;
                    }).join("");
                    sizeSelectHtml = `<select class="cart-option-select" onchange="updateCartItemOption(${index}, 'size', this.value)" aria-label="${escapeAttrSafe(shortTag)}"><option value="">${escapeAttrSafe(shortTag)}</option>${opts}</select>`;
                }

                let colorSelectHtml = "";
                if (variantCfg?.colors?.length) {
                    const opts = variantCfg.colors.map(col => `<option value="${escapeAttrSafe(col)}" ${item.selectedColor === col ? "selected" : ""}>${escapeAttrSafe(col)}</option>`).join("");
                    colorSelectHtml = `<select class="cart-option-select" onchange="updateCartItemOption(${index}, 'color', this.value)" aria-label="اللون"><option value="">اللون</option>${opts}</select>`;
                }

                const optionsRowHtml = (sizeSelectHtml || colorSelectHtml) ? `<div class="cart-item-options">${sizeSelectHtml}${colorSelectHtml}</div>` : "";
                const noteInputHtml = `<input type="text" class="cart-item-note-input" value="${escapeAttrSafe(item.note || "")}" placeholder="ملاحظة لهذا المنتج (اختياري)..." onchange="updateCartItemOption(${index}, 'note', this.value)">`;

                return `
                    <div class="cart-item">
                        <div class="cart-item-top">
                            ${safeImg ? `<img src="${escapeAttrSafe(safeImg)}" alt="${escapeAttrSafe(item.title)}" onerror="handleProductImageError(this, '${escapeAttrSafe(item.id)}')">` : ""}
                            <div class="cart-item-info">
                                <div class="cart-item-title">${escapeAttrSafe(item.title)}</div>
                                <div class="cart-item-price">${fmtPrice(itemTotal)} جنيه</div>
                                <div class="cart-item-sub">${safeQty} × ${fmtPrice(displayUnitPrice)} جنيه</div>
                            </div>
                            <div class="qty-controls">
                                <button type="button" class="qty-btn" onclick="changeQty(${index}, 1)">+</button>
                                <span class="qty-val">${safeQty}</span>
                                <button type="button" class="qty-btn" onclick="changeQty(${index}, -1)">-</button>
                                <button type="button" class="remove-item-btn" onclick="removeItem(${index})" aria-label="حذف">✕</button>
                            </div>
                        </div>
                        ${optionsRowHtml}
                        ${noteInputHtml}
                    </div>
                `;
            }).join("");
        }
    }

    syncOrdersBadgesCount();
    try { renderActiveOrdersSection(); } catch (e) {}
    try { renderReceivedOrdersSection(); } catch (e) {}
    if (typeof updateAppendModeBanner === "function") {
        try { updateAppendModeBanner(); } catch (e) {}
    }
    syncCartTabFooterVisibility();
}

function syncCartItemWholesaleOrUnitPrice(item) {
    if (!item) return;
    const prods = readGlobalState("PRODUCTS", []);
    const qty = Math.max(1, Number(item.qty) || 1);
    const product = Array.isArray(prods) ? prods.find(p => p.id === item.id) : null;
    if (product && typeof resolveEffectiveUnitPriceForQty === "function") {
        item.price = resolveEffectiveUnitPriceForQty(product, item.selectedSize, qty, item.price);
    }
}

function updateCartItemOption(index, field, value) {
    const currentCart = getSyncedCart();
    const item = currentCart[index];
    if (!item) return;

    if (field === "size") {
        item.selectedSize = value;
    } else if (field === "color") {
        item.selectedColor = value;
    } else if (field === "note") {
        item.note = value;
    }

    const updatedKey = buildCartItemKey(item.id, item.selectedSize, item.selectedColor, item.img);
    item.cartKey = updatedKey;

    const duplicateIndex = currentCart.findIndex((other, idx) =>
        idx !== index &&
        (other.cartKey || buildCartItemKey(other.id, other.selectedSize, other.selectedColor, other.img)) === updatedKey &&
        (other.note || "") === (item.note || "")
    );

    if (duplicateIndex !== -1) {
        const targetItem = currentCart[duplicateIndex];
        targetItem.qty = (Number(targetItem.qty) || 1) + (Number(item.qty) || 1);
        syncCartItemWholesaleOrUnitPrice(targetItem);
        currentCart.splice(index, 1);
        showSafeToast("تم دمج الكمية مع المنتج المطابق في السلة");
    } else {
        syncCartItemWholesaleOrUnitPrice(item);
    }

    saveCart();
    updateCartUI();
}

function changeQty(index, delta) {
    const currentCart = getSyncedCart();
    if (!currentCart[index]) return;
    const newQty = (Number(currentCart[index].qty) || 1) + delta;
    if (newQty <= 0) currentCart.splice(index, 1);
    else {
        currentCart[index].qty = newQty;
        syncCartItemWholesaleOrUnitPrice(currentCart[index]);
    }
    saveCart();
    updateCartUI();
}

function removeItem(index) {
    const currentCart = getSyncedCart();
    if (!currentCart[index]) return;
    currentCart.splice(index, 1);
    saveCart();
    updateCartUI();
}

function clearCart() {
    const currentCart = getSyncedCart();
    if (!currentCart.length) return;
    if (typeof openConfirmModal === "function") {
        openConfirmModal("تفريغ السلة", "هل تريد تفريغ جميع المنتجات من السلة الحالية؟", () => {
            clearCartStateCompletely();
            updateCartUI();
            showSafeToast("تم تفريغ السلة");
        }, "تفريغ");
    } else {
        clearCartStateCompletely();
        updateCartUI();
    }
}

function buildWhatsAppOrderMessage({
    orderId,
    createdAtText,
    customerName,
    customerPhone,
    customerAddress,
    locationUrl,
    items
}) {
    const prods = readGlobalState("PRODUCTS", []);
    const fmtPrice = typeof formatPriceNumber === "function"
        ? formatPriceNumber
        : (n => String(Number(n) || 0));

    const safeItems = Array.isArray(items) ? items : [];
    const totalPieces = safeItems.reduce((sum, it) => sum + (Math.max(1, Number(it.qty) || 1)), 0);
    const totalAmount = safeItems.reduce((sum, it) => sum + computeSafeItemLineTotal(it), 0);

    const lines = safeItems.map((item, idx) => {
        const qty = Math.max(1, Number(item.qty) || 1);
        const lineTotal = computeSafeItemLineTotal(item);
        const unitPrice = Number((lineTotal / qty).toFixed(2));
        const productRef = Array.isArray(prods) ? prods.find(p => p.id === item.id) : null;
        const optionTag = typeof resolveCartOptionShortTag === "function"
            ? resolveCartOptionShortTag(productRef)
            : "المقاس";

        const details = [
            item.merchant ? `التاجر: ${item.merchant}` : "",
            item.selectedSize ? `${optionTag}: ${item.selectedSize}` : "",
            item.selectedColor ? `اللون: ${item.selectedColor}` : "",
            item.note ? `ملاحظة: ${item.note}` : ""
        ].filter(Boolean).join(" | ");

        return `${idx + 1}. *${item.title}* — ${qty} × ${fmtPrice(unitPrice)} = *${fmtPrice(lineTotal)} جنيه*${details ? `\n   (${details})` : ""}`;
    });

    const parts = [
        `🛒 *طلب جديد — متجر كارامل*`,
        `رقم الطلب: *${orderId}*`,
        createdAtText ? `الوقت: ${createdAtText}` : "",
        `-------------------`,
        ...lines,
        `-------------------`,
        `عدد القطع: *${totalPieces}*`,
        `الإجمالي: *${fmtPrice(totalAmount)} جنيه*`,
        `👤 الاسم: ${customerName}`,
        `📞 الهاتف: ${customerPhone}`,
        customerAddress ? `📍 العنوان: ${customerAddress}` : "",
        locationUrl ? `🗺️ الموقع: ${locationUrl}` : ""
    ].filter(Boolean);

    return parts.join("\n");
}

function sendOrderToWhatsAppById(orderId) {
    const curActive = getSyncedActiveOrders();
    const curReceived = getSyncedReceivedOrders();
    const order = curActive.find(o => o.orderId === orderId) || curReceived.find(o => o.orderId === orderId);
    if (!order) {
        showSafeToast("تعذر العثور على بيانات الطلب");
        return;
    }
    const waText = buildWhatsAppOrderMessage(order);
    const waUrl = `https://wa.me/${getOwnerWhatsAppTargetNumber()}?text=${encodeURIComponent(waText)}`;
    openWhatsAppUrlDirect(waUrl);
}

function copyOrderSummaryText() {
    const currentCart = getSyncedCart();
    if (!currentCart.length) {
        showSafeToast("السلة فارغة — أضف منتجات أولاً");
        return;
    }
    const prods = readGlobalState("PRODUCTS", []);
    const name = (document.getElementById("checkoutCustomerName")?.value || "").trim();
    const phone = (document.getElementById("checkoutCustomerPhone")?.value || "").trim();
    const addr = (document.getElementById("checkoutCustomerAddress")?.value || "").trim();
    const fmtPrice = typeof formatPriceNumber === "function" ? formatPriceNumber : (n => String(Number(n) || 0));
    const totalPieces = currentCart.reduce((s, it) => s + (Math.max(1, Number(it.qty) || 1)), 0);
    const totalAmount = currentCart.reduce((s, it) => s + computeSafeItemLineTotal(it), 0);

    const lines = currentCart.map((item, i) => {
        const optionTag = typeof resolveCartOptionShortTag === "function"
            ? resolveCartOptionShortTag(Array.isArray(prods) ? prods.find(p => p.id === item.id) : null)
            : "المقاس";
        const opts = [
            item.selectedSize ? `${optionTag}: ${item.selectedSize}` : "",
            item.selectedColor ? `لون: ${item.selectedColor}` : "",
            item.note ? `ملاحظة: ${item.note}` : ""
        ].filter(Boolean).join(" | ");
        return `${i + 1}. ${item.title} (${item.qty} × ${fmtPrice(item.price)} ج)${opts ? ` — ${opts}` : ""}`;
    });
    let summary = `ملخص طلب متجر كارامل:\n${lines.join("\n")}\nعدد القطع: ${totalPieces}\nالإجمالي: ${fmtPrice(totalAmount)} جنيه`;
    if (name) summary += `\nالاسم: ${name}`;
    if (phone) summary += `\nالهاتف: ${phone}`;
    if (addr) summary += `\nالعنوان: ${addr}`;

    if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(summary)
            .then(() => showSafeToast("تم نسخ ملخص الطلب ✓"))
            .catch(() => showSafeToast("تعذر النسخ التلقائي"));
    } else {
        showSafeToast("تم تجهيز ملخص الطلب");
    }
}

// تجهيز وإرسال بيانات الطلب تلقائياً إلى Google Sheets عبر رابط Apps Script
function buildOrderSheetPayload(orderData) {
    const prods = readGlobalState("PRODUCTS", []);
    const safeItems = Array.isArray(orderData?.items) ? orderData.items : [];

    let totalPieces = 0;
    let totalAmount = 0;

    const normalizedItems = safeItems.map((item) => {
        const qty = Math.max(1, Number(item.qty) || 1);
        const lineTotal = computeSafeItemLineTotal(item);
        const unitPrice = Number((lineTotal / qty).toFixed(2));
        const productRef = Array.isArray(prods) ? prods.find(p => p.id === item.id) : null;
        const optionTag = typeof resolveCartOptionShortTag === "function"
            ? resolveCartOptionShortTag(productRef)
            : "المقاس";

        totalPieces += qty;
        totalAmount += Number(lineTotal) || 0;

        return {
            id: item.id ?? "",
            title: item.title || "",
            merchant: item.merchant || "متجر كارامل",
            qty,
            unitPrice,
            lineTotal: Number(lineTotal) || 0,
            selectedSize: item.selectedSize || "",
            sizeLabel: item.selectedSize ? `${optionTag}: ${item.selectedSize}` : "",
            selectedColor: item.selectedColor || "",
            note: item.note || ""
        };
    });

    const itemsSummaryText = normalizedItems.map((it, idx) => {
        const details = [
            it.merchant ? `التاجر: ${it.merchant}` : "",
            it.sizeLabel,
            it.selectedColor ? `اللون: ${it.selectedColor}` : "",
            it.note ? `ملاحظة: ${it.note}` : ""
        ].filter(Boolean).join(" | ");
        return `${idx + 1}. ${it.title} (${it.qty} × ${it.unitPrice} = ${it.lineTotal} ج)${details ? ` [${details}]` : ""}`;
    }).join("\n");

    const merchantsList = Array.from(new Set(normalizedItems.map(i => i.merchant).filter(Boolean))).join("، ");

    return {
        action: "create_order",
        source: "caramel_store_pwa",
        orderId: orderData.orderId || "",
        status: orderData.stage || "confirmed",
        createdAtText: orderData.createdAtText || "",
        timestamp: new Date().toISOString(),
        name: orderData.customerName || "",
        phone: orderData.customerPhone || "",
        location: [orderData.customerAddress || "", orderData.locationUrl || ""].filter(Boolean).join(" — "),
        details: [
            itemsSummaryText,
            totalAmount ? `الإجمالي: ${totalAmount} جنيه (${totalPieces} قطعة)` : ""
        ].filter(Boolean).join("\n"),
        customerName: orderData.customerName || "",
        customerPhone: orderData.customerPhone || "",
        customerAddress: orderData.customerAddress || "",
        locationUrl: orderData.locationUrl || "",
        totalPieces,
        totalAmount: Number(totalAmount.toFixed(2)),
        merchants: merchantsList,
        itemsCount: normalizedItems.length,
        itemsSummary: itemsSummaryText,
        items: normalizedItems
    };
}

function sendOrderToGoogleSheets(orderOrId) {
    const orderData = (typeof orderOrId === "string")
        ? getSyncedActiveOrders().find(o => String(o.orderId) === String(orderOrId))
        : orderOrId;

    const webhookUrl = getOrdersGoogleSheetsWebhookUrl();
    if (!webhookUrl || !orderData) {
        return Promise.resolve({ ok: false, error: "missing_webhook_or_order" });
    }

    const orderKey = String(orderData.orderId || "");
    if (orderKey && syncingOrderIds.has(orderKey)) {
        return Promise.resolve({ ok: false, error: "already_syncing" });
    }
    if (orderKey) syncingOrderIds.add(orderKey);

    const payload = buildOrderSheetPayload(orderData);
    const params = new URLSearchParams();

    params.set("action", String(payload.action || "create_order"));
    params.set("orderId", String(payload.orderId || ""));
    params.set("name", String(payload.name || ""));
    params.set("phone", String(payload.phone || ""));
    params.set("location", String(payload.location || ""));
    params.set("details", String(payload.details || ""));
    params.set("customerName", String(payload.customerName || ""));
    params.set("customerPhone", String(payload.customerPhone || ""));
    params.set("customerAddress", String(payload.customerAddress || ""));
    params.set("locationUrl", String(payload.locationUrl || ""));
    params.set("totalPieces", String(payload.totalPieces || 0));
    params.set("totalAmount", String(payload.totalAmount || 0));
    params.set("merchants", String(payload.merchants || ""));
    params.set("itemsSummary", String(payload.itemsSummary || ""));
    params.set("createdAtText", String(payload.createdAtText || ""));

    return fetch(webhookUrl, {
        method: "POST",
        mode: "no-cors",
        cache: "no-cache",
        keepalive: true,
        headers: {
            "Content-Type": "application/x-www-form-urlencoded;charset=UTF-8"
        },
        body: params.toString()
    })
        .then(() => {
            orderData.syncedToSheet = true;
            orderData.lastSyncAt = new Date().toISOString();
            saveActiveOrders();
            return { ok: true, method: "fetch_form_params" };
        })
        .catch((err) => ({ ok: false, error: String(err?.message || err) }))
        .finally(() => {
            if (orderKey) syncingOrderIds.delete(orderKey);
        });
}

async function retrySingleOrderSync(orderId) {
    const order = getSyncedActiveOrders().find(o => String(o.orderId) === String(orderId));
    if (!order) {
        showSafeToast("لم يتم العثور على الطلب");
        return;
    }
    renderActiveOrdersSection();
    const res = await sendOrderToGoogleSheets(order);
    renderActiveOrdersSection();
    if (res && res.ok) {
        showSafeToast(`تم إرسال الطلب ${order.orderId} إلى الجدول بنجاح ✓`);
    } else {
        showSafeToast(`تعذر إرسال الطلب ${order.orderId} — تحقق من الاتصال`);
    }
}

async function retryUnsyncedActiveOrders(options = {}) {
    const silent = Boolean(options?.silent);
    if (isSyncingPendingOrders) return { attempted: 0, synced: 0 };

    const pendingOrders = getSyncedActiveOrders().filter(o => o && o.orderId && !o.syncedToSheet);
    if (!pendingOrders.length) {
        if (!silent) showSafeToast("جميع الطلبات قيد التنفيذ مرسلة بالفعل ✓");
        return { attempted: 0, synced: 0 };
    }

    isSyncingPendingOrders = true;
    renderActiveOrdersSection();

    let syncedCount = 0;
    try {
        for (const order of pendingOrders) {
            const res = await sendOrderToGoogleSheets(order);
            if (res && res.ok) syncedCount += 1;
        }
    } finally {
        isSyncingPendingOrders = false;
        saveActiveOrders();
        renderActiveOrdersSection();
    }

    if (syncedCount > 0 && !silent) {
        showSafeToast(`تم إرسال ${syncedCount} طلب معلق إلى الجدول بنجاح ✓`);
    } else if (syncedCount === 0 && !silent) {
        showSafeToast("تعذر إرسال الطلبات المعلقة الآن — حاول مرة أخرى");
    }

    return { attempted: pendingOrders.length, synced: syncedCount };
}

function checkoutOnWhatsApp(event) {
    if (event && typeof event.preventDefault === "function") {
        event.preventDefault();
    }
    if (isCheckoutSubmitting) return;

    try {
        const lastTs = Number(localStorage.getItem(ORDER_RATE_LIMIT_KEY) || 0);
        const now = Date.now();
        if (lastTs && (now - lastTs) < ORDER_COOLDOWN_MS) {
            const waitSec = Math.ceil((ORDER_COOLDOWN_MS - (now - lastTs)) / 1000);
            showSafeToast(`تم إرسال طلب للتو — انتظر ${waitSec} ثانية قبل إرسال طلب جديد`);
            return;
        }
    } catch (e) {}

    const syncedCart = getSyncedCart();
    const currentCart = Array.isArray(syncedCart) && syncedCart.length ? syncedCart : loadCartFromStorage();
    if (!currentCart.length) {
        showSafeToast("سلتك فارغة! أضف منتجات أولاً.");
        return;
    }

    const nameInput = document.getElementById("checkoutCustomerName");
    const phoneInput = document.getElementById("checkoutCustomerPhone");
    const addrInput = document.getElementById("checkoutCustomerAddress");

    let customerName = (nameInput?.value || "").trim();
    let customerPhone = (phoneInput?.value || "").trim();
    let customerAddress = (addrInput?.value || "").trim();

    if (!customerName || !customerPhone) {
        try {
            const rawProf = localStorage.getItem(CUSTOMER_PROFILE_KEY_SAFE);
            if (rawProf) {
                const prof = JSON.parse(rawProf);
                if (!customerName && prof?.name) {
                    customerName = String(prof.name).trim();
                    if (nameInput) nameInput.value = customerName;
                }
                if (!customerPhone && prof?.phone) {
                    customerPhone = String(prof.phone).trim();
                    if (phoneInput) phoneInput.value = customerPhone;
                }
                if (!customerAddress && prof?.address) {
                    customerAddress = String(prof.address).trim();
                    if (addrInput) addrInput.value = customerAddress;
                }
            }
        } catch (e) {}
    }

    if (!customerName || !customerPhone) {
        toggleProfileEditorPanel(true);
        showSafeToast("برجاء إدخال الاسم ورقم التواصل أولاً");
        if (!customerName && nameInput) nameInput.focus();
        else if (!customerPhone && phoneInput) phoneInput.focus();
        return;
    }

    const cleanPhoneDigits = customerPhone.replace(/\D/g, "");
    if (cleanPhoneDigits.length < 10) {
        toggleProfileEditorPanel(true);
        showSafeToast("برجاء إدخال رقم هاتف صحيح");
        if (phoneInput) phoneInput.focus();
        return;
    }

    isCheckoutSubmitting = true;

    try {
        try { localStorage.setItem(ORDER_RATE_LIMIT_KEY, String(Date.now())); } catch (e) {}
        saveCustomerProfileInputs(customerName, customerPhone, customerAddress);

        const orderId = generateSafeOrderId();
        const nowText = new Date().toLocaleString("ar-EG", { hour: "2-digit", minute: "2-digit", day: "numeric", month: "short" });
        const coords = readGlobalState("customerLocationCoords", null);
        const locationUrl = (coords && coords.lat !== undefined && coords.lng !== undefined)
            ? `https://maps.google.com/?q=${coords.lat},${coords.lng}`
            : "";
        const snapshotItems = currentCart.map(item => ({ ...item }));

        const newActiveOrder = {
            orderId,
            createdAtText: nowText,
            updatedAtText: nowText,
            stage: "confirmed",
            sentAt: Date.now(),
            syncedToSheet: false,
            customerName,
            customerPhone,
            customerAddress,
            locationUrl,
            items: snapshotItems
        };

        // 1. إضافة الطلب لقائمة قيد التنفيذ وحفظه فوراً
        const curActive = [...getSyncedActiveOrders()];
        curActive.unshift(newActiveOrder);
        setSyncedActiveOrders(curActive);
        saveActiveOrders();

        const expandedSet = readGlobalState("expandedOrderIds", null);
        if (expandedSet && typeof expandedSet.add === "function") {
            expandedSet.add(orderId);
            writeGlobalState("expandedOrderIds", expandedSet);
        }

        // 2. تفريغ السلة والانتقال لتبويب قيد التنفيذ وتحديث الواجهة
        clearCartStateCompletely();
        switchCartOrdersTab("pending");
        updateCartUI();

        showSafeToast(`تم تسجيل الطلب ${orderId} في قيد التنفيذ — جاري الإرسال للجدول...`);

        // 3. إرسال البيانات تلقائياً إلى Google Sheets + محاولة إرسال أي طلبات سابقة معلقة
        sendOrderToGoogleSheets(newActiveOrder).then((sheetResult) => {
            if (sheetResult && sheetResult.ok) {
                renderActiveOrdersSection();
                showSafeToast(`تم إرسال الطلب ${orderId} إلى الجدول بنجاح ✓`);
            } else {
                renderActiveOrdersSection();
                showSafeToast(`الطلب ${orderId} محفوظ في قيد التنفيذ — تحقق من اتصال الإنترنت أو إعدادات السكربت`);
            }
            retryUnsyncedActiveOrders({ silent: true });
        }).catch((err) => {
            console.error("[Sheet Send Error]:", err);
        });
    } catch (err) {
        console.error("[Checkout Error]:", err);
        showSafeToast("حدث خطأ أثناء تأكيد الطلب — راجع Console");
    } finally {
        setTimeout(() => {
            isCheckoutSubmitting = false;
        }, 600);
    }
}

function openWhatsAppChatDirect() {
    const msg = encodeURIComponent("مرحباً متجر كارامل، أريد الاستفسار عن المنتجات والطلبات.");
    openWhatsAppUrlDirect(`https://wa.me/${getSafeWhatsAppNumber()}?text=${msg}`);
}

syncOrdersBadgesCount();

if (typeof window !== "undefined") {
    window.addEventListener("load", () => {
        setTimeout(() => {
            retryUnsyncedActiveOrders({ silent: true });
        }, 800);
    });
    window.addEventListener("online", () => {
        retryUnsyncedActiveOrders({ silent: true });
    });
}
