ط// ============================================================================
// 03b-pricing-cart-orders.js — PRICING, CART, ORDERS & CHECKOUT
// ============================================================================

const ORDERS_WEBAPP_URL = "https://script.google.com/macros/s/AKfycbzqaasBDtIE7ZmiZKn5dcllM25mol-9xhghQzFzjmk2ImxvY0KoEAB8SucGrAvGqhtQpA/exec";
const ORDER_NOTIFICATION_EMAIL = "mo3az.3azoz@gmail.com";

const CART_STORAGE_KEY_SAFE = typeof CART_STORAGE_KEY === "string" && CART_STORAGE_KEY.trim()
    ? CART_STORAGE_KEY
    : "caramel_cart_v1";
const ACTIVE_ORDERS_STORAGE_KEY_SAFE = typeof ACTIVE_ORDERS_STORAGE_KEY === "string" && ACTIVE_ORDERS_STORAGE_KEY.trim()
    ? ACTIVE_ORDERS_STORAGE_KEY
    : "caramel_active_orders_v1";
const RECEIVED_ORDERS_STORAGE_KEY_SAFE = typeof RECEIVED_ORDERS_STORAGE_KEY === "string" && RECEIVED_ORDERS_STORAGE_KEY.trim()
    ? RECEIVED_ORDERS_STORAGE_KEY
    : "caramel_received_orders_v1";
const CUSTOMER_PROFILE_KEY_SAFE = typeof CUSTOMER_PROFILE_KEY === "string" && CUSTOMER_PROFILE_KEY.trim()
    ? CUSTOMER_PROFILE_KEY
    : "caramel_customer_profile_v1";

let cart = [];
let activeOrders = [];
let receivedOrders = [];

