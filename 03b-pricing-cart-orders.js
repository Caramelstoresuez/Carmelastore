// ============================================================================
// 03b-pricing-cart-orders.js — PRICING, CART, ORDERS & CHECKOUT (MODERN UI)
// ============================================================================

const OWNER_WHATSAPP_NUMBER = "201055436305";
const GOOGLE_APPS_SCRIPT_ORDER_CONFIG = {
    webAppUrl: "https://script.google.com/macros/s/AKfycbxF_9VvE7lce4T7N6wXMyRcITIVhVnExkfKO1JK-go9c9s-82hqwDs83KgKaHViUot42A/exec",
    toEmail: "caramelstore030@gmail.com"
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
const CART_CART_PRODUCT_RATINGS_STORAGE_KEY = "caramel_product_ratings_v1";
const MERCHANT_RATINGS_STORAGE_KEY = "caramel_merchant_ratings_v1";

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
    phone: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"></path></svg>`,
    star: `<svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon></svg>`
};

function renderCartAddButtonContent(isAdded = false) {
    if (isAdded) {
        return `<span class="add-cart-icon">${UI_ICONS.checkSmall}</span><span>تمت الإضافة</span>`;
    }
    return `<span class="add-cart-icon">${UI_ICONS.bagAdd}</span><span>أضف للسلة</span>`;
}

