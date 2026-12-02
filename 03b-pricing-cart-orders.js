// ============================================================================
// 03b-pricing-cart-orders.js — PRICING, CART, ORDERS & CHECKOUT
// ============================================================================

const ORDERS_WEBAPP_URL = "https://script.google.com/macros/s/AKfycbyBcvFkOZWWeebWQJ9jCE9tZpycAVPa3LbwpK9grmLU5VY0OYi1zUseq9otMCdRtZ1j3g/exec";
const ORDER_NOTIFICATION_EMAIL = "mo3az.3azoz@gmail.com";

// رقم الواتساب الخاص بك بالصيغة الدولية بدون علامة +
const OWNER_WHATSAPP_NUMBER = "201055436305";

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
    if (configured && configured !== "201000000000") {
        return configured;
    }
    return getSafeWhatsAppNumber();
}

if (typeof safeLaunchWhatsApp !== "function") {
    function safeLaunchWhatsApp(url) {
        if (typeof launchWhatsAppTarget === "function") {
            launchWhatsAppTarget(url);
            return;
        }
        try {
            const opened = window.open(url, "_blank", "noopener,noreferrer");
            if (!opened) {
                window.location.href = url;
            }
        } catch (e) {
            window.location.href = url;
        }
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

    const unitPrice = typeof resolveEffectiveUnitPriceForQty === "function"
        ? resolveEffectiveUnitPriceForQty(product, selectedSize, addQty)
        : (Number(product.price) || 0);
    const itemKey = `${product.id}__${selectedSize || ""}__${selectedColor || ""}__${chosenImg}`;
    const existingItem = cart.find(item => (item.cartKey || item.id) === itemKey && (item.note || "") === (note || ""));
    if (existingItem) {
        existingItem.qty = (Number(existingItem.qty) || 1) + addQty;
        existingItem.price = typeof resolveEffectiveUnitPriceForQty === "function"
            ? resolveEffectiveUnitPriceForQty(product, selectedSize, existingItem.qty, existingItem.price)
            : existingItem.price;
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

    const totals = typeof getCartTotals === "function"
        ? getCartTotals()
        : {
            distinctCount: cart.length,
            totalPieces: cart.reduce((s, it) => s + (Number(it.qty) || 1), 0),
            totalAmount: cart.reduce((s, it) => s + ((Number(it.qty) || 1) * (Number(it.price) || 0)), 0)
        };
    const { distinctCount, totalPieces, totalAmount } = totals;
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
                const itemTotal = typeof getCartItemLineTotal === "function"
                    ? getCartItemLineTotal(item)
                    : (safeQty * (Number(item.price) || 0));
                const displayUnitPrice = Number((itemTotal / safeQty).toFixed(2));
                const safeImg = normImg(item.img);

                let sizeSelectHtml = "";
                if (variantCfg?.sizes?.length) {
                    const shortTag = variantCfg.shortTag || (typeof resolveCartOptionShortTag === "function" ? resolveCartOptionShortTag(product) : "المقاس");
                    const opts = variantCfg.sizes.map(sz => {
                        const lbl = typeof resolveSizeOptionLabel === "function" ? resolveSizeOptionLabel(sz) : String(sz);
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
    if (product && typeof resolveEffectiveUnitPriceForQty === "function") {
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
    const totalAmount = safeItems.reduce((sum, it) => {
        const lineTotal = typeof getCartItemLineTotal === "function"
            ? getCartItemLineTotal(it)
            : ((Math.max(1, Number(it.qty) || 1)) * (Number(it.price) || 0));
        return sum + lineTotal;
    }, 0);

    const lines = safeItems.map((item, idx) => {
        const qty = Math.max(1, Number(item.qty) || 1);
        const lineTotal = typeof getCartItemLineTotal === "function"
            ? getCartItemLineTotal(item)
            : (qty * (Number(item.price) || 0));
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
    const order = activeOrders.find(o => o.orderId === orderId) || receivedOrders.find(o => o.orderId === orderId);
    if (!order) {
        if (typeof showCaramelToast === "function") showCaramelToast("تعذر العثور على بيانات الطلب");
        return;
    }
    const waText = buildWhatsAppOrderMessage(order);
    const waUrl = `https://wa.me/${getOwnerWhatsAppTargetNumber()}?text=${encodeURIComponent(waText)}`;
    safeLaunchWhatsApp(waUrl);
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
    const totals = typeof getCartTotals === "function"
        ? getCartTotals()
        : {
            totalPieces: cart.reduce((s, it) => s + (Number(it.qty) || 1), 0),
            totalAmount: cart.reduce((s, it) => s + ((Number(it.qty) || 1) * (Number(it.price) || 0)), 0)
        };
    const { totalPieces, totalAmount } = totals;
    const lines = cart.map((item, i) => {
        const optionTag = typeof resolveCartOptionShortTag === "function"
            ? resolveCartOptionShortTag(prods.find(p => p.id === item.id))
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
    const orderId = typeof generateOrderNumber === "function" ? generateOrderNumber() : `ORD-${Date.now()}`;
    const nowText = new Date().toLocaleString("ar-EG", { hour: "2-digit", minute: "2-digit", day: "numeric", month: "short" });
    const coords = readGlobalState("customerLocationCoords", null);
    const locationUrl = coords ? `https://maps.google.com/?q=${coords.lat},${coords.lng}` : "";
    const snapshotItems = cart.map(item => ({ ...item }));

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

    const waText = buildWhatsAppOrderMessage({
        orderId,
        createdAtText: nowText,
        customerName,
        customerPhone,
        customerAddress,
        locationUrl,
        items: snapshotItems
    });
    const waTargetNumber = getOwnerWhatsAppTargetNumber();
    const waUrl = `https://wa.me/${waTargetNumber}?text=${encodeURIComponent(waText)}`;

    cart = [];
    saveCart();
    updateCartUI();
    switchCartOrdersTab("pending");
    if (typeof showCaramelToast === "function") showCaramelToast(`تم تسجيل الطلب ${orderId} وجاري فتح واتساب...`);

    safeLaunchWhatsApp(waUrl);

    if (typeof sendOrderToGoogleSheetsAndEmail === "function") {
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
                    showCaramelToast(`تم حفظ الطلب ${orderId} محلياً وتم تجهيز رسالة الواتساب`);
                }
            }
        });
    }
}

function openWhatsAppChatDirect() {
    const msg = encodeURIComponent("مرحباً متجر كارامل، أريد الاستفسار عن المنتجات والطلبات.");
    safeLaunchWhatsApp(`https://wa.me/${getSafeWhatsAppNumber()}?text=${msg}`);
}