if (typeof window !== "undefined") {
    window.customerLocationCoords = window.customerLocationCoords ?? null;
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

if (typeof resolveSizeOptionLabel !== "function") {
    function resolveSizeOptionLabel(sizeEntry) {
        if (sizeEntry === null || sizeEntry === undefined) return "";
        if (typeof sizeEntry === "string" || typeof sizeEntry === "number") {
            return String(sizeEntry).trim();
        }
        if (typeof sizeEntry === "object") {
            return String(sizeEntry.label || sizeEntry.name || sizeEntry.title || sizeEntry.value || sizeEntry.size || "").trim();
        }
        return "";
    }
}

if (typeof resolveUnitPriceWithVariant !== "function") {
    function resolveUnitPriceWithVariant(product, selectedSize = "", fallbackPrice = null) {
        const basePrice = fallbackPrice !== null && fallbackPrice !== undefined && !Number.isNaN(Number(fallbackPrice))
            ? Number(fallbackPrice)
            : (Number(product?.price) || 0);
        if (!product || typeof product !== "object") return basePrice;

        const targetLabel = resolveSizeOptionLabel(selectedSize).toLowerCase();
        if (!targetLabel) return basePrice;

        const parseEntryPrice = (entry) => {
            if (!entry) return 0;
            if (typeof entry === "object") {
                const rawP = entry.price ?? entry.cost ?? entry.amount ?? entry.salePrice;
                if (rawP !== undefined && rawP !== null && String(rawP).trim() !== "") {
                    return typeof parseNumericPrice === "function" ? parseNumericPrice(rawP) : (Number(rawP) || 0);
                }
            }
            const lbl = resolveSizeOptionLabel(entry);
            const match = lbl.match(/(\d+(?:\.\d+)?)\s*(?:جنيه| ج |egp)/i);
            if (match) {
                return typeof parseNumericPrice === "function" ? parseNumericPrice(match[1]) : (Number(match[1]) || 0);
            }
            return 0;
        };

        const listsToCheck = [
            product.priceOptions,
            product.variants,
            product.sizes,
            typeof getProductVariantConfig === "function" ? getProductVariantConfig(product)?.sizes : null
        ];

        for (const list of listsToCheck) {
            if (!Array.isArray(list)) continue;
            for (const item of list) {
                const lbl = resolveSizeOptionLabel(item).toLowerCase();
                if (!lbl) continue;
                if (lbl === targetLabel || lbl.startsWith(targetLabel + " ") || targetLabel.startsWith(lbl + " ")) {
                    const p = parseEntryPrice(item);
                    if (p > 0) return p;
                }
            }
        }

        return basePrice;
    }
}

if (typeof resolveEffectiveUnitPriceForQty !== "function") {
    function resolveEffectiveUnitPriceForQty(product, selectedSize = "", qty = 1, currentItemPrice = null) {
        const safeQty = Math.max(1, Number(qty) || 1);
        const variantUnit = resolveUnitPriceWithVariant(product, selectedSize, currentItemPrice ?? product?.price ?? 0);

        if (product && typeof product === "object") {
            const tiers = product.wholesaleTiers || product.bulkPricing || product.tiers;
            if (Array.isArray(tiers) && tiers.length) {
                const matchingTier = [...tiers]
                    .filter(t => t && (Number(t.minQty ?? t.qty ?? t.from ?? 0) <= safeQty))
                    .sort((a, b) => Number(b.minQty ?? b.qty ?? b.from ?? 0) - Number(a.minQty ?? a.qty ?? a.from ?? 0))[0];
                if (matchingTier) {
                    const rawTierPrice = matchingTier.unitPrice ?? matchingTier.price ?? matchingTier.amount;
                    const parsedTierPrice = typeof parseNumericPrice === "function"
                        ? parseNumericPrice(rawTierPrice)
                        : (Number(rawTierPrice) || 0);
                    if (parsedTierPrice > 0) return parsedTierPrice;
                }
            }
        }

        return variantUnit;
    }
}

if (typeof computeLineTotalForItem !== "function") {
    function computeLineTotalForItem(productOrItem, selectedSizeOrQty = "", qtyOrPrice = 1) {
        if (productOrItem && typeof productOrItem === "object" && "qty" in productOrItem && !("title" in productOrItem && "category" in productOrItem)) {
            const qty = Math.max(1, Number(productOrItem.qty) || 1);
            const price = Number(productOrItem.price) || 0;
            return qty * price;
        }
        const qty = Math.max(1, Number(qtyOrPrice) || 1);
        const unitPrice = resolveEffectiveUnitPriceForQty(productOrItem, selectedSizeOrQty, qty);
        return qty * unitPrice;
    }
}

if (typeof getCartItemLineTotal !== "function") {
    function getCartItemLineTotal(item) {
        if (!item || typeof item !== "object") return 0;
        const qty = Math.max(1, Number(item.qty) || 1);
        const price = Number(item.price) || 0;
        return qty * price;
    }
}

if (typeof getCartTotals !== "function") {
    function getCartTotals(targetCart = null) {
        const list = Array.isArray(targetCart) ? targetCart : (Array.isArray(cart) ? cart : []);
        const distinctCount = list.length;
        const totalPieces = list.reduce((sum, item) => sum + Math.max(1, Number(item?.qty) || 1), 0);
        const totalAmount = list.reduce((sum, item) => sum + getCartItemLineTotal(item), 0);
        return {
            distinctCount,
            totalPieces,
            totalAmount
        };
    }
}

if (typeof getSafeWhatsAppNumber !== "function") {
    function getSafeWhatsAppNumber() {
        if (typeof resolveDefaultWhatsAppNumber === "function") {
            const resolved = resolveDefaultWhatsAppNumber();
            if (resolved) return resolved;
        }
        if (typeof WHATSAPP_NUMBER === "string" && WHATSAPP_NUMBER.trim()) {
            return WHATSAPP_NUMBER.replace(/\D/g, "");
        }
        return "201000000000";
    }
}

if (typeof safeLaunchWhatsApp !== "function") {
    function safeLaunchWhatsApp(url) {
        if (typeof launchWhatsAppTarget === "function") {
            launchWhatsAppTarget(url);
            return;
        }
        window.open(url, "_blank", "noopener,noreferrer");
    }
}

if (typeof generateOrderNumber !== "function") {
    function generateOrderNumber() {
        const now = new Date();
        const yy = String(now.getFullYear()).slice(-2);
        const mm = String(now.getMonth() + 1).padStart(2, "0");
        const dd = String(now.getDate()).padStart(2, "0");
        const rnd = Math.floor(1000 + Math.random() * 9000);
        return `CRM-${yy}${mm}${dd}-${rnd}`;
    }
}

function extractImageFileName(rawSrc) {
    if (!rawSrc) return "";
    try {
        const clean = String(rawSrc).split("?")[0].split("#")[0].trim();
        if (!clean) return "";
        const parts = clean.split("/");
        return decodeURIComponent(parts[parts.length - 1] || "");
    } catch (e) {
        return String(rawSrc).split("/").pop() || "";
    }
}

function collectItemImageNames(item) {
    if (!item || typeof item !== "object") return [];
    const prods = readGlobalState("PRODUCTS", []);
    const matchedProd = Array.isArray(prods) ? prods.find(p => String(p.id) === String(item.id)) : null;

    const candidates = [];
    if (Array.isArray(item.images)) candidates.push(...item.images);
    if (Array.isArray(item.imgs)) candidates.push(...item.imgs);
    if (item.img) candidates.push(item.img);
    if (item.image) candidates.push(item.image);

    if (matchedProd) {
        if (Array.isArray(matchedProd.images)) candidates.push(...matchedProd.images);
        if (Array.isArray(matchedProd.imgs)) candidates.push(...matchedProd.imgs);
        if (matchedProd.img) candidates.push(matchedProd.img);
    }

    const names = [];
    candidates.forEach(src => {
        const fn = extractImageFileName(src);
        if (fn && !names.includes(fn)) names.push(fn);
    });
    return names;
}

function formatEnrichedOrderItems(items = []) {
    return (Array.isArray(items) ? items : []).map(item => {
        const qty = Math.max(1, Number(item.qty) || 1);
        const price = Number(item.price) || 0;
        const lineTotal = qty * price;
        const imageNames = collectItemImageNames(item);
        const primaryImageName = imageNames[0] || "";
        return {
            ...item,
            qty,
            price,
            lineTotal,
            imageName: primaryImageName,
            imageNames
        };
    });
}

async function sendOrderToGoogleSheetsAndEmail(orderPayload = {}) {
    const endpoint = typeof ORDERS_WEBAPP_URL === "string" ? ORDERS_WEBAPP_URL.trim() : "";
    if (!endpoint) {
        return { ok: false, reason: "missing_webapp_url" };
    }

    const enrichedItems = formatEnrichedOrderItems(orderPayload.items || []);
    const totalPieces = enrichedItems.reduce((sum, it) => sum + it.qty, 0);
    const totalAmount = enrichedItems.reduce((sum, it) => sum + it.lineTotal, 0);
    const allImageNames = [];
    enrichedItems.forEach(it => {
        (it.imageNames || []).forEach(fn => {
            if (fn && !allImageNames.includes(fn)) allImageNames.push(fn);
        });
    });

    const payload = {
        ...orderPayload,
        notificationEmail: orderPayload.notificationEmail || ORDER_NOTIFICATION_EMAIL || "",
        items: enrichedItems,
        imageNames: allImageNames,
        totalPieces,
        totalAmount,
        sentAtIso: new Date().toISOString()
    };

    try {
        await fetch(endpoint, {
            method: "POST",
            mode: "no-cors",
            headers: { "Content-Type": "text/plain;charset=utf-8" },
            body: JSON.stringify(payload)
        });
        return { ok: true, transport: "no-cors" };
    } catch (err) {
        try {
            if (typeof navigator !== "undefined" && typeof navigator.sendBeacon === "function") {
                const blob = new Blob([JSON.stringify(payload)], { type: "text/plain;charset=utf-8" });
                const beaconOk = navigator.sendBeacon(endpoint, blob);
                if (beaconOk) return { ok: true, transport: "beacon" };
            }
        } catch (beaconErr) {}
        return { ok: false, error: err && err.message ? err.message : String(err) };
    }
}

function loadCartFromStorage() {
    try {
        const savedCart = localStorage.getItem(CART_STORAGE_KEY_SAFE);
        if (!savedCart) return [];
        const parsed = JSON.parse(savedCart);
        return Array.isArray(parsed) ? parsed.filter(item => item && item.id) : [];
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
    try {
        localStorage.setItem(ACTIVE_ORDERS_STORAGE_KEY_SAFE, JSON.stringify(activeOrders));
    } catch (e) {}
    writeGlobalState("activeOrders", activeOrders);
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
    try {
        localStorage.setItem(RECEIVED_ORDERS_STORAGE_KEY_SAFE, JSON.stringify(receivedOrders));
    } catch (e) {}
    writeGlobalState("receivedOrders", receivedOrders);
}

cart = loadCartFromStorage();
activeOrders = loadActiveOrdersFromStorage();
receivedOrders = loadReceivedOrdersFromStorage();
writeGlobalState("cart", cart);
writeGlobalState("activeOrders", activeOrders);
writeGlobalState("receivedOrders", receivedOrders);

function saveCart() {
    try { localStorage.setItem(CART_STORAGE_KEY_SAFE, JSON.stringify(cart)); } catch (e) {}
    writeGlobalState("cart", cart);
    if (typeof bumpCatalogStateVersion === "function") bumpCatalogStateVersion();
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
        if (typeof showCaramelToast === "function") showCaramelToast("اكتب الاسم أو رقم التواصل أولاً");
        return;
    }

    saveCustomerProfileInputs(nameVal, phoneVal, addrVal);
    syncMyDataButtonBadge();
    toggleProfileEditorPanel(false);
    if (typeof showCaramelToast === "function") showCaramelToast("تم حفظ بياناتك بنجاح");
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
    else if (tabName === "pending") nextTab = "pending";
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

    syncCartTabFooterVisibility();
}

function addToCart(product, clickedBtnId = null, sourceBtnEl = null, qtyToAdd = 1, selectedSize = "", selectedColor = "", note = "", customImg = "") {
    if (!product) return;
    if (typeof trackProductInterest === "function") trackProductInterest(product, 3, true);
    const addQty = Math.max(1, Number(qtyToAdd) || 1);
    const chosenImg = typeof normalizeProductImageUrl === "function"
        ? normalizeProductImageUrl(customImg || product.img)
        : (customImg || product.img || "");

    const unitPrice = resolveEffectiveUnitPriceForQty(product, selectedSize, addQty);
    const itemKey = `${product.id}__${selectedSize || ""}__${selectedColor || ""}__${chosenImg}`;
    const existingItem = cart.find(item => (item.cartKey || item.id) === itemKey && (item.note || "") === (note || ""));
    if (existingItem) {
        existingItem.qty = (Number(existingItem.qty) || 1) + addQty;
        existingItem.price = resolveEffectiveUnitPriceForQty(product, selectedSize, existingItem.qty, existingItem.price);
        if (chosenImg) existingItem.img = chosenImg;
    } else {
        cart.push({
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
    if (typeof showCaramelToast === "function") showCaramelToast(`تمت إضافة "${product.title}" إلى السلة`);
}

function updateCartUI() {
    const prods = readGlobalState("PRODUCTS", []);
    const cartItemsContainer = document.getElementById("cartItemsContainer");
    const cartTotalAmount = document.getElementById("cartTotalAmount");
    const bottomCartCount = document.getElementById("bottomCartCount");
    const distinctCountEl = document.getElementById("cartDistinctCount");
    const totalPiecesEl = document.getElementById("cartTotalPieces");
    const currentCartBadge = document.getElementById("currentCartCountBadge");
    const currentCartChip = document.getElementById("currentCartPageChip");

    const { distinctCount, totalPieces, totalAmount } = getCartTotals();
    const fmtPrice = typeof formatPriceNumber === "function" ? formatPriceNumber : (n => String(n));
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
        if (cart.length === 0) {
            cartItemsContainer.innerHTML = `<div class="cart-empty">سلتك فارغة حالياً — أضف منتجات لبدء طلبك.</div>`;
        } else {
            cartItemsContainer.innerHTML = cart.map((item, index) => {
                const product = prods.find(p => p.id === item.id);
                const variantCfg = typeof getProductVariantConfig === "function" ? getProductVariantConfig(product) : null;
                const safeQty = Math.max(1, Number(item.qty) || 1);
                const itemTotal = getCartItemLineTotal(item);
                const displayUnitPrice = Number((itemTotal / safeQty).toFixed(2));
                const safeImg = normImg(item.img);

                let sizeSelectHtml = "";
                if (variantCfg?.sizes?.length) {
                    const shortTag = variantCfg.shortTag || (typeof resolveCartOptionShortTag === "function" ? resolveCartOptionShortTag(product) : "المقاس");
                    const opts = variantCfg.sizes.map(sz => {
                        const lbl = resolveSizeOptionLabel(sz);
                        return `<option value="${escapeHtmlAttr(lbl)}" ${item.selectedSize === lbl ? "selected" : ""}>${escapeHtmlAttr(lbl)}</option>`;
                    }).join("");
                    sizeSelectHtml = `<select class="cart-option-select" onchange="updateCartItemOption(${index}, 'size', this.value)" aria-label="${escapeHtmlAttr(shortTag)}"><option value="">${escapeHtmlAttr(shortTag)}</option>${opts}</select>`;
                }

                let colorSelectHtml = "";
                if (variantCfg?.colors?.length) {
                    const opts = variantCfg.colors.map(col => `<option value="${escapeHtmlAttr(col)}" ${item.selectedColor === col ? "selected" : ""}>${escapeHtmlAttr(col)}</option>`).join("");
                    colorSelectHtml = `<select class="cart-option-select" onchange="updateCartItemOption(${index}, 'color', this.value)" aria-label="اللون"><option value="">اللون</option>${opts}</select>`;
                }

                const optionsRowHtml = (sizeSelectHtml || colorSelectHtml) ? `<div class="cart-item-options">${sizeSelectHtml}${colorSelectHtml}</div>` : "";
                const noteInputHtml = `<input type="text" class="cart-item-note-input" value="${escapeHtmlAttr(item.note || "")}" placeholder="ملاحظة لهذا المنتج (اختياري)..." onchange="updateCartItemOption(${index}, 'note', this.value)">`;

                return `
                    <div class="cart-item">
                        <div class="cart-item-top">
                            ${safeImg ? `<img src="${escapeHtmlAttr(safeImg)}" alt="${escapeHtmlAttr(item.title)}" onerror="handleProductImageError(this, '${escapeHtmlAttr(item.id)}')">` : ""}
                            <div class="cart-item-info">
                                <div class="cart-item-title">${escapeHtmlAttr(item.title)}</div>
                                <div class="cart-item-price">${fmtPrice(itemTotal)} جنيه</div>
                                <div class="cart-item-sub">${safeQty} × ${fmtPrice(displayUnitPrice)} جنيه</div>
                            </div>
                            <div class="qty-controls">
                                <button type="button" class="qty-btn" onclick="changeQty(${index}, 1)">+</button>
                                <span class="qty-val">${item.qty}</span>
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

    if (typeof renderActiveOrdersSection === "function") renderActiveOrdersSection();
    if (typeof renderReceivedOrdersSection === "function") renderReceivedOrdersSection();
    if (typeof updateAppendModeBanner === "function") updateAppendModeBanner();
    syncCartTabFooterVisibility();
}

function syncCartItemWholesaleOrUnitPrice(item) {
    if (!item) return;
    const prods = readGlobalState("PRODUCTS", []);
    const qty = Math.max(1, Number(item.qty) || 1);
    const product = Array.isArray(prods) ? prods.find(p => p.id === item.id) : null;
    if (product) {
        item.price = resolveEffectiveUnitPriceForQty(product, item.selectedSize, qty, item.price);
    }
}

function updateCartItemOption(index, field, value) {
    const item = cart[index];
    if (!item) return;
    if (field === "size") {
        item.selectedSize = value;
        syncCartItemWholesaleOrUnitPrice(item);
    } else if (field === "color") item.selectedColor = value;
    else if (field === "note") item.note = value;
    saveCart();
    updateCartUI();
}

function changeQty(index, delta) {
    if (!cart[index]) return;
    const newQty = (Number(cart[index].qty) || 1) + delta;
    if (newQty <= 0) cart.splice(index, 1);
    else {
        cart[index].qty = newQty;
        syncCartItemWholesaleOrUnitPrice(cart[index]);
    }
    saveCart();
    updateCartUI();
}

function removeItem(index) {
    if (!cart[index]) return;
    cart.splice(index, 1);
    saveCart();
    updateCartUI();
}

function clearCart() {
    if (!cart.length) return;
    if (typeof openConfirmModal === "function") {
        openConfirmModal("تفريغ السلة", "هل تريد تفريغ جميع المنتجات من السلة الحالية؟", () => {
            cart = [];
            saveCart();
            updateCartUI();
            if (typeof showCaramelToast === "function") showCaramelToast("تم تفريغ السلة");
        }, "تفريغ");
    } else {
        cart = [];
        saveCart();
        updateCartUI();
    }
}

function copyOrderSummaryText() {
    if (!cart.length) {
        if (typeof showCaramelToast === "function") showCaramelToast("السلة فارغة — أضف منتجات أولاً");
        return;
    }
    const prods = readGlobalState("PRODUCTS", []);
    const name = (document.getElementById("checkoutCustomerName")?.value || "").trim();
    const phone = (document.getElementById("checkoutCustomerPhone")?.value || "").trim();
    const addr = (document.getElementById("checkoutCustomerAddress")?.value || "").trim();
    const fmtPrice = typeof formatPriceNumber === "function" ? formatPriceNumber : (n => String(n));
    const { totalPieces, totalAmount } = getCartTotals();
    const lines = cart.map((item, i) => {
        const optionTag = typeof resolveCartOptionShortTag === "function"
            ? resolveCartOptionShortTag(prods.find(p => p.id === item.id))
            : "المقاس";
        const imgNames = collectItemImageNames(item);
        const opts = [
            item.selectedSize ? `${optionTag}: ${item.selectedSize}` : "",
            item.selectedColor ? `لون: ${item.selectedColor}` : "",
            item.note ? `ملاحظة: ${item.note}` : "",
            imgNames.length ? `صور: ${imgNames.join(", ")}` : ""
        ].filter(Boolean).join(" | ");
        return `${i + 1}. ${item.title} (${item.qty} × ${fmtPrice(item.price)} ج)${opts ? ` — ${opts}` : ""}`;
    });
    let summary = `ملخص طلب متجر كارامل:\n${lines.join("\n")}\nعدد القطع: ${totalPieces}\nالإجمالي: ${fmtPrice(totalAmount)} جنيه`;
    if (name) summary += `\nالاسم: ${name}`;
    if (phone) summary += `\nالهاتف: ${phone}`;
    if (addr) summary += `\nالعنوان: ${addr}`;

    if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(summary)
            .then(() => { if (typeof showCaramelToast === "function") showCaramelToast("تم نسخ ملخص الطلب ✓"); })
            .catch(() => { if (typeof showCaramelToast === "function") showCaramelToast("تعذر النسخ التلقائي"); });
    } else if (typeof showCaramelToast === "function") {
        showCaramelToast("تم تجهيز ملخص الطلب");
    }
}

function checkoutOnWhatsApp() {
    if (!cart.length) {
        if (typeof showCaramelToast === "function") showCaramelToast("سلتك فارغة! أضف منتجات أولاً.");
        return;
    }

    const nameInput = document.getElementById("checkoutCustomerName");
    const phoneInput = document.getElementById("checkoutCustomerPhone");
    const addrInput = document.getElementById("checkoutCustomerAddress");
    const customerName = nameInput?.value.trim() || "";
    const customerPhone = phoneInput?.value.trim() || "";
    const customerAddress = addrInput?.value.trim() || "";

    if (!customerName || !customerPhone) {
        toggleProfileEditorPanel(true);
        if (typeof showCaramelToast === "function") showCaramelToast("برجاء إدخال الاسم ورقم التواصل أولاً");
        if (!customerName && nameInput) nameInput.focus();
        else if (!customerPhone && phoneInput) phoneInput.focus();
        return;
    }

    saveCustomerProfileInputs(customerName, customerPhone, customerAddress);
    const orderId = generateOrderNumber();
    const nowText = new Date().toLocaleString("ar-EG", { hour: "2-digit", minute: "2-digit", day: "numeric", month: "short" });
    const coords = readGlobalState("customerLocationCoords", null);
    const locationUrl = coords ? `https://maps.google.com/?q=${coords.lat},${coords.lng}` : "";
    const snapshotItems = formatEnrichedOrderItems(cart);

    const newActiveOrder = {
        orderId,
        createdAtText: nowText,
        updatedAtText: nowText,
        stage: "confirmed",
        sentAt: Date.now(),
        customerName,
        customerPhone,
        customerAddress,
        locationUrl,
        items: snapshotItems
    };

    activeOrders.unshift(newActiveOrder);
    writeGlobalState("activeOrders", activeOrders);
    const expandedSet = readGlobalState("expandedOrderIds", new Set());
    if (expandedSet && typeof expandedSet.add === "function") {
        expandedSet.add(orderId);
        writeGlobalState("expandedOrderIds", expandedSet);
    }
    saveActiveOrders();

    cart = [];
    saveCart();
    updateCartUI();
    switchCartOrdersTab("pending");
    if (typeof showCaramelToast === "function") showCaramelToast(`تم تسجيل الطلب ${orderId} بنجاح ✓`);

    sendOrderToGoogleSheetsAndEmail({
        orderId,
        customerName,
        customerPhone,
        customerAddress,
        locationUrl,
        items: snapshotItems,
        action: "new_order",
        statusLabel: "طلب جديد مؤكد"
    }).then(res => {
        if (!res || !res.ok) {
            if (typeof showCaramelToast === "function") {
                showCaramelToast(`تم حفظ الطلب ${orderId} محلياً، ويمكنك إرساله عبر واتساب للتأكيد`);
            }
        }
    });
}

function openWhatsAppChatDirect() {
    const msg = encodeURIComponent("مرحباً متجر كارامل، أريد الاستفسار عن المنتجات والطلبات.");
    safeLaunchWhatsApp(`https://wa.me/${getSafeWhatsAppNumber()}?text=${msg}`);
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
        showCaramelToast("الإشعارات محظورة من إعدادات المتصفح أو الجهاز — فعّلها من الإعدادات أولاً");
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
                        showCaramelToast("الإشعارات مفعّلة بالفعل ✓");
                        resolve(true);
                        return;
                    }
                    const ok = await ensureOneSignalSubscription(OneSignal);
                    if (ok) {
                        setUserPushSubscribed(true);
                        setPushPillCollapsed(false);
                        syncPushButtonState();
                        showCaramelToast("تم تفعيل إشعارات متجر كارامل بنجاح!");
                        resolve(true);
                    } else if (getNativeNotificationPermission() === "denied") {
                        showCaramelToast("تم رفض الإشعارات من المتصفح");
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
        showCaramelToast("المتصفح لا يدعم الإشعارات — افتح الموقع في Safari أو Chrome أو أضفه للشاشة الرئيسية");
        return;
    }

    try {
        const permission = await Notification.requestPermission();
        if (permission === "granted") {
            setUserPushSubscribed(true);
            setPushPillCollapsed(false);
            syncPushButtonState();
            showCaramelToast("تم تفعيل إشعارات متجر كارامل بنجاح!");
        } else if (permission === "denied") {
            showCaramelToast("تم رفض الإشعارات من إعدادات المتصفح");
        } else {
            showCaramelToast("لم يتم تأكيد إذن الإشعارات");
        }
    } catch (e) {
        showCaramelToast("تعذر طلب إذن الإشعارات حالياً");
    }
}

const LIVE_SYNC_INTERVAL_MS = 60000;
let liveSyncInFlight = false;
let liveSyncQueued = false;
let lastKnownCatalogSig = "";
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
    return Boolean(
        document.getElementById("cartDrawer")?.classList.contains("open") ||
        document.getElementById("catsDrawer")?.classList.contains("open") ||
        document.getElementById("imageModal")?.classList.contains("open") ||
        document.getElementById("productOptionModal")?.classList.contains("open") ||
        document.getElementById("confirmActionModal")?.classList.contains("open") ||
        document.getElementById("serviceInfoModal")?.classList.contains("open") ||
        document.getElementById("becomeMerchantModal")?.classList.contains("open")
    );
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
        const prevSig = lastKnownCatalogSig || getCatalogChangeSignature(beforeProds);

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
        liveSyncQueued = false;

        if (prevSig !== "empty" && nextSig !== prevSig) {
            const addedItems = afterProds.filter(p => !beforeIds.has(String(p.id)));
            const curCat = readGlobalState("currentCategory", "all");

            if (typeof renderSpotlightBoxes === "function") {
                renderSpotlightBoxes();
            }
            if (typeof renderProducts === "function" && !isModalOrDrawerBlockingRender() && !isUserActivelyScrolling()) {
                renderProducts(curCat, { preserveScroll: true });
            }

            if (typeof showCaramelToast === "function") {
                if (addedItems.length > 0) {
                    showCaramelToast(
                        addedItems.length === 1
                            ? `تمت إضافة منتج جديد: ${addedItems[0].title}`
                            : `تمت إضافة ${addedItems.length} منتجات جديدة للمتجر`
                    );
                } else {
                    showCaramelToast("تم تحديث المنتجات تلقائياً");
                }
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
    const base = typeof getStorefrontBaseUrl === "function"
        ? getStorefrontBaseUrl()
        : window.location.href;
    const url = new URL(base, window.location.origin);
    url.searchParams.delete("product");
    url.searchParams.delete("item");
    if (prodId) {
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
    if (typeof showCaramelToast === "function") {
        showCaramelToast(copied ? "تم نسخ رابط المنتج ✓" : shareText);
    }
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

(function ensureCardTopShareIconStyles() {
    if (typeof document === "undefined") return;
    if (document.getElementById("caramelCardTopShareStyles")) return;
    const style = document.createElement("style");
    style.id = "caramelCardTopShareStyles";
    style.textContent = `
        .product-card .card-top-actions {
            position: absolute;
            top: 8px;
            left: 8px;
            z-index: 4;
            display: flex;
            flex-direction: column;
            align-items: center;
            gap: 6px;
        }
        .product-card .card-top-actions .fav-toggle-btn {
            position: static !important;
            top: auto !important;
            left: auto !important;
            right: auto !important;
            margin: 0 !important;
        }
        .product-card .share-icon-btn {
            width: 32px;
            height: 32px;
            border-radius: 50%;
            border: 1px solid rgba(0, 0, 0, 0.08);
            background: rgba(255, 255, 255, 0.92);
            color: #222;
            display: inline-flex;
            align-items: center;
            justify-content: center;
            cursor: pointer;
            padding: 0;
            box-shadow: 0 2px 8px rgba(0, 0, 0, 0.14);
            transition: transform 0.18s ease, background-color 0.18s ease, color 0.18s ease;
        }
        .product-card .share-icon-btn:hover {
            transform: scale(1.06);
            background: #ffffff;
        }
        .product-card .share-icon-btn svg {
            width: 15px;
            height: 15px;
            display: block;
        }
    `;
    document.head.appendChild(style);
})();