function injectModernCartStyles() {
    if (typeof document === "undefined") return;
    if (document.getElementById("caramelModernCartStyles")) return;

    const style = document.createElement("style");
    style.id = "caramelModernCartStyles";
    style.textContent = `
        .caramel-modern-empty {
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            gap: 8px;
            padding: 30px 16px;
            text-align: center;
            border-radius: 16px;
            border: 1px dashed rgba(245, 158, 11, 0.35);
            background: rgba(245, 158, 11, 0.05);
        }
        .caramel-modern-empty-icon {
            width: 58px;
            height: 58px;
            border-radius: 16px;
            display: grid;
            place-items: center;
            background: rgba(245, 158, 11, 0.14);
            color: #f59e0b;
        }
        .caramel-modern-empty-title {
            font-weight: 800;
            font-size: 14.5px;
        }
        .caramel-modern-empty-sub {
            font-size: 12px;
            opacity: 0.78;
            max-width: 250px;
            line-height: 1.5;
        }
        .caramel-cart-card {
            border-radius: 15px !important;
            border: 1px solid rgba(148, 163, 184, 0.22) !important;
            background: rgba(255, 255, 255, 0.04) !important;
            padding: 11px 12px !important;
            margin-bottom: 10px !important;
            transition: border-color 0.18s ease, transform 0.16s ease;
        }
        .caramel-cart-card:hover {
            border-color: rgba(245, 158, 11, 0.45) !important;
        }
        .caramel-item-img {
            width: 58px;
            height: 58px;
            object-fit: cover;
            border-radius: 11px;
            flex-shrink: 0;
            border: 1px solid rgba(148, 163, 184, 0.2);
        }
        .caramel-qty-group {
            display: inline-flex;
            align-items: center;
            gap: 4px;
            background: rgba(15, 23, 42, 0.08);
            padding: 3px;
            border-radius: 11px;
            border: 1px solid rgba(148, 163, 184, 0.2);
        }
        .caramel-icon-btn {
            width: 27px;
            height: 27px;
            border-radius: 8px;
            border: none;
            display: inline-flex;
            align-items: center;
            justify-content: center;
            cursor: pointer;
            transition: all 0.15s ease;
            background: rgba(245, 158, 11, 0.14);
            color: inherit;
        }
        .caramel-icon-btn:hover {
            background: rgba(245, 158, 11, 0.26);
            color: #d97706;
        }
        .caramel-icon-btn.danger {
            background: rgba(239, 68, 68, 0.14);
            color: #ef4444;
        }
        .caramel-icon-btn.danger:hover {
            background: rgba(239, 68, 68, 0.24);
        }
        .caramel-note-wrap {
            position: relative;
            display: flex;
            align-items: center;
            margin-top: 8px;
        }
        .caramel-note-icon {
            position: absolute;
            right: 10px;
            color: #f59e0b;
            pointer-events: none;
            display: inline-flex;
        }
        .caramel-note-input-modern {
            width: 100%;
            padding: 7px 30px 7px 10px !important;
            border-radius: 10px !important;
            font-size: 12px !important;
            border: 1px solid rgba(148, 163, 184, 0.24) !important;
        }
        .caramel-sync-pill {
            display: inline-flex;
            align-items: center;
            gap: 4px;
            padding: 3px 8px;
            border-radius: 999px;
            font-size: 10.5px;
            font-weight: 700;
        }
        .caramel-sync-pill.synced {
            background: rgba(16, 185, 129, 0.16);
            color: #059669;
        }
        .caramel-sync-pill.syncing {
            background: rgba(59, 130, 246, 0.16);
            color: #2563eb;
        }
        .caramel-sync-pill.pending {
            background: rgba(239, 68, 68, 0.16);
            color: #ef4444;
        }
        .caramel-order-status-dot {
            width: 10px;
            height: 10px;
            border-radius: 50%;
            display: inline-block;
            flex-shrink: 0;
            transition: background-color 0.25s ease, box-shadow 0.25s ease;
        }
        .caramel-order-status-dot.is-unsynced {
            background-color: #ef4444;
            box-shadow: 0 0 0 3px rgba(239, 68, 68, 0.22);
        }
        .caramel-order-status-dot.is-synced {
            background-color: #22c55e;
            box-shadow: 0 0 0 3px rgba(34, 197, 94, 0.22);
        }
        .caramel-order-accordion-btn {
            width: 100%;
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 8px;
            background: transparent;
            border: none;
            padding: 0;
            text-align: right;
            cursor: pointer;
            color: inherit;
        }
        .caramel-order-chevron {
            display: inline-flex;
            align-items: center;
            justify-content: center;
            width: 26px;
            height: 26px;
            border-radius: 8px;
            background: rgba(245, 158, 11, 0.14);
            color: #d97706;
            flex-shrink: 0;
            transition: transform 0.2s ease;
        }
        .caramel-order-accordion-btn[aria-expanded="true"] .caramel-order-chevron {
            transform: rotate(180deg);
        }
        .caramel-order-details-collapse {
            margin-top: 9px;
            padding-top: 9px;
            border-top: 1px dashed rgba(148, 163, 184, 0.28);
        }
        .caramel-order-details-collapse.is-collapsed {
            display: none;
        }
        .caramel-order-actions-bar {
            display: flex;
            align-items: center;
            gap: 6px;
            flex-wrap: wrap;
            margin-top: 8px;
        }
        .caramel-action-pill-btn {
            display: inline-flex;
            align-items: center;
            gap: 5px;
            padding: 6px 10px;
            border-radius: 10px;
            border: 1px solid rgba(148, 163, 184, 0.26);
            background: rgba(255, 255, 255, 0.06);
            color: inherit;
            font-size: 11.5px;
            font-weight: 700;
            cursor: pointer;
            transition: all 0.15s ease;
        }
        .caramel-action-pill-btn:hover {
            background: rgba(245, 158, 11, 0.18);
            border-color: rgba(245, 158, 11, 0.45);
        }
        .caramel-action-pill-btn.wa-track {
            border-color: rgba(37, 211, 102, 0.42);
            background: rgba(37, 211, 102, 0.14);
            color: #16a34a;
        }
        .caramel-action-pill-btn.receive-btn {
            border-color: rgba(16, 185, 129, 0.45);
            background: rgba(16, 185, 129, 0.15);
            color: #059669;
        }
        .caramel-action-pill-btn.rate-btn {
            border-color: rgba(245, 158, 11, 0.45);
            background: rgba(245, 158, 11, 0.14);
            color: #d97706;
        }
        .caramel-action-pill-btn.rate-btn.is-rated {
            border-color: rgba(16, 185, 129, 0.42);
            background: rgba(16, 185, 129, 0.14);
            color: #059669;
        }
        .caramel-action-pill-btn.cancel-order-btn {
            border-color: rgba(239, 68, 68, 0.42);
            background: rgba(239, 68, 68, 0.13);
            color: #ef4444;
        }
        .caramel-action-pill-btn.cancel-order-btn:hover {
            background: rgba(239, 68, 68, 0.22);
        }
        .caramel-post-receive-stars {
            display: inline-flex;
            align-items: center;
            gap: 6px;
        }
        .caramel-post-receive-star-btn {
            width: 36px;
            height: 36px;
            border-radius: 10px;
            border: 1px solid #cbd5e1;
            background: #f8fafc;
            color: #94a3b8;
            font-size: 18px;
            line-height: 1;
            cursor: pointer;
            transition: transform 0.14s ease, background-color 0.16s ease, color 0.16s ease, border-color 0.16s ease;
        }
        .caramel-post-receive-star-btn:hover {
            transform: translateY(-1px);
            border-color: #f59e0b;
            color: #f59e0b;
        }
        .caramel-post-receive-star-btn.active {
            background: rgba(245, 158, 11, 0.16);
            border-color: #f59e0b;
            color: #f59e0b;
        }
        .caramel-spin {
            animation: caramelSpinAnim 1s linear infinite;
        }
        @keyframes caramelSpinAnim {
            from { transform: rotate(0deg); }
            to { transform: rotate(360deg); }
        }
        .caramel-icon-btn,
        .caramel-action-pill-btn,
        .caramel-order-accordion-btn {
            transition: transform 0.18s cubic-bezier(0.22, 1, 0.36, 1), background-color 0.2s ease, border-color 0.2s ease, box-shadow 0.2s ease !important;
        }
        .caramel-icon-btn:active,
        .caramel-action-pill-btn:active {
            transform: scale(0.94) !important;
        }
        .caramel-action-pill-btn.wa-track:hover {
            background: rgba(37, 211, 102, 0.22);
            box-shadow: 0 4px 12px rgba(37, 211, 102, 0.18);
        }
        .caramel-action-pill-btn.receive-btn:hover {
            background: rgba(16, 185, 129, 0.24);
            box-shadow: 0 4px 12px rgba(16, 185, 129, 0.18);
        }
    `;
    document.head.appendChild(style);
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
    const img = sanitizeImageSrcSafe(
        typeof normalizeProductImageUrl === "function"
            ? normalizeProductImageUrl(rawItem.img || catalogProd?.img || "")
            : (rawItem.img || catalogProd?.img || "")
    );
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
    const fmtPrice = typeof formatPriceNumber === "function"
        ? formatPriceNumber
        : (n => String(Number(n) || 0));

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

    return fetch(endpoint, {
        method: "POST",
        headers: {
            "Content-Type": "text/plain;charset=utf-8"
        },
        body: JSON.stringify(payload)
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
            const detailedErr = err?.message || (typeof err === "string" ? err : JSON.stringify(err)) || "apps_script_error";
            console.error("[Apps Script Email Error]:", err, "Details:", detailedErr, "Payload:", payload);
            return { ok: false, error: String(detailedErr) };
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

/* ============================================================================
   PRODUCT & MERCHANT RATING SYNC FLOW
   ============================================================================ */
function readStoredProductRatings() {
    try {
        const raw = localStorage.getItem(CART_PRODUCT_RATINGS_STORAGE_KEY);
        const parsed = raw ? JSON.parse(raw) : {};
        return parsed && typeof parsed === "object" ? parsed : {};
    } catch (_) {
        return {};
    }
}

function readStoredMerchantRatings() {
    try {
        const raw = localStorage.getItem(MERCHANT_RATINGS_STORAGE_KEY);
        const parsed = raw ? JSON.parse(raw) : {};
        return parsed && typeof parsed === "object" ? parsed : {};
    } catch (_) {
        return {};
    }
}

function findProductMerchantName(productId, fallbackMerchant = "") {
    const cleanFallback = sanitizePlainText(fallbackMerchant, 100);
    if (cleanFallback) return cleanFallback;
    const idKey = String(productId ?? "").trim();
    const prods = readGlobalState("PRODUCTS", []);
    if (Array.isArray(prods)) {
        const found = prods.find(p => p && String(p.id) === idKey);
        if (found && found.merchant) {
            return sanitizePlainText(found.merchant, 100);
        }
    }
    return "متجر كارامل";
}

function recomputeAndPersistMerchantRatings(productRatingsMap = null) {
    const prodRatings = productRatingsMap || readStoredProductRatings();
    const prods = readGlobalState("PRODUCTS", []);
    const merchantBuckets = {};

    const addSampleToMerchant = (merchantName, score, count = 1) => {
        const mKey = sanitizePlainText(merchantName || "متجر كارامل", 100);
        const sVal = Number(score);
        const cVal = Math.max(1, Number(count) || 1);
        if (!mKey || !Number.isFinite(sVal) || sVal <= 0) return;

        if (!merchantBuckets[mKey]) {
            merchantBuckets[mKey] = { sum: 0, count: 0 };
        }
        merchantBuckets[mKey].sum += sVal * cVal;
        merchantBuckets[mKey].count += cVal;
    };

    if (Array.isArray(prods)) {
        prods.forEach((p) => {
            if (!p) return;
            const pid = String(p.id ?? "");
            const mName = sanitizePlainText(p.merchant || "متجر كارامل", 100);
            const savedProd = prodRatings[pid];

            if (savedProd && Number(savedProd.count) > 0 && Number(savedProd.avg) > 0) {
                addSampleToMerchant(mName, Number(savedProd.avg), Number(savedProd.count));
            } else if (Number(p.rating) > 0) {
                const baseCount = Math.max(1, Number(p.ratingCount || p.reviewsCount) || 1);
                addSampleToMerchant(mName, Number(p.rating), baseCount);
            }
        });
    }

    Object.entries(prodRatings).forEach(([pid, entry]) => {
        if (!entry || Number(entry.count) <= 0 || Number(entry.avg) <= 0) return;
        const existsInCatalog = Array.isArray(prods) && prods.some(p => p && String(p.id) === String(pid));
        if (!existsInCatalog) {
            const mName = findProductMerchantName(pid, entry.merchant || "");
            addSampleToMerchant(mName, Number(entry.avg), Number(entry.count));
        }
    });

    const merchantSummary = {};
    Object.entries(merchantBuckets).forEach(([mName, bucket]) => {
        const avg = bucket.count > 0 ? Number((bucket.sum / bucket.count).toFixed(2)) : 0;
        merchantSummary[mName] = {
            avg,
            count: bucket.count,
            sum: Number(bucket.sum.toFixed(2)),
            updatedAt: Date.now()
        };
    });

    try {
        localStorage.setItem(MERCHANT_RATINGS_STORAGE_KEY, JSON.stringify(merchantSummary));
    } catch (_) {}

    writeGlobalState("MERCHANT_RATINGS", merchantSummary);
    return merchantSummary;
}

function applyRatingsToCatalogAndUI(options = {}) {
    const skipRender = Boolean(options?.skipRender);
    const prodRatings = readStoredProductRatings();
    const merchantSummary = recomputeAndPersistMerchantRatings(prodRatings);
    const prods = readGlobalState("PRODUCTS", []);

    if (Array.isArray(prods)) {
        prods.forEach((p) => {
            if (!p) return;
            const pid = String(p.id ?? "");
            const mName = sanitizePlainText(p.merchant || "متجر كارامل", 100);
            const pRate = prodRatings[pid];
            const mRate = merchantSummary[mName];

            if (pRate && Number(pRate.count) > 0 && Number(pRate.avg) > 0) {
                p.rating = Number(pRate.avg);
                p.ratingAvg = Number(pRate.avg);
                p.ratingCount = Number(pRate.count);
                p.reviewsCount = Number(pRate.count);
            }

            if (mRate && Number(mRate.count) > 0 && Number(mRate.avg) > 0) {
                p.merchantRating = Number(mRate.avg);
                p.merchantRatingAvg = Number(mRate.avg);
                p.merchantRatingCount = Number(mRate.count);
            }
        });
    }

    if (typeof document !== "undefined") {
        document.querySelectorAll("[data-merchant-rating]").forEach((el) => {
            const mKey = sanitizePlainText(el.getAttribute("data-merchant-rating") || "", 100);
            const info = merchantSummary[mKey];
            if (info && info.count > 0) {
                el.textContent = `${info.avg.toFixed(1)} (${info.count})`;
            }
        });
    }

    if (!skipRender && typeof renderProducts === "function" && !isModalOrDrawerBlockingRender() && !isUserActivelyScrolling()) {
        try {
            renderProducts(readGlobalState("currentCategory", "all"), { preserveScroll: true });
        } catch (_) {}
    }

    return { prodRatings, merchantSummary };
}

function persistProductRatingScore(productId, stars, merchantOverride = "") {
    const idKey = String(productId ?? "").trim();
    const score = Math.min(5, Math.max(1, Math.round(Number(stars) || 0)));
    if (!idKey || !score) return null;

    const allRatings = readStoredProductRatings();
    const merchantName = findProductMerchantName(idKey, merchantOverride);
    const prev = allRatings[idKey] && typeof allRatings[idKey] === "object"
        ? allRatings[idKey]
        : { count: 0, sum: 0, avg: 0, lastScore: 0 };

    const nextCount = (Number(prev.count) || 0) + 1;
    const nextSum = (Number(prev.sum) || 0) + score;
    const nextAvg = Number((nextSum / nextCount).toFixed(2));

    const entry = {
        count: nextCount,
        sum: nextSum,
        avg: nextAvg,
        lastScore: score,
        merchant: merchantName,
        updatedAt: Date.now()
    };
    allRatings[idKey] = entry;

    try {
        localStorage.setItem(CART_PRODUCT_RATINGS_STORAGE_KEY, JSON.stringify(allRatings));
    } catch (_) {}

    const { merchantSummary } = applyRatingsToCatalogAndUI({ skipRender: false });
    const merchantInfo = merchantSummary[merchantName] || null;

    try {
        window.dispatchEvent(new CustomEvent("caramel:productRated", {
            detail: {
                productId: idKey,
                score,
                rating: nextAvg,
                ratingCount: nextCount,
                merchant: merchantName,
                merchantRating: merchantInfo ? merchantInfo.avg : nextAvg,
                merchantRatingCount: merchantInfo ? merchantInfo.count : nextCount,
                entry,
                merchantInfo
            }
        }));
    } catch (_) {}

    return entry;
}

function markOrderAsRatedInStorage(orderId, ratedProductIds = []) {
    const key = String(orderId || "");
    if (!key) return;

    const currentReceived = [...getSyncedReceivedOrders()];
    const target = currentReceived.find(o => String(o.orderId) === key);
    if (!target) return;

    const existingRated = Array.isArray(target.ratedProductIds) ? target.ratedProductIds.map(String) : [];
    const mergedRated = Array.from(new Set([...existingRated, ...ratedProductIds.map(String).filter(Boolean)]));
    const orderItems = Array.isArray(target.items) ? target.items : [];
    const allOrderProdIds = Array.from(new Set(orderItems.map(it => String(it?.id ?? "")).filter(Boolean)));
    const isFullyRated = allOrderProdIds.length > 0 && allOrderProdIds.every(id => mergedRated.includes(id));

    target.ratedProductIds = mergedRated;
    target.isRated = isFullyRated;
    target.ratedAtText = new Date().toLocaleString("ar-EG", {
        hour: "2-digit",
        minute: "2-digit",
        day: "numeric",
        month: "short"
    });

    setSyncedReceivedOrders(currentReceived);
    saveReceivedOrders();
    renderReceivedOrdersSection();
}

function tryOpenExternalOrderRatingModal(order) {
    const candidateFns = [
        "openOrderRatingModal",
        "openRatingModalForOrder",
        "openProductRatingModal",
        "caramelOpenRatingModal"
    ];
    for (const fnName of candidateFns) {
        if (typeof window !== "undefined" && typeof window[fnName] === "function") {
            try {
                const handled = window[fnName](order);
                if (handled !== false) return true;
            } catch (_) {}
        }
    }
    return false;
}

function openPostReceiptRatingModal(orderId) {
    const key = String(orderId || "");
    if (!key) return;

    const order = getSyncedReceivedOrders().find(o => String(o.orderId) === key)
        || getSyncedActiveOrders().find(o => String(o.orderId) === key);
    if (!order) {
        showSafeToast("تعذر العثور على بيانات الطلب للتقييم");
        return;
    }

    if (tryOpenExternalOrderRatingModal(order)) {
        return;
    }

    if (typeof document === "undefined" || !document.body) return;

    const existing = document.getElementById("caramelPostReceiptRatingModal");
    if (existing) existing.remove();

    const rawItems = Array.isArray(order.items) && order.items.length
        ? order.items
        : [{ id: `order_${key}`, title: `منتجات الطلب #${key}`, img: "", merchant: "متجر كارامل" }];

    const uniqueProductsMap = new Map();
    rawItems.forEach((it, idx) => {
        const prodId = String(it?.id ?? `item_${idx}`);
        if (!uniqueProductsMap.has(prodId)) {
            uniqueProductsMap.set(prodId, {
                id: prodId,
                title: sanitizePlainText(it?.title || "منتج", 140),
                merchant: findProductMerchantName(prodId, it?.merchant || ""),
                img: sanitizeImageSrcSafe(
                    typeof normalizeProductImageUrl === "function"
                        ? normalizeProductImageUrl(it?.img || "")
                        : (it?.img || "")
                )
            });
        }
    });

    const productsToRate = Array.from(uniqueProductsMap.values());
    const selectedScores = {};
    const storedRatings = readStoredProductRatings();
    productsToRate.forEach((p) => {
        selectedScores[p.id] = Number(storedRatings[p.id]?.lastScore) || 5;
    });

    const backdrop = document.createElement("div");
    backdrop.id = "caramelPostReceiptRatingModal";
    backdrop.style.cssText = `
        position: fixed; inset: 0; z-index: 99999;
        background: rgba(15, 23, 42, 0.62); backdrop-filter: blur(4px);
        display: flex; align-items: center; justify-content: center; padding: 16px;
    `;

    const itemsRowsHtml = productsToRate.map((prod) => {
        const currentScore = selectedScores[prod.id] || 5;
        const starsHtml = [1, 2, 3, 4, 5].map((starNum) => {
            const activeClass = starNum <= currentScore ? "active" : "";
            return `<button type="button" class="caramel-post-receive-star-btn ${activeClass}" data-rate-prod="${escapeAttrSafe(prod.id)}" data-rate-star="${starNum}" aria-label="${starNum} نجوم">★</button>`;
        }).join("");

        return `
            <div style="padding:10px 12px;border-radius:14px;border:1px solid #e2e8f0;background:#f8fafc;margin-bottom:10px;">
                <div style="display:flex;align-items:center;gap:10px;margin-bottom:8px;">
                    ${prod.img ? `<img src="${escapeAttrSafe(prod.img)}" alt="${escapeAttrSafe(prod.title)}" style="width:46px;height:46px;border-radius:10px;object-fit:cover;flex-shrink:0;border:1px solid #e2e8f0;">` : ""}
                    <div>
                        <div style="font-size:13px;font-weight:800;color:#0f172a;line-height:1.4;">${escapeHtmlText(prod.title)}</div>
                        <div style="font-size:11px;font-weight:700;color:#64748b;margin-top:2px;">التاجر: ${escapeHtmlText(prod.merchant)}</div>
                    </div>
                </div>
                <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
                    <div class="caramel-post-receive-stars" data-stars-group="${escapeAttrSafe(prod.id)}">${starsHtml}</div>
                    <span id="caramelRateLabel_${escapeAttrSafe(prod.id)}" style="font-size:12px;font-weight:800;color:#d97706;">${currentScore} من 5 نجوم</span>
                </div>
            </div>
        `;
    }).join("");

    backdrop.innerHTML = `
        <div style="width:100%;max-width:410px;max-height:86vh;overflow-y:auto;background:#ffffff;color:#0f172a;border-radius:20px;padding:18px;box-shadow:0 24px 54px rgba(0,0,0,.28);direction:rtl;">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:4px;">
                <div style="font-size:15.5px;font-weight:900;color:#0f172a;">تقييم المنتج والتاجر بعد الاستلام</div>
                <button type="button" id="caramelRateCloseBtn" style="width:30px;height:30px;border-radius:9px;border:1px solid #e2e8f0;background:#f8fafc;color:#334155;font-weight:800;cursor:pointer;">✕</button>
            </div>
            <div style="font-size:12px;color:#64748b;margin-bottom:12px;">تم تأكيد استلام الطلب <strong>#${escapeHtmlText(key)}</strong> — سيتم إضافة التقييم على المنتج والتاجر:</div>
            <div>${itemsRowsHtml}</div>
            <div style="display:flex;gap:8px;justify-content:flex-end;margin-top:12px;">
                <button type="button" id="caramelRateSkipBtn" style="padding:9px 14px;border-radius:11px;border:1px solid #cbd5e1;background:#f8fafc;color:#334155;font-weight:700;font-size:12.5px;cursor:pointer;">لاحقاً</button>
                <button type="button" id="caramelRateSubmitBtn" style="flex:1;padding:9px 16px;border-radius:11px;border:none;background:linear-gradient(135deg,#e5be96,#b8814a);color:#14100d;font-weight:900;font-size:13px;cursor:pointer;">إرسال التقييم ✓</button>
            </div>
        </div>
    `;

    document.body.appendChild(backdrop);

    const closeModal = () => {
        if (backdrop && backdrop.parentNode) backdrop.parentNode.removeChild(backdrop);
    };

    const updateStarVisualsForProduct = (prodId, score) => {
        selectedScores[prodId] = score;
        const group = backdrop.querySelector(`[data-stars-group="${CSS.escape(prodId)}"]`);
        if (group) {
            group.querySelectorAll(".caramel-post-receive-star-btn").forEach((btn) => {
                const btnStar = Number(btn.getAttribute("data-rate-star") || 0);
                btn.classList.toggle("active", btnStar <= score);
            });
        }
        const lbl = document.getElementById(`caramelRateLabel_${prodId}`);
        if (lbl) lbl.textContent = `${score} من 5 نجوم`;
    };

    backdrop.querySelectorAll(".caramel-post-receive-star-btn").forEach((btn) => {
        btn.addEventListener("click", () => {
            const prodId = String(btn.getAttribute("data-rate-prod") || "");
            const starVal = Number(btn.getAttribute("data-rate-star") || 5);
            if (prodId && starVal >= 1 && starVal <= 5) {
                updateStarVisualsForProduct(prodId, starVal);
            }
        });
    });

    document.getElementById("caramelRateCloseBtn")?.addEventListener("click", closeModal);
    document.getElementById("caramelRateSkipBtn")?.addEventListener("click", closeModal);
    backdrop.addEventListener("click", (e) => {
        if (e.target === backdrop) closeModal();
    });

    document.getElementById("caramelRateSubmitBtn")?.addEventListener("click", () => {
        const ratedIds = [];
        productsToRate.forEach((prod) => {
            const chosen = selectedScores[prod.id] || 5;
            persistProductRatingScore(prod.id, chosen, prod.merchant);
            ratedIds.push(prod.id);
        });
        markOrderAsRatedInStorage(key, ratedIds);
        closeModal();
        showSafeToast("شكراً لك! تم حفظ تقييم المنتج والتاجر بنجاح ★");
    });
}

if (typeof window !== "undefined" && !window.__caramelRatingListenersBound) {
    window.__caramelRatingListenersBound = true;
    window.addEventListener("caramel:productRated", () => {
        applyRatingsToCatalogAndUI({ skipRender: false });
    });
    window.addEventListener("storage", (e) => {
        if (e && (e.key === CART_PRODUCT_RATINGS_STORAGE_KEY || e.key === MERCHANT_RATINGS_STORAGE_KEY)) {
            applyRatingsToCatalogAndUI({ skipRender: false });
        }
    });
}

injectModernCartStyles();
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
    showSafeToast(`تم نقل الطلب ${key} إلى المستلمة — قيّم منتجك الآن ★`);

    setTimeout(() => {
        openPostReceiptRatingModal(key);
    }, 180);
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

    const fmtPrice = typeof formatPriceNumber === "function"
        ? formatPriceNumber
        : (n => String(Number(n) || 0));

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

    const fmtPrice = typeof formatPriceNumber === "function"
        ? formatPriceNumber
        : (n => String(Number(n) || 0));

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
        const orderIdStr = String(order.orderId);
        const items = Array.isArray(order.items) ? order.items : [];
        const totalPieces = items.reduce((s, it) => s + clampSafeQty(it.qty), 0);
        const totalAmount = items.reduce((s, it) => s + computeSafeItemLineTotal(it), 0);
        const isRated = Boolean(order.isRated);

        return `
            <div class="order-card received caramel-cart-card">
                <div class="order-card-header" style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:6px;flex-wrap:wrap;">
                    <strong>طلب #${escapeHtmlText(orderIdStr)}</strong>
                    <span class="caramel-sync-pill synced">${UI_ICONS.checkCircle} مستلم (${escapeHtmlText(order.receivedAtText || order.createdAtText || "مكتمل")})</span>
                </div>
                <div style="display:flex;justify-content:space-between;align-items:center;font-size:12.5px;">
                    <span>${totalPieces} قطعة</span>
                    <strong>${fmtPrice(totalAmount)} جنيه</strong>
                </div>
                <div class="caramel-order-actions-bar">
                    <button type="button" class="caramel-action-pill-btn rate-btn ${isRated ? "is-rated" : ""}" onclick="openPostReceiptRatingModal('${escapeAttrSafe(orderIdStr)}')">
                        ${UI_ICONS.star}
                        <span>${isRated ? "تم التقييم — تعديل التقييم" : "تقييم المنتج"}</span>
                    </button>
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

    const chosenImg = sanitizeImageSrcSafe(
        typeof normalizeProductImageUrl === "function"
            ? normalizeProductImageUrl(customImg || catalogProd.img)
            : (customImg || catalogProd.img || "")
    );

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

    saveCart();
    updateCartUI();

    const btn = sourceBtnEl || (clickedBtnId ? document.getElementById(clickedBtnId) : null);
    if (btn) {
        const origHtml = btn.innerHTML;
        btn.innerHTML = renderCartAddButtonContent(true);
        btn.classList.add("added");
        setTimeout(() => {
            btn.innerHTML = origHtml || renderCartAddButtonContent(false);
            btn.classList.remove("added");
        }, 1100);
    }
    showSafeToast(`تمت إضافة "${sanitizePlainText(catalogProd.title, 80)}" إلى السلة`);
}

function updateCartUI() {
    revalidateCartAgainstCatalog();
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
    const totalPieces = currentCart.reduce((s, it) => s + clampSafeQty(it.qty), 0);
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
            cartItemsContainer.innerHTML = `
                <div class="cart-empty caramel-modern-empty">
                    <div class="caramel-modern-empty-icon">${UI_ICONS.bagEmpty}</div>
                    <div class="caramel-modern-empty-title">سلتك فارغة حالياً</div>
                    <div class="caramel-modern-empty-sub">أضف منتجاتك المفضلة لبدء تجهيز طلبك بسهولة.</div>
                </div>
            `;
        } else {
            cartItemsContainer.innerHTML = currentCart.map((item, index) => {
                const product = Array.isArray(prods) ? prods.find(p => String(p.id) === String(item.id)) : null;
                const variantCfg = typeof getProductVariantConfig === "function" ? getProductVariantConfig(product) : null;
                const safeQty = clampSafeQty(item.qty);
                const itemTotal = computeSafeItemLineTotal(item);
                const displayUnitPrice = Number((itemTotal / safeQty).toFixed(2));
                const safeImg = sanitizeImageSrcSafe(normImg(item.img));

                let sizeSelectHtml = "";
                if (variantCfg?.sizes?.length) {
                    const shortTag = variantCfg.shortTag || (typeof resolveCartOptionShortTag === "function" ? resolveCartOptionShortTag(product) : "المقاس");
                    const opts = variantCfg.sizes.map(sz => {
                        const lbl = typeof resolveSizeOptionLabel === "function" ? resolveSizeOptionLabel(sz) : String(sz);
                        return `<option value="${escapeAttrSafe(lbl)}" ${item.selectedSize === lbl ? "selected" : ""}>${escapeHtmlText(lbl)}</option>`;
                    }).join("");
                    sizeSelectHtml = `<select class="cart-option-select" onchange="updateCartItemOption(${index}, 'size', this.value)" aria-label="${escapeAttrSafe(shortTag)}"><option value="">${escapeHtmlText(shortTag)}</option>${opts}</select>`;
                }

                let colorSelectHtml = "";
                if (variantCfg?.colors?.length) {
                    const opts = variantCfg.colors.map(col => `<option value="${escapeAttrSafe(col)}" ${item.selectedColor === col ? "selected" : ""}>${escapeHtmlText(col)}</option>`).join("");
                    colorSelectHtml = `<select class="cart-option-select" onchange="updateCartItemOption(${index}, 'color', this.value)" aria-label="اللون"><option value="">اللون</option>${opts}</select>`;
                }

                const optionsRowHtml = (sizeSelectHtml || colorSelectHtml) ? `<div class="cart-item-options">${sizeSelectHtml}${colorSelectHtml}</div>` : "";
                const noteInputHtml = `
                    <div class="caramel-note-wrap">
                        <span class="caramel-note-icon">${UI_ICONS.note}</span>
                        <input type="text" maxlength="${MAX_NOTE_LENGTH}" class="cart-item-note-input caramel-note-input-modern" value="${escapeAttrSafe(item.note || "")}" placeholder="ملاحظة لهذا المنتج (اختياري)..." onchange="updateCartItemOption(${index}, 'note', this.value)">
                    </div>
                `;

                return `
                    <div class="cart-item caramel-cart-card">
                        <div class="cart-item-top">
                            ${safeImg ? `<img class="caramel-item-img" src="${escapeAttrSafe(safeImg)}" alt="${escapeAttrSafe(item.title)}" onerror="handleProductImageError(this, '${escapeAttrSafe(item.id)}')">` : ""}
                            <div class="cart-item-info">
                                <div class="cart-item-title">${escapeHtmlText(item.title)}</div>
                                <div class="cart-item-price">${fmtPrice(itemTotal)} جنيه</div>
                                <div class="cart-item-sub">${safeQty} × ${fmtPrice(displayUnitPrice)} جنيه</div>
                            </div>
                            <div class="qty-controls caramel-qty-group">
                                <button type="button" class="qty-btn caramel-icon-btn" onclick="changeQty(${index}, 1)" aria-label="زيادة الكمية">${UI_ICONS.plus}</button>
                                <span class="qty-val">${safeQty}</span>
                                <button type="button" class="qty-btn caramel-icon-btn" onclick="changeQty(${index}, -1)" aria-label="تقليل الكمية">${UI_ICONS.minus}</button>
                                <button type="button" class="remove-item-btn caramel-icon-btn danger" onclick="removeItem(${index})" aria-label="حذف المنتج">${UI_ICONS.trash}</button>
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
    item.qty = clampSafeQty(item.qty);
    const catalogProd = resolveAuthoritativeCatalogItem(item);
    item.price = computeAuthoritativeUnitPrice(item, catalogProd);
}

function updateCartItemOption(index, field, value) {
    const currentCart = getSyncedCart();
    const item = currentCart[index];
    if (!item) return;

    if (field === "size") {
        item.selectedSize = sanitizePlainText(value, 80);
    } else if (field === "color") {
        item.selectedColor = sanitizePlainText(value, 80);
    } else if (field === "note") {
        item.note = sanitizePlainText(value, MAX_NOTE_LENGTH);
    }

    const updatedKey = buildCartItemKey(item.id, item.selectedSize, item.selectedColor, item.img);
    item.cartKey = updatedKey;

    const duplicateIndex = currentCart.findIndex((other, idx) =>
        idx !== index &&
        (other.cartKey || buildCartItemKey(other.id, other.selectedSize, other.selectedColor, other.img)) === updatedKey &&
        sanitizePlainText(other.note, MAX_NOTE_LENGTH) === sanitizePlainText(item.note, MAX_NOTE_LENGTH)
    );

    if (duplicateIndex !== -1) {
        const targetItem = currentCart[duplicateIndex];
        targetItem.qty = clampSafeQty((Number(targetItem.qty) || 1) + clampSafeQty(item.qty));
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
    const rawNextQty = (Number(currentCart[index].qty) || 1) + delta;
    if (rawNextQty <= 0) {
        currentCart.splice(index, 1);
    } else {
        currentCart[index].qty = clampSafeQty(rawNextQty);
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
    const totalPieces = safeItems.reduce((sum, it) => sum + clampSafeQty(it.qty), 0);
    const totalAmount = safeItems.reduce((sum, it) => sum + computeSafeItemLineTotal(it), 0);

    const lines = safeItems.map((item, idx) => {
        const qty = clampSafeQty(item.qty);
        const lineTotal = computeSafeItemLineTotal(item);
        const unitPrice = Number((lineTotal / qty).toFixed(2));
        const productRef = Array.isArray(prods) ? prods.find(p => String(p.id) === String(item.id)) : null;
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
        `⏱️ *استفسار عن موعد وصول الطلب — متجر كارامل*`,
        `رقم الطلب: *${orderId}*`,
        createdAtText ? `وقت الطلب: ${createdAtText}` : "",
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
    const order = curActive.find(o => String(o.orderId) === String(orderId)) || curReceived.find(o => String(o.orderId) === String(orderId));
    if (!order) {
        showSafeToast("تعذر العثور على بيانات الطلب");
        return;
    }
    const waText = buildWhatsAppOrderMessage(order);
    const waUrl = `https://wa.me/${getOwnerWhatsAppTargetNumber()}?text=${encodeURIComponent(waText)}`;
    openWhatsAppUrlDirect(waUrl);
}

function copyOrderSummaryText() {
    revalidateCartAgainstCatalog();
    const currentCart = getSyncedCart();
    if (!currentCart.length) {
        showSafeToast("السلة فارغة — أضف منتجات أولاً");
        return;
    }
    const prods = readGlobalState("PRODUCTS", []);
    const name = sanitizePlainText(document.getElementById("checkoutCustomerName")?.value, 120);
    const phone = sanitizePlainText(document.getElementById("checkoutCustomerPhone")?.value, 30);
    const addr = sanitizePlainText(document.getElementById("checkoutCustomerAddress")?.value, 300);
    const fmtPrice = typeof formatPriceNumber === "function" ? formatPriceNumber : (n => String(Number(n) || 0));
    const totalPieces = currentCart.reduce((s, it) => s + clampSafeQty(it.qty), 0);
    const totalAmount = currentCart.reduce((s, it) => s + computeSafeItemLineTotal(it), 0);

    const lines = currentCart.map((item, i) => {
        const qty = clampSafeQty(item.qty);
        const lineTotal = computeSafeItemLineTotal(item);
        const effectiveUnitPrice = Number((lineTotal / qty).toFixed(2));
        const optionTag = typeof resolveCartOptionShortTag === "function"
            ? resolveCartOptionShortTag(Array.isArray(prods) ? prods.find(p => String(p.id) === String(item.id)) : null)
            : "المقاس";
        const opts = [
            item.selectedSize ? `${optionTag}: ${item.selectedSize}` : "",
            item.selectedColor ? `لون: ${item.selectedColor}` : "",
            item.note ? `ملاحظة: ${item.note}` : ""
        ].filter(Boolean).join(" | ");
        return `${i + 1}. ${item.title} (${qty} × ${fmtPrice(effectiveUnitPrice)} = ${fmtPrice(lineTotal)} ج)${opts ? ` — ${opts}` : ""}`;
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

function updateActiveOrderSyncFlags(orderId, patch = {}) {
    const key = String(orderId || "");
    if (!key) return;
    const list = getSyncedActiveOrders();
    const target = list.find(o => String(o.orderId) === key);
    if (target) {
        Object.assign(target, patch);
        saveActiveOrders();
    }
}

async function retrySingleOrderSync(orderId) {
    const order = getSyncedActiveOrders().find(o => String(o.orderId) === String(orderId));
    if (!order) {
        showSafeToast("لم يتم العثور على الطلب");
        return;
    }
    const idStr = String(order.orderId);
    if (syncingOrderIds.has(idStr)) return;

    syncingOrderIds.add(idStr);
    renderActiveOrdersSection();

    let emailOk = Boolean(order.emailSent);
    let emailErr = "";
    try {
        if (!emailOk) {
            const emailRes = await sendOrderNotificationEmail(order, "طلب جديد", "لا يوجد");
            emailOk = Boolean(emailRes && emailRes.ok);
            emailErr = emailOk ? "" : String(emailRes?.error || "email_error");
            order.emailSent = emailOk;
            order.emailError = emailErr;
            saveActiveOrders();
        }
    } finally {
        syncingOrderIds.delete(idStr);
        renderActiveOrdersSection();
    }

    if (emailOk) {
        showSafeToast(`تم إرسال إيميل الطلب ${order.orderId} بنجاح ✓`);
    } else {
        showSafeToast(`تعذر إرسال إيميل الطلب ${order.orderId} الآن — تحقق من الاتصال`);
    }
}

async function retryUnsyncedActiveOrders(options = {}) {
    const silent = Boolean(options?.silent);
    if (isSyncingPendingOrders) return { attempted: 0, synced: 0 };

    const pendingOrders = getSyncedActiveOrders().filter(o => o && o.orderId && !o.emailSent && !syncingOrderIds.has(String(o.orderId)));
    if (!pendingOrders.length) {
        if (!silent) showSafeToast("جميع الطلبات قيد التنفيذ مرسلة عبر الإيميل بالفعل ✓");
        return { attempted: 0, synced: 0 };
    }

    isSyncingPendingOrders = true;
    renderActiveOrdersSection();

    let syncedCount = 0;
    try {
        for (const order of pendingOrders) {
            const idStr = String(order.orderId);
            if (syncingOrderIds.has(idStr)) continue;

            syncingOrderIds.add(idStr);
            renderActiveOrdersSection();
            try {
                const emailRes = await sendOrderNotificationEmail(order, "طلب جديد", "لا يوجد");
                const emailOk = Boolean(emailRes && emailRes.ok);
                order.emailSent = emailOk;
                order.emailError = emailOk ? "" : String(emailRes?.error || "email_error");
                saveActiveOrders();
                if (emailOk) syncedCount += 1;
            } finally {
                syncingOrderIds.delete(idStr);
            }
        }
    } finally {
        isSyncingPendingOrders = false;
        saveActiveOrders();
        renderActiveOrdersSection();
    }

    if (syncedCount > 0 && !silent) {
        showSafeToast(`تم إرسال ${syncedCount} طلب معلق عبر الإيميل بنجاح ✓`);
    } else if (syncedCount === 0 && !silent) {
        showSafeToast("لم تصل الطلبات المعلقة بعد — حاول مرة أخرى");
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

    revalidateCartAgainstCatalog();
    const syncedCart = getSyncedCart();
    const currentCart = Array.isArray(syncedCart) && syncedCart.length ? syncedCart : loadCartFromStorage();
    if (!currentCart.length) {
        showSafeToast("سلتك فارغة! أضف منتجات أولاً.");
        return;
    }

    const nameInput = document.getElementById("checkoutCustomerName");
    const phoneInput = document.getElementById("checkoutCustomerPhone");
    const addrInput = document.getElementById("checkoutCustomerAddress");

    let customerName = sanitizePlainText(nameInput?.value, 120);
    let customerPhone = sanitizePlainText(phoneInput?.value, 30);
    let customerAddress = sanitizePlainText(addrInput?.value, 300);

    if (!customerName || !customerPhone) {
        try {
            const rawProf = localStorage.getItem(CUSTOMER_PROFILE_KEY_SAFE);
            if (rawProf) {
                const prof = JSON.parse(rawProf);
                if (!customerName && prof?.name) {
                    customerName = sanitizePlainText(prof.name, 120);
                    if (nameInput) nameInput.value = customerName;
                }
                if (!customerPhone && prof?.phone) {
                    customerPhone = sanitizePlainText(prof.phone, 30);
                    if (phoneInput) phoneInput.value = customerPhone;
                }
                if (!customerAddress && prof?.address) {
                    customerAddress = sanitizePlainText(prof.address, 300);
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

    if (!isValidEgyptianOrIntlPhone(customerPhone)) {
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
        const locationUrl = (coords && Number.isFinite(Number(coords.lat)) && Number.isFinite(Number(coords.lng)))
            ? `https://maps.google.com/?q=${Number(coords.lat)},${Number(coords.lng)}`
            : "";

        const snapshotItems = currentCart
            .map(item => normalizeStoredCartItem(item))
            .filter(Boolean);

        if (!snapshotItems.length) {
            showSafeToast("تعذر التحقق من المنتجات في السلة");
            return;
        }

        const newActiveOrder = {
            orderId,
            createdAtText: nowText,
            updatedAtText: nowText,
            stage: "confirmed",
            sentAt: Date.now(),
            emailSent: false,
            emailError: "",
            customerName,
            customerPhone,
            customerAddress,
            locationUrl,
            items: snapshotItems
        };

        const curActive = [...getSyncedActiveOrders()];
        curActive.unshift(newActiveOrder);
        setSyncedActiveOrders(curActive);
        saveActiveOrders();

        expandedOrderIds.add(String(orderId));

        clearCartStateCompletely();
        switchCartOrdersTab("pending");
        updateCartUI();

        syncingOrderIds.add(String(orderId));
        renderActiveOrdersSection();

        sendOrderNotificationEmail(newActiveOrder, "طلب جديد", "لا يوجد")
            .then((emailResult) => {
                const emailOk = Boolean(emailResult && emailResult.ok);
                newActiveOrder.emailSent = emailOk;
                newActiveOrder.emailError = emailOk ? "" : String(emailResult?.error || "email_error");
                saveActiveOrders();
                syncingOrderIds.delete(String(orderId));
                renderActiveOrdersSection();

                if (emailOk) {
                    showSafeToast(`تم إرسال الطلب ${orderId} عبر الإيميل بنجاح ✓`);
                } else {
                    showSafeToast(`لم يصل إيميل الطلب ${orderId} — اضغط إعادة إرسال من الكارت`);
                }
            })
            .catch((err) => {
                const msg = String(err?.text || err?.message || err || "email_error");
                newActiveOrder.emailSent = false;
                newActiveOrder.emailError = msg;
                saveActiveOrders();
                syncingOrderIds.delete(String(orderId));
                renderActiveOrdersSection();
                showSafeToast(`لم يصل إيميل الطلب ${orderId} — اضغط إعادة إرسال من الكارت`);
            });
    } catch (err) {
        console.error("[Checkout Error]:", err);
        showSafeToast("حدث خطأ أثناء تأكيد الطلب");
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

const PUSH_SUBSCRIBED_KEY = "caramel_push_subscribed_v1";
const PUSH_PILL_COLLAPSED_KEY = "caramel_push_pill_collapsed_v1";
let pushPillHideTimer = null;
let __oneSignalInitializedOnce = false;

function buildPushCheckIconSvg() {
    return `<svg viewBox="0 0 24 24" aria-hidden="true"><polyline points="20 6 9 17 4 12"></polyline></svg>`;
}

function buildPushBellIconSvg() {
    return `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9"></path><path d="M13.73 21a2 2 0 0 1-3.46 0"></path></svg>`;
}

function isUserPushSubscribed() {
    try { return localStorage.getItem(PUSH_SUBSCRIBED_KEY) === "1"; } catch (e) { return false; }
}

function setUserPushSubscribed(val) {
    try {
        if (val) localStorage.setItem(PUSH_SUBSCRIBED_KEY, "1");
        else localStorage.removeItem(PUSH_SUBSCRIBED_KEY);
    } catch (e) {}
}

function isPushPillCollapsed() {
    try { return localStorage.getItem(PUSH_PILL_COLLAPSED_KEY) === "1"; } catch (e) { return false; }
}

function setPushPillCollapsed(val) {
    try {
        if (val) localStorage.setItem(PUSH_PILL_COLLAPSED_KEY, "1");
        else localStorage.removeItem(PUSH_PILL_COLLAPSED_KEY);
    } catch (e) {}
}

function schedulePushPillAutoHide(delayMs = 1500) {
    clearTimeout(pushPillHideTimer);
    pushPillHideTimer = setTimeout(() => {
        const btn = document.getElementById("caramelPushBtn");
        if (!btn || !isUserPushSubscribed()) return;
        setPushPillCollapsed(true);
        btn.classList.add("circle-check-only", "hiding-smooth");
        setTimeout(() => {
            btn.classList.remove("visible", "hiding-smooth");
        }, 420);
    }, delayMs);
}

function getNativeNotificationPermission() {
    if (typeof Notification !== "undefined" && Notification.permission) {
        return Notification.permission;
    }
    return "default";
}

function resolveConfiguredOneSignalAppId() {
    if (typeof window.ONESIGNAL_APP_ID === "string") {
        const clean = window.ONESIGNAL_APP_ID.trim();
        if (clean && clean.indexOf("YOUR-") !== 0) return clean;
    }
    const cfg = readGlobalState("STORE_CONFIG", null) || readGlobalState("storeConfig", null);
    if (cfg && typeof cfg === "object") {
        const candidate = String(cfg.onesignalAppId || cfg.ONESIGNAL_APP_ID || cfg.oneSignalAppId || "").trim();
        if (candidate && candidate.indexOf("YOUR-") !== 0) {
            window.ONESIGNAL_APP_ID = candidate;
            return candidate;
        }
    }
    return "";
}

async function ensureOneSignalInitialized(OneSignal) {
    if (!OneSignal) return false;
    const appId = resolveConfiguredOneSignalAppId();
    if (!appId) return false;
    if (__oneSignalInitializedOnce || OneSignal.__caramelInitialized) return true;

    try {
        const basePath = window.location.pathname || "/";
        const isSubdir = basePath.indexOf("/Carmelastore/") === 0 || basePath === "/Carmelastore";
        const swScope = isSubdir ? "/Carmelastore/" : "/";
        const swPath = isSubdir ? "/Carmelastore/OneSignalSDKWorker.js" : "/OneSignalSDKWorker.js";

        if (typeof OneSignal.init === "function") {
            await OneSignal.init({
                appId,
                notifyButton: { enable: false },
                serviceWorkerParam: { scope: swScope },
                serviceWorkerPath: swPath
            });
            __oneSignalInitializedOnce = true;
            OneSignal.__caramelInitialized = true;
            return true;
        }
    } catch (e) {
        console.warn("[OneSignal Init]:", e);
    }
    return false;
}

function syncPushButtonState() {
    const btn = document.getElementById("caramelPushBtn");
    const txt = document.getElementById("caramelPushBtnText");
    const iconEl = document.getElementById("caramelPushIcon");
    if (!btn || !txt) return;

    const nativePerm = getNativeNotificationPermission();
    const hasPerm = nativePerm === "granted";
    const subscribed = isUserPushSubscribed() || hasPerm;

    if (subscribed) {
        if (!isUserPushSubscribed() && hasPerm) setUserPushSubscribed(true);
        txt.textContent = "تم تفعيل الإشعارات ✓";
        if (iconEl) iconEl.innerHTML = buildPushCheckIconSvg();
        if (isPushPillCollapsed()) {
            btn.classList.remove("visible", "circle-check-only", "hiding-smooth");
        } else {
            btn.classList.add("visible");
            btn.classList.remove("circle-check-only", "hiding-smooth");
            schedulePushPillAutoHide(1500);
        }
    } else {
        clearTimeout(pushPillHideTimer);
        setPushPillCollapsed(false);
        txt.textContent = "فعّل إشعارات العروض";
        if (iconEl) iconEl.innerHTML = buildPushBellIconSvg();
        btn.classList.add("visible");
        btn.classList.remove("circle-check-only", "hiding-smooth");
    }
}

async function ensureOneSignalSubscription(OneSignal) {
    if (!OneSignal) return false;
    await ensureOneSignalInitialized(OneSignal);

    const permGranted = Boolean(
        OneSignal.Notifications?.permission ||
        OneSignal.Notifications?.permissionNative ||
        getNativeNotificationPermission() === "granted"
    );

    if (!permGranted && OneSignal.Notifications?.requestPermission) {
        await OneSignal.Notifications.requestPermission();
    }

    const afterPerm = Boolean(
        OneSignal.Notifications?.permission ||
        OneSignal.Notifications?.permissionNative ||
        getNativeNotificationPermission() === "granted"
    );

    if (afterPerm && OneSignal.User?.PushSubscription) {
        if (!OneSignal.User.PushSubscription.optedIn && typeof OneSignal.User.PushSubscription.optIn === "function") {
            await OneSignal.User.PushSubscription.optIn();
        }
        return true;
    }
    return afterPerm;
}

async function enableCaramelPush() {
    if (getNativeNotificationPermission() === "denied") {
        showSafeToast("الإشعارات محظورة من إعدادات المتصفح أو الجهاز — فعّلها من الإعدادات أولاً");
        return;
    }

    if (typeof loadStoreConfigFromJson === "function" && !resolveConfiguredOneSignalAppId()) {
        try {
            const cfg = await loadStoreConfigFromJson(false);
            if (cfg && typeof cfg === "object") {
                writeGlobalState("STORE_CONFIG", cfg);
                resolveConfiguredOneSignalAppId();
            }
        } catch (_) {}
    }

    const hasAppId = Boolean(resolveConfiguredOneSignalAppId());

    if (hasAppId && (Array.isArray(window.OneSignalDeferred) || (window.OneSignal && typeof window.OneSignal === "object"))) {
        let handledByOneSignal = false;
        const oneSignalPromise = new Promise(resolve => {
            const runWithOS = async (OneSignal) => {
                handledByOneSignal = true;
                try {
                    await ensureOneSignalInitialized(OneSignal);
                    const isOptedIn = Boolean(OneSignal?.User?.PushSubscription?.optedIn);
                    const hasPerm = Boolean(OneSignal?.Notifications?.permission || getNativeNotificationPermission() === "granted");
                    if (isOptedIn && hasPerm) {
                        setUserPushSubscribed(true);
                        setPushPillCollapsed(false);
                        syncPushButtonState();
                        showSafeToast("الإشعارات مفعّلة بالفعل ✓");
                        resolve(true);
                        return;
                    }
                    const ok = await ensureOneSignalSubscription(OneSignal);
                    if (ok) {
                        setUserPushSubscribed(true);
                        setPushPillCollapsed(false);
                        syncPushButtonState();
                        showSafeToast("تم تفعيل إشعارات متجر كارامل بنجاح!");
                        resolve(true);
                    } else if (getNativeNotificationPermission() === "denied") {
                        showSafeToast("تم رفض الإشعارات من المتصفح");
                        resolve(false);
                    } else {
                        resolve(false);
                    }
                } catch (osErr) {
                    resolve(false);
                }
            };

            if (window.OneSignal && typeof window.OneSignal.Notifications !== "undefined") {
                runWithOS(window.OneSignal);
            } else if (Array.isArray(window.OneSignalDeferred)) {
                window.OneSignalDeferred.push(runWithOS);
            } else {
                resolve(false);
            }
        });

        const timeoutPromise = new Promise(resolve => setTimeout(() => resolve(false), 6000));
        const osResult = await Promise.race([oneSignalPromise, timeoutPromise]);
        if (osResult || handledByOneSignal) return;
    }

    if (!("Notification" in window)) {
        showSafeToast("المتصفح لا يدعم الإشعارات — افتح الموقع في Safari أو Chrome أو أضفه للشاشة الرئيسية");
        return;
    }

    try {
        const permission = await Notification.requestPermission();
        if (permission === "granted") {
            setUserPushSubscribed(true);
            setPushPillCollapsed(false);
            syncPushButtonState();
            showSafeToast("تم تفعيل إشعارات متجر كارامل بنجاح!");
        } else if (permission === "denied") {
            showSafeToast("تم رفض الإشعارات من إعدادات المتصفح");
        } else {
            showSafeToast("لم يتم تأكيد إذن الإشعارات");
        }
    } catch (e) {
        showSafeToast("تعذر طلب إذن الإشعارات حالياً");
    }
}

const LIVE_SYNC_INTERVAL_MS = 60000;
let liveSyncInFlight = false;
let liveSyncQueued = false;
let lastKnownCatalogSig = "";
let hasBaselineCatalogSig = false;
let __lastUserScrollActivityTs = 0;

if (typeof window !== "undefined") {
    const markScrollActivity = () => {
        __lastUserScrollActivityTs = Date.now();
    };
    window.addEventListener("scroll", markScrollActivity, { passive: true });
    window.addEventListener("touchmove", markScrollActivity, { passive: true });
    window.addEventListener("wheel", markScrollActivity, { passive: true });
}

function isUserActivelyScrolling() {
    return (Date.now() - __lastUserScrollActivityTs) < 2500;
}

function getCatalogChangeSignature(list) {
    if (!Array.isArray(list) || !list.length) return "empty";
    return list.map(p => {
        const imgs = Array.isArray(p.images)
            ? p.images.join(",")
            : (Array.isArray(p.imgs) ? p.imgs.join(",") : (p.img || ""));
        const sold = Array.isArray(p.soldOutImages) ? p.soldOutImages.join(",") : "";
        const cats = Array.isArray(p.categories) ? p.categories.join(",") : (p.category || "");
        return `${p.id}|${p.title}|${p.price}|${p.priceLabel || ""}|${cats}|${p.merchant || ""}|${imgs}|${sold}`;
    }).join("||");
}

function isModalOrDrawerBlockingRender() {
    return typeof isAnyOverlayOpen === "function" ? isAnyOverlayOpen() : false;
}

async function runLiveCatalogSync(forceNow = false) {
    if (typeof loadMerchantProductsFromJson !== "function") return;

    if (liveSyncInFlight) {
        liveSyncQueued = true;
        return;
    }

    if (!forceNow && (isModalOrDrawerBlockingRender() || isUserActivelyScrolling())) {
        liveSyncQueued = true;
        return;
    }

    liveSyncInFlight = true;
    try {
        const beforeProds = readGlobalState("PRODUCTS", []);
        const beforeIds = new Set(beforeProds.map(p => String(p.id)));
        const prevSig = hasBaselineCatalogSig ? lastKnownCatalogSig : getCatalogChangeSignature(beforeProds);

        await loadMerchantProductsFromJson(false);
        applyRatingsToCatalogAndUI({ skipRender: true });

        if (typeof rebuildSearchIndex === "function") {
            rebuildSearchIndex();
        }
        if (typeof bumpCatalogStateVersion === "function") {
            bumpCatalogStateVersion();
        }

        const afterProds = readGlobalState("PRODUCTS", []);
        const nextSig = getCatalogChangeSignature(afterProds);
        lastKnownCatalogSig = nextSig;
        if (nextSig !== "empty") {
            hasBaselineCatalogSig = true;
        }
        liveSyncQueued = false;

        if (revalidateCartAgainstCatalog()) {
            updateCartUI();
        }

        if (prevSig !== "empty" && nextSig !== "empty" && nextSig !== prevSig) {
            const addedItems = afterProds.filter(p => !beforeIds.has(String(p.id)));
            const curCat = readGlobalState("currentCategory", "all");

            if (typeof renderSpotlightBoxes === "function") {
                renderSpotlightBoxes();
            }
            if (typeof renderProducts === "function" && !isModalOrDrawerBlockingRender() && !isUserActivelyScrolling()) {
                renderProducts(curCat, { preserveScroll: true });
            }

            if (addedItems.length > 0) {
                showSafeToast(
                    addedItems.length === 1
                        ? `تمت إضافة منتج جديد: ${addedItems[0].title}`
                        : `تمت إضافة ${addedItems.length} منتجات جديدة للمتجر`
                );
            } else {
                showSafeToast("تم تحديث المنتجات تلقائياً");
            }
        }
    } catch (err) {
    } finally {
        liveSyncInFlight = false;
        if (liveSyncQueued && !isModalOrDrawerBlockingRender() && !isUserActivelyScrolling()) {
            liveSyncQueued = false;
            setTimeout(() => runLiveCatalogSync(true), 600);
        }
    }
}

function initLiveCatalogSync() {
    const initialProds = readGlobalState("PRODUCTS", []);
    if (Array.isArray(initialProds) && initialProds.length > 0) {
        applyRatingsToCatalogAndUI({ skipRender: true });
        lastKnownCatalogSig = getCatalogChangeSignature(initialProds);
        hasBaselineCatalogSig = true;
    }

    setInterval(() => {
        if (document.visibilityState === "visible" && !isUserActivelyScrolling()) {
            runLiveCatalogSync(false);
        }
    }, LIVE_SYNC_INTERVAL_MS);

    document.addEventListener("visibilitychange", () => {
        if (document.visibilityState === "visible") {
            runLiveCatalogSync(false);
        }
    });

    window.addEventListener("online", () => {
        runLiveCatalogSync(true);
    });

    setTimeout(() => {
        if (document.visibilityState === "visible" && !isUserActivelyScrolling()) {
            runLiveCatalogSync(false);
        }
    }, 8000);
}

if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initLiveCatalogSync, { once: true });
} else {
    initLiveCatalogSync();
}

function buildProductShareUrl(productOrId) {
    const prodId = typeof productOrId === "object" && productOrId !== null
        ? productOrId.id
        : productOrId;
    const url = new URL(window.location.href);
    url.searchParams.delete("product");
    url.searchParams.delete("item");
    if (isValidProductId(prodId)) {
        url.searchParams.set("product", String(prodId));
    }
    return url.toString();
}

async function copyTextToClipboardSafe(text) {
    if (!text) return false;
    if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
        try {
            await navigator.clipboard.writeText(text);
            return true;
        } catch (e) {}
    }
    try {
        const ta = document.createElement("textarea");
        ta.value = text;
        ta.setAttribute("readonly", "");
        ta.style.position = "fixed";
        ta.style.opacity = "0";
        document.body.appendChild(ta);
        ta.select();
        document.execCommand("copy");
        document.body.removeChild(ta);
        return true;
    } catch (e) {
        return false;
    }
}

async function shareProductLink(productId, event = null) {
    if (event) {
        event.preventDefault();
        event.stopPropagation();
    }
    const prods = readGlobalState("PRODUCTS", []);
    const prod = Array.isArray(prods) ? prods.find(p => String(p.id) === String(productId)) : null;
    const shareUrl = buildProductShareUrl(productId);
    const shareTitle = prod?.title ? `${prod.title} — متجر كارامل` : "منتج من متجر كارامل";
    const shareText = prod?.title
        ? `${prod.title}${prod.price ? ` (${formatPriceNumber(prod.priceLabel || prod.price)} جنيه)` : ""} — ${shareUrl}`
        : shareUrl;

    if (navigator.share) {
        try {
            await navigator.share({
                title: shareTitle,
                text: prod?.title ? `${prod.title} — متجر كارامل` : shareTitle,
                url: shareUrl
            });
            return;
        } catch (err) {
            if (err && err.name === "AbortError") return;
        }
    }

    const copied = await copyTextToClipboardSafe(shareUrl);
    showSafeToast(copied ? "تم نسخ رابط المنتج ✓" : shareText);
}

if (typeof copyProductShareLink !== "function") {
    function copyProductShareLink(productId, event = null) {
        return shareProductLink(productId, event);
    }
}

let __handledSharedProductUrl = false;
function openSharedProductFromUrlIfPresent() {
    if (__handledSharedProductUrl) return;
    const prods = readGlobalState("PRODUCTS", []);
    if (!Array.isArray(prods) || prods.length === 0) return;

    try {
        const params = new URLSearchParams(window.location.search);
        const sharedId = params.get("product") || params.get("item") || "";
        if (!sharedId) return;

        const targetProd = prods.find(p => String(p.id) === String(sharedId));
        if (!targetProd) return;

        __handledSharedProductUrl = true;
        if (typeof openImageModal === "function") {
            setTimeout(() => {
                openImageModal(targetProd.img || "", targetProd.id);
            }, 180);
        }
    } catch (e) {}
}

if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => setTimeout(openSharedProductFromUrlIfPresent, 350), { once: true });
} else {
    setTimeout(openSharedProductFromUrlIfPresent, 350);
}

syncOrdersBadgesCount();

if (typeof window !== "undefined") {
    window.addEventListener("load", () => {
        setTimeout(() => {
            retryUnsyncedActiveOrders({ silent: true });
        }, 800);
        setTimeout(() => {
            try { syncPushButtonState(); } catch (_) {}
            try { applyRatingsToCatalogAndUI({ skipRender: false }); } catch (_) {}
        }, 400);
    });
    window.addEventListener("online", () => {
        retryUnsyncedActiveOrders({ silent: true });
    });

    const ensureModernCartRendered = () => {
        try {
            if (typeof injectModernCartStyles === "function") injectModernCartStyles();
        } catch (_) {}
        try {
            if (typeof applyRatingsToCatalogAndUI === "function") applyRatingsToCatalogAndUI({ skipRender: true });
        } catch (_) {}
        try {
            if (typeof updateCartUI === "function") updateCartUI();
        } catch (_) {}
        try {
            if (typeof syncPushButtonState === "function") syncPushButtonState();
        } catch (_) {}
    };

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", ensureModernCartRendered, { once: true });
    } else {
        ensureModernCartRendered();
    }

    window.addEventListener("load", ensureModernCartRendered, { once: true });
}
