// ============================================================================
// 03b-pricing-cart-orders.js — PRICING, CART, ORDERS & CHECKOUT (MODERN UI)
// ============================================================================

const OWNER_WHATSAPP_NUMBER = "201055436305";
const DEFAULT_ORDERS_SHEET_WEBHOOK_URL = "https://script.google.com/macros/s/AKfycbySR6ttKN4pmRJ8EmSZabEcqtdtYdcE_6VHEr2SsGM9GUhabOfTlh0wuDTwNI9bGYZkPQ/exec";

const EMAILJS_ORDER_CONFIG = {
    publicKey: "IzLe1tmNOoEEIDMS0",
    serviceId: "service_0shq8oo",
    templateId: "template_fv6rhjk",
    toEmail: ""
};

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

const ORDER_RATE_LIMIT_KEY = "caramel_last_order_ts_v1";
const ORDER_COOLDOWN_MS = 8000;

let cart = [];
let activeOrders = [];
let receivedOrders = [];
let isCheckoutSubmitting = false;
let isSyncingPendingOrders = false;
let isEmailJsInitialized = false;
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
        .caramel-action-pill-btn.cancel-order-btn {
            border-color: rgba(239, 68, 68, 0.42);
            background: rgba(239, 68, 68, 0.13);
            color: #ef4444;
        }
        .caramel-action-pill-btn.cancel-order-btn:hover {
            background: rgba(239, 68, 68, 0.22);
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
    const rnd = Math.floor(100000 + Math.random() * 900000);
    return `CR-${rnd}`;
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

function extractImageFileNameFromSrc(src) {
    if (!src) return "";
    const clean = String(src).split("?")[0].split("#")[0];
    const parts = clean.split("/");
    return decodeURIComponent(parts[parts.length - 1] || "").trim();
}

function buildOrderEmailParams(orderData, statusLabel, cancelReason = "لا يوجد") {
    const fmtPrice = typeof formatPriceNumber === "function"
        ? formatPriceNumber
        : (n => String(Number(n) || 0));

    const safeItems = Array.isArray(orderData?.items) ? orderData.items : [];
    const totalPieces = safeItems.reduce((sum, it) => sum + (Math.max(1, Number(it.qty) || 1)), 0);
    const totalAmount = safeItems.reduce((sum, it) => sum + computeSafeItemLineTotal(it), 0);

    const merchants = Array.from(
        new Set(safeItems.map(it => String(it.merchant || "").trim()).filter(Boolean))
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

    const itemsLines = safeItems.map((it, idx) => {
        const qty = Math.max(1, Number(it.qty) || 1);
        const lineTotal = computeSafeItemLineTotal(it);
        const extras = [
            it.merchant ? `التاجر: ${it.merchant}` : "",
            it.selectedSize ? `المقاس/الخيار: ${it.selectedSize}` : "",
            it.selectedColor ? `اللون: ${it.selectedColor}` : "",
            it.note ? `ملاحظة: ${it.note}` : ""
        ].filter(Boolean).join(" | ");
        return `${idx + 1}. ${it.title || "منتج"} × ${qty} (${fmtPrice(lineTotal)} جنيه)${extras ? ` [${extras}]` : ""}`;
    });

    const addressCombined = [
        orderData?.customerAddress || "",
        orderData?.locationUrl ? `الموقع: ${orderData.locationUrl}` : ""
    ].filter(Boolean).join(" — ");

    const params = {
        order_status: statusLabel || "طلب جديد",
        order_id: String(orderData?.orderId || ""),
        merchant_name: merchantName,
        customer_name: String(orderData?.customerName || ""),
        customer_phone: String(orderData?.customerPhone || ""),
        shipping_address: addressCombined || "غير محدد",
        order_items: itemsLines.length ? itemsLines.join("\n") : "غير محدد",
        image_names: imageNamesText,
        total_price: `${fmtPrice(totalAmount)} جنيه (${totalPieces} قطعة)`,
        cancel_reason: cancelReason || "لا يوجد"
    };

    if (EMAILJS_ORDER_CONFIG.toEmail && EMAILJS_ORDER_CONFIG.toEmail.trim()) {
        params.to_email = EMAILJS_ORDER_CONFIG.toEmail.trim();
        params.reply_to = EMAILJS_ORDER_CONFIG.toEmail.trim();
    }

    return params;
}

function loadEmailJsSdkIfNeeded() {
    if (typeof window !== "undefined" && window.emailjs && typeof window.emailjs.send === "function") {
        return Promise.resolve(window.emailjs);
    }

    if (typeof document === "undefined") {
        return Promise.reject(new Error("no_document"));
    }

    return new Promise((resolve, reject) => {
        const existingScript = document.getElementById("emailjsBrowserSdkScript") ||
            document.querySelector('script[src*="emailjs"]');

        const finishCheck = () => {
            if (window.emailjs && typeof window.emailjs.send === "function") {
                resolve(window.emailjs);
            } else {
                reject(new Error("emailjs_sdk_unavailable_after_load"));
            }
        };

        if (existingScript) {
            if (window.emailjs && typeof window.emailjs.send === "function") {
                resolve(window.emailjs);
                return;
            }
            existingScript.addEventListener("load", finishCheck, { once: true });
            existingScript.addEventListener("error", () => reject(new Error("emailjs_script_load_failed")), { once: true });
            setTimeout(() => {
                if (window.emailjs && typeof window.emailjs.send === "function") {
                    resolve(window.emailjs);
                }
            }, 1200);
            return;
        }

        const script = document.createElement("script");
        script.id = "emailjsBrowserSdkScript";
        script.src = "https://cdn.jsdelivr.net/npm/@emailjs/browser@4/dist/email.min.js";
        script.async = true;
        script.onload = finishCheck;
        script.onerror = () => reject(new Error("emailjs_script_load_failed"));
        document.head.appendChild(script);
    });
}

function sendOrderNotificationEmail(orderData, statusLabel, cancelReason = "لا يوجد") {
    if (!orderData || !EMAILJS_ORDER_CONFIG.serviceId || !EMAILJS_ORDER_CONFIG.templateId || !EMAILJS_ORDER_CONFIG.publicKey) {
        return Promise.resolve({ ok: false, error: "missing_emailjs_config" });
    }

    const params = buildOrderEmailParams(orderData, statusLabel, cancelReason);

    return loadEmailJsSdkIfNeeded()
        .then((sdkObj) => {
            try {
                if (!isEmailJsInitialized && typeof sdkObj.init === "function") {
                    sdkObj.init({ publicKey: EMAILJS_ORDER_CONFIG.publicKey });
                    isEmailJsInitialized = true;
                }
            } catch (_) {}

            return sdkObj.send(
                EMAILJS_ORDER_CONFIG.serviceId,
                EMAILJS_ORDER_CONFIG.templateId,
                params
            );
        })
        .then((res) => ({ ok: true, response: res }))
        .catch((err) => {
            const detailedErr = err?.text || err?.message || (typeof err === "string" ? err : JSON.stringify(err)) || "emailjs_error";
            console.error("[EmailJS Order Notify Error]:", err, "Details:", detailedErr, "Params:", params);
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
        window.open(url, "_self", "noopener,noreferrer");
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

function sendOrderCancellationToGoogleSheets(orderData, cancelReason = "") {
    const webhookUrl = getOrdersGoogleSheetsWebhookUrl();
    if (!webhookUrl || !orderData) {
        return Promise.resolve({ ok: false, error: "missing_webhook_or_order" });
    }

    const basePayload = buildOrderSheetPayload({
        ...orderData,
        stage: "cancelled"
    });

    const cancelledAtText = new Date().toLocaleString("ar-EG", {
        hour: "2-digit",
        minute: "2-digit",
        day: "numeric",
        month: "short"
    });

    const params = new URLSearchParams();
    Object.entries(basePayload).forEach(([k, v]) => {
        if (v !== undefined && v !== null) {
            params.set(k, typeof v === "object" ? JSON.stringify(v) : String(v));
        }
    });

    params.set("action", "cancel_order");
    params.set("status", "cancelled");
    params.set("cancelledAtText", cancelledAtText);
    params.set("cancelReason", cancelReason || "إلغاء من العميل");
    params.set("details", [
        basePayload.details || "",
        `حالة الطلب: ملغي (${cancelledAtText})`,
        cancelReason ? `سبب الإلغاء: ${cancelReason}` : ""
    ].filter(Boolean).join("\n"));

    const bodyString = params.toString();
    const controller = typeof AbortController !== "undefined" ? new AbortController() : null;
    const timeoutId = controller ? setTimeout(() => controller.abort(), 12000) : null;

    return fetch(webhookUrl, {
        method: "POST",
        mode: "no-cors",
        cache: "no-store",
        credentials: "omit",
        signal: controller ? controller.signal : undefined,
        headers: {
            "Content-Type": "application/x-www-form-urlencoded;charset=UTF-8"
        },
        body: bodyString
    })
        .then(() => ({ ok: true, method: "cancel_order_fetch_no_cors" }))
        .catch((err) => {
            try {
                if (typeof navigator !== "undefined" && typeof navigator.sendBeacon === "function") {
                    const blob = new Blob([bodyString], { type: "application/x-www-form-urlencoded;charset=UTF-8" });
                    if (navigator.sendBeacon(webhookUrl, blob)) {
                        return { ok: true, method: "cancel_order_beacon" };
                    }
                }
            } catch (_) {}
            return { ok: false, error: String(err?.message || err || "cancel_network_error") };
        })
        .finally(() => {
            if (timeoutId) clearTimeout(timeoutId);
        });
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

    const reasonText = cancelReason || "إلغاء من العميل";
    showSafeToast(`تم إلغاء الطلب ${key} — جاري إرسال الإشعار...`);

    sendOrderNotificationEmail(cancelledOrder, "إلغاء طلب", reasonText).catch(() => {});

    sendOrderCancellationToGoogleSheets(cancelledOrder, reasonText)
        .then((res) => {
            if (res && res.ok) {
                showSafeToast(`تم تسجيل إلغاء الطلب ${key} في الجدول ✓`);
            } else {
                showSafeToast(`تم إلغاء الطلب ${key} محلياً — تحقق من الاتصال للجدول`);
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
            <input id="caramelCancelReasonInput" type="text" placeholder="سبب الإلغاء (اختياري)..." style="width:100%;box-sizing:border-box;padding:10px 12px;border-radius:11px;border:1px solid #cbd5e1;font-size:13px;margin-bottom:14px;outline:none;">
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
        const reasonVal = String(inputEl?.value || "").trim();
        closeModal();
        executeCancelActiveOrder(key, reasonVal);
    });
    inputEl?.addEventListener("keydown", (e) => {
        if (e.key === "Enter") {
            e.preventDefault();
            const reasonVal = String(inputEl?.value || "").trim();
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
        const totalPieces = items.reduce((s, it) => s + (Math.max(1, Number(it.qty) || 1)), 0);
        const totalAmount = items.reduce((s, it) => s + computeSafeItemLineTotal(it), 0);
        const isSyncing = syncingOrderIds.has(orderIdStr);

        const emailOk = Boolean(order.emailSent);
        const sheetOk = Boolean(order.syncedToSheet);
        const isOrderDelivered = emailOk || sheetOk;
        const statusDotClass = isOrderDelivered ? "is-synced" : "is-unsynced";
        const statusDotTitle = isOrderDelivered
            ? (emailOk ? "تم إرسال الطلب عبر الإيميل" : "تم تسجيل الطلب في الجدول")
            : "لم يصل الطلب بعد — اضغط لإعادة الإرسال";
        const statusDotHtml = `<span class="caramel-order-status-dot ${statusDotClass}" title="${statusDotTitle}" aria-label="${statusDotTitle}"></span>`;

        let syncBadgeHtml = "";
        if (isSyncing) {
            syncBadgeHtml = `<span class="caramel-sync-pill syncing"><span class="caramel-spin">${UI_ICONS.sync}</span> جاري الإرسال...</span>`;
        } else if (emailOk) {
            syncBadgeHtml = `<span class="caramel-sync-pill synced">${UI_ICONS.checkCircle} وصل عبر الإيميل</span>`;
        } else if (sheetOk) {
            syncBadgeHtml = `<span class="caramel-sync-pill synced">${UI_ICONS.checkCircle} مسجل بالجدول</span>`;
        } else {
            syncBadgeHtml = `<span class="caramel-sync-pill pending">${UI_ICONS.clock} لم يصل بعد</span>`;
        }

        const itemsHtml = items.map(it => {
            const qty = Math.max(1, Number(it.qty) || 1);
            const lineTotal = computeSafeItemLineTotal(it);
            const metaParts = [
                it.selectedSize ? `مقاس/خيار: ${it.selectedSize}` : "",
                it.selectedColor ? `لون: ${it.selectedColor}` : "",
                it.note ? `ملاحظة: ${it.note}` : ""
            ].filter(Boolean).join(" • ");

            return `
                <div class="order-item-row" style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px;padding:7px 0;border-bottom:1px dashed rgba(148,163,184,.22);">
                    <div>
                        <div style="font-size:12.5px;font-weight:700;">${escapeAttrSafe(it.title)} <span>× ${qty}</span></div>
                        ${metaParts ? `<div style="font-size:11px;opacity:.76;margin-top:2px;">${escapeAttrSafe(metaParts)}</div>` : ""}
                    </div>
                    <strong style="font-size:12.5px;white-space:nowrap;">${fmtPrice(lineTotal)} جنيه</strong>
                </div>
            `;
        }).join("");

        const retryBtnHtml = (!emailOk || !sheetOk)
            ? `<button type="button" class="caramel-action-pill-btn" onclick="retrySingleOrderSync('${escapeAttrSafe(orderIdStr)}')">
                <span class="${isSyncing ? "caramel-spin" : ""}">${UI_ICONS.sync}</span>
                <span>${isSyncing ? "جاري الإرسال..." : (!emailOk ? "إعادة إرسال الإيميل" : "إعادة إرسال للجدول")}</span>
               </button>`
            : "";

        return `
            <div class="order-card caramel-cart-card" data-order-id="${escapeAttrSafe(orderIdStr)}">
                <button type="button" class="caramel-order-accordion-btn" data-order-toggle="${escapeAttrSafe(orderIdStr)}" aria-expanded="${String(isExpanded)}" onclick="toggleOrderAccordion('${escapeAttrSafe(orderIdStr)}')">
                    <div>
                        <div style="display:flex;align-items:center;gap:7px;flex-wrap:wrap;">
                            ${statusDotHtml}
                            <strong style="font-size:14.5px;">طلب #${escapeAttrSafe(orderIdStr)}</strong>
                            <span style="padding:2px 8px;border-radius:999px;font-size:10.5px;font-weight:700;background:rgba(245,158,11,.18);color:#d97706;">قيد التنفيذ</span>
                            ${syncBadgeHtml}
                        </div>
                        <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;font-size:11.5px;opacity:.8;margin-top:4px;">
                            <span>${escapeAttrSafe(order.createdAtText || "")}</span>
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
                        <div style="display:flex;align-items:center;gap:6px;">${UI_ICONS.user} <span>الاسم:</span> <strong>${escapeAttrSafe(order.customerName || "")}</strong></div>
                        <div style="display:flex;align-items:center;gap:6px;">${UI_ICONS.phone} <span>الهاتف:</span> <strong>${escapeAttrSafe(order.customerPhone || "")}</strong></div>
                        ${order.customerAddress ? `<div>العنوان: ${escapeAttrSafe(order.customerAddress)}</div>` : ""}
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
        const items = Array.isArray(order.items) ? order.items : [];
        const totalPieces = items.reduce((s, it) => s + (Math.max(1, Number(it.qty) || 1)), 0);
        const totalAmount = items.reduce((s, it) => s + computeSafeItemLineTotal(it), 0);
        return `
            <div class="order-card received caramel-cart-card">
                <div class="order-card-header" style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:6px;flex-wrap:wrap;">
                    <strong>طلب #${escapeAttrSafe(order.orderId)}</strong>
                    <span class="caramel-sync-pill synced">${UI_ICONS.checkCircle} مستلم (${escapeAttrSafe(order.receivedAtText || order.createdAtText || "مكتمل")})</span>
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
        const origHtml = btn.innerHTML;
        btn.innerHTML = renderCartAddButtonContent(true);
        btn.classList.add("added");
        setTimeout(() => {
            btn.innerHTML = origHtml || renderCartAddButtonContent(false);
            btn.classList.remove("added");
        }, 1100);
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
            cartItemsContainer.innerHTML = `
                <div class="cart-empty caramel-modern-empty">
                    <div class="caramel-modern-empty-icon">${UI_ICONS.bagEmpty}</div>
                    <div class="caramel-modern-empty-title">سلتك فارغة حالياً</div>
                    <div class="caramel-modern-empty-sub">أضف منتجاتك المفضلة لبدء تجهيز طلبك بسهولة.</div>
                </div>
            `;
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
                const noteInputHtml = `
                    <div class="caramel-note-wrap">
                        <span class="caramel-note-icon">${UI_ICONS.note}</span>
                        <input type="text" class="cart-item-note-input caramel-note-input-modern" value="${escapeAttrSafe(item.note || "")}" placeholder="ملاحظة لهذا المنتج (اختياري)..." onchange="updateCartItemOption(${index}, 'note', this.value)">
                    </div>
                `;

                return `
                    <div class="cart-item caramel-cart-card">
                        <div class="cart-item-top">
                            ${safeImg ? `<img class="caramel-item-img" src="${escapeAttrSafe(safeImg)}" alt="${escapeAttrSafe(item.title)}" onerror="handleProductImageError(this, '${escapeAttrSafe(item.id)}')">` : ""}
                            <div class="cart-item-info">
                                <div class="cart-item-title">${escapeAttrSafe(item.title)}</div>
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

function sendOrderToGoogleSheets(orderOrId) {
    const orderData = (typeof orderOrId === "string")
        ? getSyncedActiveOrders().find(o => String(o.orderId) === String(orderId))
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
    Object.entries(payload).forEach(([k, v]) => {
        if (v !== undefined && v !== null) {
            params.set(k, typeof v === "object" ? JSON.stringify(v) : String(v));
        }
    });

    const bodyString = params.toString();
    const controller = typeof AbortController !== "undefined" ? new AbortController() : null;
    const timeoutId = controller ? setTimeout(() => controller.abort(), 12000) : null;

    return fetch(webhookUrl, {
        method: "POST",
        mode: "no-cors",
        cache: "no-store",
        credentials: "omit",
        signal: controller ? controller.signal : undefined,
        headers: {
            "Content-Type": "application/x-www-form-urlencoded;charset=UTF-8"
        },
        body: bodyString
    })
        .then(() => {
            orderData.syncedToSheet = true;
            orderData.sheetError = "";
            orderData.lastSyncAt = new Date().toISOString();
            saveActiveOrders();
            return { ok: true, method: "fetch_form_params" };
        })
        .catch((err) => {
            try {
                if (typeof navigator !== "undefined" && typeof navigator.sendBeacon === "function") {
                    const blob = new Blob([bodyString], { type: "application/x-www-form-urlencoded;charset=UTF-8" });
                    const sent = navigator.sendBeacon(webhookUrl, blob);
                    if (sent) {
                        orderData.syncedToSheet = true;
                        orderData.sheetError = "";
                        orderData.lastSyncAt = new Date().toISOString();
                        saveActiveOrders();
                        return { ok: true, method: "send_beacon" };
                    }
                }
            } catch (_) {}

            const errMsg = String(err?.message || err || "network_error");
            orderData.syncedToSheet = false;
            orderData.sheetError = errMsg;
            saveActiveOrders();
            return { ok: false, error: errMsg };
        })
        .finally(() => {
            if (timeoutId) clearTimeout(timeoutId);
            if (orderKey) syncingOrderIds.delete(orderKey);
        });
}

async function testOrderWebhookNow() {
    const sampleOrder = {
        orderId: "TEST-" + Math.floor(1000 + Math.random() * 9000),
        createdAtText: new Date().toLocaleString("ar-EG"),
        stage: "confirmed",
        customerName: "اختبار متجر كارامل",
        customerPhone: "01000000000",
        customerAddress: "السويس - اختبار",
        locationUrl: "",
        items: [
            {
                id: "test-1",
                title: "منتج تجريبي",
                merchant: "متجر كارامل",
                qty: 1,
                price: 100
            }
        ]
    };
    const res = await sendOrderToGoogleSheets(sampleOrder);
    console.log("Webhook Test Result:", res);
    showSafeToast(res && res.ok ? "تم إرسال طلب الاختبار — راجع الجوجل شيت ✓" : "فشل إرسال طلب الاختبار");
    return res;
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
    syncingOrderIds.add(String(order.orderId));
    renderActiveOrdersSection();

    let emailOk = Boolean(order.emailSent);
    let emailErr = "";
    if (!emailOk) {
        const emailRes = await sendOrderNotificationEmail(order, "طلب جديد", "لا يوجد");
        emailOk = Boolean(emailRes && emailRes.ok);
        emailErr = emailOk ? "" : String(emailRes?.error || "email_error");
        order.emailSent = emailOk;
        order.emailError = emailErr;
        saveActiveOrders();
    }

    const sheetRes = await sendOrderToGoogleSheets(order);
    const sheetOk = Boolean(order.syncedToSheet || (sheetRes && sheetRes.ok));

    syncingOrderIds.delete(String(order.orderId));
    renderActiveOrdersSection();

    if (emailOk && sheetOk) {
        showSafeToast(`تم إرسال الطلب ${order.orderId} عبر الإيميل والجدول بنجاح ✓`);
    } else if (emailOk) {
        showSafeToast(`تم إرسال إيميل الطلب ${order.orderId} بنجاح ✓`);
    } else if (sheetOk) {
        showSafeToast(`تم تسجيل الطلب ${order.orderId} بالجدول — أعد محاولة الإيميل إذا لزم`);
    } else {
        showSafeToast(`تعذر إرسال الطلب ${order.orderId} الآن — تحقق من الاتصال`);
    }
}

async function retryUnsyncedActiveOrders(options = {}) {
    const silent = Boolean(options?.silent);
    if (isSyncingPendingOrders) return { attempted: 0, synced: 0 };

    const pendingOrders = getSyncedActiveOrders().filter(o => o && o.orderId && (!o.emailSent || !o.syncedToSheet));
    if (!pendingOrders.length) {
        if (!silent) showSafeToast("جميع الطلبات قيد التنفيذ مرسلة بالفعل ✓");
        return { attempted: 0, synced: 0 };
    }

    isSyncingPendingOrders = true;
    renderActiveOrdersSection();

    let syncedCount = 0;
    try {
        for (const order of pendingOrders) {
            let emailOk = Boolean(order.emailSent);
            if (!emailOk) {
                const emailRes = await sendOrderNotificationEmail(order, "طلب جديد", "لا يوجد");
                emailOk = Boolean(emailRes && emailRes.ok);
                order.emailSent = emailOk;
                order.emailError = emailOk ? "" : String(emailRes?.error || "email_error");
                saveActiveOrders();
            }
            const sheetRes = await sendOrderToGoogleSheets(order);
            const sheetOk = Boolean(order.syncedToSheet || (sheetRes && sheetRes.ok));
            if (emailOk || sheetOk) syncedCount += 1;
        }
    } finally {
        isSyncingPendingOrders = false;
        saveActiveOrders();
        renderActiveOrdersSection();
    }

    if (syncedCount > 0 && !silent) {
        showSafeToast(`تم إرسال ${syncedCount} طلب معلق بنجاح ✓`);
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
            sheetError: "",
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

        const emailPromise = sendOrderNotificationEmail(newActiveOrder, "طلب جديد", "لا يوجد")
            .then((res) => {
                const ok = Boolean(res && res.ok);
                newActiveOrder.emailSent = ok;
                newActiveOrder.emailError = ok ? "" : String(res?.error || "email_error");
                saveActiveOrders();
                return res;
            })
            .catch((err) => {
                const msg = String(err?.text || err?.message || err || "email_error");
                newActiveOrder.emailSent = false;
                newActiveOrder.emailError = msg;
                saveActiveOrders();
                return { ok: false, error: msg };
            });

        const sheetPromise = sendOrderToGoogleSheets(newActiveOrder)
            .then((res) => {
                const ok = Boolean(res && res.ok);
                newActiveOrder.syncedToSheet = ok;
                if (ok) newActiveOrder.sheetError = "";
                saveActiveOrders();
                return res;
            })
            .catch((err) => {
                console.error("[Sheet Send Error]:", err);
                return { ok: false };
            });

        Promise.all([emailPromise, sheetPromise]).then(([emailResult, sheetResult]) => {
            syncingOrderIds.delete(String(orderId));
            renderActiveOrdersSection();

            const emailOk = Boolean(emailResult && emailResult.ok);
            const sheetOk = Boolean(newActiveOrder.syncedToSheet || (sheetResult && sheetResult.ok));

            if (emailOk && sheetOk) {
                showSafeToast(`تم إرسال الطلب ${orderId} عبر الإيميل والجدول بنجاح ✓`);
            } else if (emailOk) {
                showSafeToast(`تم إرسال إيميل الطلب ${orderId} بنجاح ✓`);
            } else if (sheetOk) {
                showSafeToast(`تم تسجيل الطلب ${orderId} بالجدول — يمكنك إعادة إرسال الإيميل من الكارت`);
            } else {
                showSafeToast(`لم يصل إيميل الطلب ${orderId} — اضغط إعادة إرسال من الكارت`);
            }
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

    if (Array.isArray(window.OneSignalDeferred) || (window.OneSignal && typeof window.OneSignal === "object")) {
        let handledByOneSignal = false;
        const oneSignalPromise = new Promise(resolve => {
            const runWithOS = async (OneSignal) => {
                handledByOneSignal = true;
                try {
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
            } else if (window.OneSignalDeferred) {
                window.OneSignalDeferred.push(runWithOS);
            } else {
                resolve(false);
            }
        });

        const timeoutPromise = new Promise(resolve => setTimeout(() => resolve(false), 3500));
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
    });
    window.addEventListener("online", () => {
        retryUnsyncedActiveOrders({ silent: true });
    });

    const ensureModernCartRendered = () => {
        try { injectModernCartStyles(); } catch (_) {}
        try { updateCartUI(); } catch (_) {}
    };

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", ensureModernCartRendered, { once: true });
    } else {
        ensureModernCartRendered();
    }

    window.addEventListener("load", ensureModernCartRendered, { once: true });
}
