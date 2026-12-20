// ============================================================================
// 03c-modals-navigation-push-sync.js — MODALS, NAVIGATION, PUSH & LIVE SYNC
// ============================================================================

const MODAL_ICONS = {
    bagAdd: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z"></path><path d="M3 6h18"></path><path d="M16 10a4 4 0 0 1-8 0"></path></svg>`,
    prevArrow: `<svg viewBox="0 0 24 24" aria-hidden="true"><polyline points="9 18 15 12 9 6"></polyline></svg>`,
    nextArrow: `<svg viewBox="0 0 24 24" aria-hidden="true"><polyline points="15 18 9 12 15 6"></polyline></svg>`,
    shareLink: `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="18" cy="5" r="3"></circle><circle cx="6" cy="12" r="3"></circle><circle cx="18" cy="19" r="3"></circle><line x1="8.59" y1="13.51" x2="15.42" y2="17.49"></line><line x1="15.41" y1="6.51" x2="8.59" y2="10.49"></line></svg>`,
    whatsapp: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"></path></svg>`
};

function injectModalIconStyles() {
    if (typeof document === "undefined" || document.getElementById("caramelModalIconStyles")) return;
    const style = document.createElement("style");
    style.id = "caramelModalIconStyles";
    style.textContent = `
        .option-confirm-btn,
        .preview-action-btn,
        .preview-nav-btn {
            display: inline-flex;
            align-items: center;
            justify-content: center;
            gap: 7px;
        }
        .option-confirm-btn .add-cart-icon,
        .preview-action-btn .preview-btn-icon,
        .preview-nav-btn svg {
            display: inline-flex;
            align-items: center;
            justify-content: center;
            width: 16px;
            height: 16px;
            flex-shrink: 0;
        }
        .option-confirm-btn svg,
        .preview-action-btn svg,
        .preview-nav-btn svg {
            width: 100%;
            height: 100%;
            fill: none;
            stroke: currentColor;
            stroke-width: 2.1;
            stroke-linecap: round;
            stroke-linejoin: round;
        }
    
        /* Christmas styling for modals & image preview */
        #imageModal.open .modal-content,
        #productOptionModal.open .option-modal-card {
            border-color: rgba(245, 158, 11, 0.55) !important;
            box-shadow: 0 22px 60px rgba(185, 28, 28, 0.16), 0 0 0 1px rgba(220, 38, 38, 0.2) !important;
        }
        .caramel-xmas-modal-badge {
            display: inline-flex;
            align-items: center;
            gap: 5px;
            padding: 3px 10px;
            border-radius: 999px;
            font-size: 11px;
            font-weight: 800;
            background: linear-gradient(135deg, rgba(185, 28, 28, 0.16), rgba(22, 101, 52, 0.16));
            border: 1px solid rgba(245, 158, 11, 0.45);
            color: #b91c1c;
            margin-bottom: 6px;
        }
        html.dark-mode .caramel-xmas-modal-badge,
        body.dark-mode .caramel-xmas-modal-badge {
            color: #fca5a5;
        }
        .preview-thumb-btn.active {
            border-color: #f59e0b !important;
            box-shadow: 0 0 0 2px rgba(220, 38, 38, 0.25);
        }
    `;
    document.head.appendChild(style);
}


function ensureModalChristmasBadge(containerId, badgeId) {
    if (typeof document === "undefined") return;
    const container = document.getElementById(containerId);
    if (!container || document.getElementById(badgeId)) return;
    const badge = document.createElement("div");
    badge.id = badgeId;
    badge.className = "caramel-xmas-modal-badge";
    badge.innerHTML = `<span>🎄</span><span>عرض الكريسماس</span>`;
    container.prepend(badge);
}

function hydrateModalStaticIcons() {
    injectModalIconStyles();

    const prevBtn = document.getElementById("previewPrevBtn");
    const nextBtn = document.getElementById("previewNextBtn");
    if (prevBtn && !prevBtn.querySelector("svg")) {
        prevBtn.innerHTML = MODAL_ICONS.prevArrow;
    }
    if (nextBtn && !nextBtn.querySelector("svg")) {
        nextBtn.innerHTML = MODAL_ICONS.nextArrow;
    }

    const optionConfirmBtn = document.querySelector("#productOptionModal .option-confirm-btn");
    if (optionConfirmBtn && !optionConfirmBtn.querySelector(".add-cart-icon")) {
        optionConfirmBtn.innerHTML = `<span class="add-cart-icon">${MODAL_ICONS.bagAdd}</span><span>تأكيد وإضافة للسلة</span>`;
    }

    const copyLinkBtn = document.getElementById("previewCopyLinkBtn");
    if (copyLinkBtn && !copyLinkBtn.querySelector(".preview-btn-icon")) {
        const label = (copyLinkBtn.textContent || "مشاركة الرابط").trim();
        copyLinkBtn.innerHTML = `<span class="preview-btn-icon">${MODAL_ICONS.shareLink}</span><span>${escapeHtmlAttr(label)}</span>`;
    }

    const addBtn = document.getElementById("previewAddToCartBtn");
    if (addBtn && !addBtn.querySelector(".preview-btn-icon")) {
        const label = (addBtn.textContent || "أضف للسلة").trim();
        addBtn.innerHTML = `<span class="preview-btn-icon">${MODAL_ICONS.bagAdd}</span><span>${escapeHtmlAttr(label)}</span>`;
    }

    const waBtn = document.getElementById("previewWhatsAppBtn");
    if (waBtn && !waBtn.querySelector(".preview-btn-icon")) {
        const label = (waBtn.textContent || "طلب عبر واتساب").trim();
        waBtn.innerHTML = `<span class="preview-btn-icon">${MODAL_ICONS.whatsapp}</span><span>${escapeHtmlAttr(label)}</span>`;
    }
}

function readOverlayGlobal(key, fallbackVal) {
    if (typeof readGlobalState === "function") return readGlobalState(key, fallbackVal);
    return typeof window[key] !== "undefined" ? window[key] : fallbackVal;
}

function writeOverlayGlobal(key, val) {
    if (typeof writeGlobalState === "function") {
        writeGlobalState(key, val);
    } else {
        window[key] = val;
    }
}

function getOverlayStackSafe() {
    if (typeof window.overlayStack === "undefined" || !Array.isArray(window.overlayStack)) {
        window.overlayStack = [];
    }
    return window.overlayStack;
}

function setOverlayStackSafe(nextStack) {
    window.overlayStack = Array.isArray(nextStack) ? nextStack : [];
}

function getCartSafe() {
    if (typeof window.cart === "undefined" || !Array.isArray(window.cart)) {
        window.cart = [];
    }
    return window.cart;
}

function setCartSafe(nextCart) {
    window.cart = Array.isArray(nextCart) ? nextCart : [];
}

function getActiveOrdersSafe() {
    if (typeof window.activeOrders === "undefined" || !Array.isArray(window.activeOrders)) {
        window.activeOrders = [];
    }
    return window.activeOrders;
}

function setActiveOrdersSafe(nextOrders) {
    window.activeOrders = Array.isArray(nextOrders) ? nextOrders : [];
}

function pulseBottomNavButton(btnId) {
    const btn = document.getElementById(btnId);
    if (!btn) return;
    btn.classList.remove("pop");
    void btn.offsetWidth;
    btn.classList.add("pop");
    setTimeout(() => btn.classList.remove("pop"), 300);
}

let suppressHistoryStep = false;
let pushedHistoryDepth = 0;
let historyReleaseTimer = null;

function releaseHistorySuppressionAfterPop(delayMs = 140) {
    if (historyReleaseTimer) {
        clearTimeout(historyReleaseTimer);
    }
    historyReleaseTimer = setTimeout(() => {
        suppressHistoryStep = false;
        historyReleaseTimer = null;
    }, delayMs);
}

function pushOverlayState(name) {
    const currentStack = getOverlayStackSafe().filter(n => n !== name);
    currentStack.push(name);
    setOverlayStackSafe(currentStack);
    if (!suppressHistoryStep) {
        try {
            history.pushState({ caramelOverlay: name, ts: Date.now() }, "");
            pushedHistoryDepth += 1;
        } catch (e) {}
    }
}

function removeOverlayState(name) {
    const currentStack = getOverlayStackSafe().filter(n => n !== name);
    setOverlayStackSafe(currentStack);
    if (!suppressHistoryStep && pushedHistoryDepth > 0) {
        pushedHistoryDepth = Math.max(0, pushedHistoryDepth - 1);
        suppressHistoryStep = true;
        try {
            history.back();
        } catch (e) {
            suppressHistoryStep = false;
        }
        releaseHistorySuppressionAfterPop(140);
    }
}

const OVERLAY_ELEMENT_MAP = [
    { name: "cart", id: "cartDrawer" },
    { name: "cats", id: "catsDrawer" },
    { name: "image", id: "imageModal" },
    { name: "option", id: "productOptionModal" },
    { name: "serviceInfo", id: "serviceInfoModal" },
    { name: "becomeMerchant", id: "becomeMerchantModal" },
    { name: "confirm", id: "confirmActionModal" },
    { name: "realRating", id: "caramelRealRatingModal" }
];

function isAnyOverlayOpen() {
    return OVERLAY_ELEMENT_MAP.some(item => {
        const el = document.getElementById(item.id);
        if (!el) return false;
        if (item.id === "caramelRealRatingModal") {
            return el.classList.contains("open") && el.style.display !== "none";
        }
        return el.classList.contains("open");
    });
}

function syncBodyScrollLock() {
    if (isAnyOverlayOpen()) document.body.classList.add("modal-open");
    else document.body.classList.remove("modal-open");
}

function closeOverlayByName(name, fromPopState = true) {
    if (name === "cart") closeCart(fromPopState);
    else if (name === "cats") closeCategoriesDrawer(fromPopState);
    else if (name === "image") closeImageModal(fromPopState);
    else if (name === "option") closeProductOptionModal(fromPopState);
    else if (name === "realRating") {
        const rModal = document.getElementById("caramelRealRatingModal");
        if (rModal) {
            rModal.classList.remove("open");
            rModal.style.display = "none";
        }
        syncBodyScrollLock();
    } else if (name === "serviceInfo") {
        if (typeof closeServiceInfoModal === "function") closeServiceInfoModal(fromPopState);
    } else if (name === "becomeMerchant") {
        if (typeof closeBecomeMerchantModal === "function") closeBecomeMerchantModal(fromPopState);
    } else if (name === "confirm") {
        if (typeof closeConfirmModal === "function") closeConfirmModal(fromPopState, true);
    }
}

function closeTopOverlay(fromPopState = false) {
    const stack = getOverlayStackSafe();
    let topName = stack.length ? stack.pop() : "";
    setOverlayStackSafe(stack);

    if (!topName) {
        const openItem = OVERLAY_ELEMENT_MAP.find(item => {
            const el = document.getElementById(item.id);
            if (!el) return false;
            if (item.id === "caramelRealRatingModal") {
                return el.classList.contains("open") && el.style.display !== "none";
            }
            return el.classList.contains("open");
        });
        if (openItem) topName = openItem.name;
    }

    if (!topName) {
        syncBodyScrollLock();
        return false;
    }

    const prevSuppress = suppressHistoryStep;
    suppressHistoryStep = true;
    try {
        closeOverlayByName(topName, true);
    } finally {
        setTimeout(() => {
            suppressHistoryStep = prevSuppress;
        }, 120);
    }
    syncBodyScrollLock();
    return true;
}

if (!window.__caramelOverlayPopstateBound) {
    window.__caramelOverlayPopstateBound = true;
    window.addEventListener("popstate", () => {
        if (pushedHistoryDepth > 0) {
            pushedHistoryDepth = Math.max(0, pushedHistoryDepth - 1);
        }
        if (suppressHistoryStep) {
            releaseHistorySuppressionAfterPop(60);
            return;
        }
        const stack = getOverlayStackSafe();
        if (stack.length > 0 || isAnyOverlayOpen()) {
            closeTopOverlay(true);
        }
    });
}

function closeAllOverlays() {
    const prevSuppress = suppressHistoryStep;
    suppressHistoryStep = true;
    try {
        let safetyCounter = 0;
        while (getOverlayStackSafe().length > 0 && safetyCounter < 20) {
            closeTopOverlay(true);
            safetyCounter += 1;
        }
        OVERLAY_ELEMENT_MAP.forEach(item => closeOverlayByName(item.name, true));
        setOverlayStackSafe([]);
    } finally {
        releaseHistorySuppressionAfterPop(140);
        if (!historyReleaseTimer) suppressHistoryStep = prevSuppress;
        syncBodyScrollLock();
    }
}

function openCart() {
    closeCategoriesDrawer(true);
    if (typeof loadCustomerProfileToInputs === "function") loadCustomerProfileToInputs();
    updateCartUI();
    const curTab = readOverlayGlobal("activeCartOrdersTab", "cart");
    if (typeof switchCartOrdersTab === "function") switchCartOrdersTab(curTab);
    document.getElementById("cartDrawer")?.classList.add("open");
    document.getElementById("cartBackdrop")?.classList.add("open");
    syncBodyScrollLock();
    pushOverlayState("cart");
}

function closeCart(fromPopState = false) {
    document.getElementById("cartDrawer")?.classList.remove("open");
    if (!document.getElementById("catsDrawer")?.classList.contains("open")) {
        document.getElementById("cartBackdrop")?.classList.remove("open");
    }
    syncBodyScrollLock();
    if (!fromPopState) removeOverlayState("cart");
}

function openCategoriesDrawer() {
    closeCart(true);
    if (typeof renderSideCategoriesList === "function") renderSideCategoriesList();
    document.getElementById("catsDrawer")?.classList.add("open");
    document.getElementById("catsBackdrop")?.classList.add("open");
    syncBodyScrollLock();
    pushOverlayState("cats");
}

function closeCategoriesDrawer(fromPopState = false) {
    document.getElementById("catsDrawer")?.classList.remove("open");
    if (!document.getElementById("cartDrawer")?.classList.contains("open")) {
        document.getElementById("catsBackdrop")?.classList.remove("open");
    }
    syncBodyScrollLock();
    if (!fromPopState) removeOverlayState("cats");
}

function openCurrentCardPreview(imgBoxEl, productId) {
    const prods = readOverlayGlobal("PRODUCTS", []);
    const card = imgBoxEl ? imgBoxEl.closest(".product-card") : null;
    const product = prods.find(p => p.id === productId);
    const activeSrc = typeof getActiveCardImageSrc === "function"
        ? getActiveCardImageSrc(card, product)
        : normalizeProductImageUrl(product?.img || "");
    openImageModal(activeSrc, productId);
}

function openWhatsAppFromModal(waUrl) {
    if (!waUrl) return;
    if (typeof launchWhatsAppTarget === "function") {
        launchWhatsAppTarget(waUrl);
    } else if (typeof openWhatsAppUrlDirect === "function") {
        openWhatsAppUrlDirect(waUrl);
    } else {
        window.open(waUrl, "_blank", "noopener,noreferrer");
    }
}

function syncPreviewGalleryUI() {
    hydrateModalStaticIcons();
    const prods = readOverlayGlobal("PRODUCTS", []);
    const pState = readOverlayGlobal("previewModalState", { productId: "", imgs: [], idx: 0 });
    const modalImg = document.getElementById("modalImagePreview");
    const prevBtn = document.getElementById("previewPrevBtn");
    const nextBtn = document.getElementById("previewNextBtn");
    const thumbsRow = document.getElementById("previewThumbsRow");
    const imgs = pState.imgs || [];
    const idx = pState.idx || 0;
    const currentSrc = imgs[idx] || "";

    const previewProduct = prods.find(p => p.id === pState.productId);
    const isMainSoldOut = typeof safeIsProductImageSoldOut === "function"
        ? safeIsProductImageSoldOut(previewProduct, currentSrc)
        : false;

    if (modalImg && currentSrc) {
        modalImg.style.opacity = "1";
        modalImg.removeAttribute("data-broken");
        modalImg.setAttribute("data-retry-step", "0");
        modalImg.src = currentSrc;
        if (typeof safeSyncSoldOutOverlay === "function") {
            safeSyncSoldOutOverlay(modalImg, isMainSoldOut);
        }
    }

    const hasMany = imgs.length > 1;
    if (prevBtn) prevBtn.classList.toggle("is-hidden", !hasMany);
    if (nextBtn) nextBtn.classList.toggle("is-hidden", !hasMany);

    if (thumbsRow) {
        if (!hasMany) {
            thumbsRow.innerHTML = "";
            thumbsRow.classList.add("is-hidden");
        } else {
            thumbsRow.classList.remove("is-hidden");
            thumbsRow.innerHTML = imgs.map((u, i) => {
                const thumbSoldOut = typeof safeIsProductImageSoldOut === "function"
                    ? safeIsProductImageSoldOut(previewProduct, u)
                    : false;
                return `
                <button type="button" class="preview-thumb-btn ${i === idx ? "active" : ""} ${thumbSoldOut ? "is-soldout" : ""}" onclick="selectPreviewThumb(${i}, event)" aria-label="صورة ${i + 1}">
                    <span class="media-soldout-wrap ${thumbSoldOut ? "is-soldout" : ""}">
                        <img src="${escapeHtmlAttr(u)}" alt="" onerror="handleProductImageError(this, '${escapeHtmlAttr(pState.productId || "")}')">
                        ${thumbSoldOut ? `<span class="soldout-badge-overlay">نفدت الكمية</span>` : ""}
                    </span>
                </button>
            `;
            }).join("");
        }
    }

    const waBtn = document.getElementById("previewWhatsAppBtn");
    if (previewProduct && waBtn) {
        const waUrl = typeof buildProductWhatsAppUrl === "function"
            ? buildProductWhatsAppUrl(previewProduct, currentSrc)
            : `https://wa.me/${typeof getSafeWhatsAppNumber === "function" ? getSafeWhatsAppNumber() : "201055436305"}`;
        waBtn.setAttribute("data-wa-url", waUrl);
        waBtn.onclick = () => openWhatsAppFromModal(waUrl);
    }
}

function stepPreviewImage(delta, event) {
    if (event) { event.preventDefault(); event.stopPropagation(); }
    const pState = readOverlayGlobal("previewModalState", { productId: "", imgs: [], idx: 0 });
    const imgs = pState.imgs || [];
    if (imgs.length <= 1) return;
    pState.idx = ((pState.idx + delta) % imgs.length + imgs.length) % imgs.length;
    writeOverlayGlobal("previewModalState", pState);
    syncPreviewGalleryUI();
}

function selectPreviewThumb(idx, event) {
    if (event) { event.preventDefault(); event.stopPropagation(); }
    const pState = readOverlayGlobal("previewModalState", { productId: "", imgs: [], idx: 0 });
    const imgs = pState.imgs || [];
    if (!imgs.length) return;
    pState.idx = Math.max(0, Math.min(imgs.length - 1, Number(idx) || 0));
    writeOverlayGlobal("previewModalState", pState);
    syncPreviewGalleryUI();
}

function openImageModal(src, productId = "") {
    hydrateModalStaticIcons();
    const prods = readOverlayGlobal("PRODUCTS", []);
    const catNamesMap = readOverlayGlobal("CATEGORY_NAMES", {});

    const modal = document.getElementById("imageModal");
    const modalImg = document.getElementById("modalImagePreview");
    const titleEl = document.getElementById("previewProductTitle");
    const mainPriceEl = document.getElementById("previewMainPrice");
    const subPriceEl = document.getElementById("previewSubPrice");
    const storyEl = document.getElementById("previewStoryText");
    const hookEl = document.getElementById("previewHookNote");
    const catChipEl = document.getElementById("previewCategoryChip");
    const merchantChipEl = document.getElementById("previewMerchantChip");
    const copyLinkBtn = document.getElementById("previewCopyLinkBtn");
    const addBtn = document.getElementById("previewAddToCartBtn");
    const waBtn = document.getElementById("previewWhatsAppBtn");
    const relatedSection = document.getElementById("previewRelatedSection");
    const relatedList = document.getElementById("previewRelatedList");
    if (!modal || !modalImg) return;

    const product = prods.find(p => p.id === productId);
    const imgs = product
        ? (typeof getProductImagesList === "function" ? getProductImagesList(product) : [normalizeProductImageUrl(product.img)].filter(Boolean))
        : [normalizeProductImageUrl(src)].filter(Boolean);
    const normalizedClickedSrc = normalizeProductImageUrl(src);
    let initialIdx = 0;
    if (normalizedClickedSrc && imgs.length) {
        const foundIdx = imgs.indexOf(normalizedClickedSrc);
        if (foundIdx >= 0) initialIdx = foundIdx;
    }

    const nextPreviewState = { productId: product ? product.id : (productId || ""), imgs, idx: initialIdx };
    writeOverlayGlobal("previewModalState", nextPreviewState);

    modalImg.setAttribute("data-product-id", productId || "");
    modalImg.setAttribute("data-retry-step", "0");
    modalImg.style.opacity = "1";
    modalImg.removeAttribute("data-broken");
    modalImg.src = imgs[initialIdx] || normalizeProductImageUrl(src) || "";
    syncPreviewGalleryUI();

    if (product) {
        if (typeof trackProductInterest === "function") trackProductInterest(product, 1.5, true);
        if (titleEl) titleEl.textContent = product.title;
        if (mainPriceEl) mainPriceEl.innerHTML = `${formatPriceNumber(product.priceLabel || product.price)} <span>جنيه</span>`;
        if (subPriceEl) {
            if (product.subPrice) { subPriceEl.textContent = product.subPrice; subPriceEl.classList.remove("is-hidden"); }
            else subPriceEl.classList.add("is-hidden");
        }
        if (storyEl) storyEl.textContent = product.desc || "منتج مختار بعناية من متجر كارامل بجودة عملية وسعر مناسب.";
        if (hookEl) hookEl.textContent = typeof buildEngagingHookForProduct === "function" ? buildEngagingHookForProduct(product) : "";
        if (catChipEl) catChipEl.textContent = catNamesMap[product.category] || "متجر كارامل";
        if (merchantChipEl) {
            const mName = product.merchant || "متجر كارامل";
            const ratingHtml = typeof buildMerchantRatingHtml === "function"
                ? buildMerchantRatingHtml(mName, true)
                : "";
            merchantChipEl.innerHTML = ratingHtml
                ? `<span>التاجر: ${escapeHtmlAttr(mName)}</span><span class="preview-merchant-rating">${ratingHtml}</span>`
                : `التاجر: ${escapeHtmlAttr(mName)}`;
            merchantChipEl.classList.remove("is-hidden");
            merchantChipEl.onclick = () => {
                closeImageModal();
                if (typeof filterByMerchant === "function") filterByMerchant(mName, true);
            };
        }
        if (copyLinkBtn) {
            copyLinkBtn.onclick = ev => shareProductLink(product.id, ev);
        }
        if (addBtn) {
            addBtn.onclick = () => {
                const st = readOverlayGlobal("previewModalState", nextPreviewState);
                const chosenPreviewImg = (st.imgs && st.imgs[st.idx]) || product.img || "";
                closeImageModal();
                handleAddOrSelectOptions(product.id, `btn-${product.id}`, null, chosenPreviewImg);
            };
        }
        if (waBtn) {
            const st = readOverlayGlobal("previewModalState", nextPreviewState);
            const activePreviewImg = (st.imgs && st.imgs[st.idx]) || product.img || "";
            const waUrl = typeof buildProductWhatsAppUrl === "function"
                ? buildProductWhatsAppUrl(product, activePreviewImg)
                : `https://wa.me/${typeof getSafeWhatsAppNumber === "function" ? getSafeWhatsAppNumber() : "201055436305"}`;
            waBtn.setAttribute("data-wa-url", waUrl);
            waBtn.onclick = () => openWhatsAppFromModal(waUrl);
        }

        if (relatedSection && relatedList) {
            const sameMerchantOrCat = prods.filter(p => p.id !== product.id && (p.merchant === product.merchant || p.category === product.category)).slice(0, 6);
            if (sameMerchantOrCat.length) {
                relatedList.innerHTML = sameMerchantOrCat.map(rp => `
                    <button type="button" class="preview-related-chip" onclick="openImageModal('${escapeHtmlAttr(rp.img)}', '${escapeHtmlAttr(rp.id)}')" aria-label="${escapeHtmlAttr(rp.title)}">
                        <img src="${escapeHtmlAttr(rp.img)}" alt="${escapeHtmlAttr(rp.title)}" loading="lazy" onerror="handleProductImageError(this, '${escapeHtmlAttr(rp.id)}')">
                        <span class="preview-related-price-badge">${formatPriceNumber(rp.priceLabel || rp.price)} ج</span>
                    </button>
                `).join("");
                relatedSection.classList.remove("is-hidden");
            } else relatedSection.classList.add("is-hidden");
        }
    } else {
        if (titleEl) titleEl.textContent = "معاينة المنتج";
        if (mainPriceEl) mainPriceEl.textContent = "";
        if (subPriceEl) subPriceEl.classList.add("is-hidden");
        if (storyEl) storyEl.textContent = "صورة مكبرة للمنتج من متجر كارامل.";
        if (hookEl) hookEl.textContent = "";
        if (catChipEl) catChipEl.textContent = "متجر كارامل";
        if (merchantChipEl) merchantChipEl.classList.add("is-hidden");
        if (relatedSection) relatedSection.classList.add("is-hidden");
        if (addBtn) addBtn.onclick = () => closeImageModal();
        if (waBtn) {
            const fallbackWa = `https://wa.me/${typeof getSafeWhatsAppNumber === "function" ? getSafeWhatsAppNumber() : "201055436305"}`;
            waBtn.onclick = () => openWhatsAppFromModal(fallbackWa);
        }
    }

    ensureModalChristmasBadge("previewProductTitle", "caramelPreviewXmasBadge");
    modal.style.display = "";
    modal.classList.add("open");
    if (typeof window.CaramelRealRatings?.renderBadges === "function") {
        setTimeout(() => window.CaramelRealRatings.renderBadges(), 0);
    }
    syncBodyScrollLock();
    pushOverlayState("image");
}

function closeImageModal(fromPopState = false) {
    const modal = document.getElementById("imageModal");
    if (modal) {
        modal.classList.remove("open");
        modal.style.display = "";
    }
    syncBodyScrollLock();
    if (!fromPopState) removeOverlayState("image");
}

function syncOptionModalPriceDisplay(product) {
    const priceEl = document.getElementById("optionModalPrice");
    if (!priceEl || !product) return;
    const pendingOpt = readOverlayGlobal("pendingOptionSelection", {});
    const qty = Math.max(1, Number(pendingOpt.qty) || 1);
    const totalLine = typeof computeLineTotalForItem === "function"
        ? computeLineTotalForItem(product, pendingOpt.selectedSize, qty)
        : ((Number(product.price) || 0) * qty);
    const effectiveUnit = totalLine / qty;
    pendingOpt.currentPrice = Number(effectiveUnit.toFixed(2));
    writeOverlayGlobal("pendingOptionSelection", pendingOpt);

    const unitDisplay = formatPriceNumber(Number(effectiveUnit.toFixed(2)));
    const totalDisplay = formatPriceNumber(Number(totalLine.toFixed(2)));
    priceEl.innerHTML = `${unitDisplay} <span>جنيه</span>${qty > 1 ? ` <small>(الإجمالي: ${totalDisplay} جنيه)</small>` : ""}`;
}

function syncOptionModalGallery(product) {
    const imgs = typeof getProductImagesList === "function" ? getProductImagesList(product) : [normalizeProductImageUrl(product.img)].filter(Boolean);
    const imgEl = document.getElementById("optionModalImg");
    const thumbsRow = document.getElementById("optionModalThumbsRow");
    const pendingOpt = readOverlayGlobal("pendingOptionSelection", {});
    const currentSrc = normalizeProductImageUrl(pendingOpt.selectedImg) || imgs[0] || "";
    const isCurrentSoldOut = typeof safeIsProductImageSoldOut === "function"
        ? safeIsProductImageSoldOut(product, currentSrc)
        : false;

    if (imgEl && currentSrc) {
        imgEl.style.opacity = "1";
        imgEl.removeAttribute("data-broken");
        imgEl.src = currentSrc;
        if (typeof safeSyncSoldOutOverlay === "function") {
            safeSyncSoldOutOverlay(imgEl, isCurrentSoldOut);
        }
    }

    if (thumbsRow) {
        if (imgs.length <= 1) {
            thumbsRow.innerHTML = "";
            thumbsRow.classList.add("is-hidden");
        } else {
            thumbsRow.classList.remove("is-hidden");
            thumbsRow.innerHTML = imgs.map((u, idx) => {
                const thumbSoldOut = typeof safeIsProductImageSoldOut === "function"
                    ? safeIsProductImageSoldOut(product, u)
                    : false;
                return `
                <button type="button" class="preview-thumb-btn ${u === currentSrc ? "active" : ""} ${thumbSoldOut ? "is-soldout" : ""}" onclick="selectOptionModalThumb(${idx})" aria-label="صورة ${idx + 1}">
                    <span class="media-soldout-wrap ${thumbSoldOut ? "is-soldout" : ""}">
                        <img src="${escapeHtmlAttr(u)}" alt="" onerror="handleProductImageError(this, '${escapeHtmlAttr(product.id)}')">
                        ${thumbSoldOut ? `<span class="soldout-badge-overlay">نفدت الكمية</span>` : ""}
                    </span>
                </button>
            `;
            }).join("");
        }
    }
}

function selectOptionModalThumb(idx) {
    const prods = readOverlayGlobal("PRODUCTS", []);
    const pendingOpt = readOverlayGlobal("pendingOptionSelection", {});
    const product = prods.find(p => p.id === pendingOpt.productId);
    if (!product) return;
    const imgs = typeof getProductImagesList === "function" ? getProductImagesList(product) : [normalizeProductImageUrl(product.img)].filter(Boolean);
    if (!imgs.length) return;
    const safeIdx = Math.max(0, Math.min(imgs.length - 1, Number(idx) || 0));
    pendingOpt.selectedImg = imgs[safeIdx];
    writeOverlayGlobal("pendingOptionSelection", pendingOpt);
    syncOptionModalGallery(product);
}

function handleAddOrSelectOptions(productId, clickedBtnId, sourceBtnEl = null, preferredImg = "") {
    hydrateModalStaticIcons();
    const prods = readOverlayGlobal("PRODUCTS", []);
    const product = prods.find(p => p.id === productId);
    if (!product) return;
    if (typeof trackProductInterest === "function") trackProductInterest(product, 2.5, true);

    const cardEl = sourceBtnEl ? sourceBtnEl.closest(".product-card") : document.getElementById(`prod-${productId}`);
    const activeCardImg = preferredImg || (typeof getActiveCardImageSrc === "function"
        ? getActiveCardImageSrc(cardEl, product)
        : normalizeProductImageUrl(product.img || ""));

    const variantCfg = typeof getProductVariantConfig === "function" ? getProductVariantConfig(product) : null;
    if (!variantCfg) {
        addToCart(product, clickedBtnId, sourceBtnEl, 1, "", "", "", activeCardImg);
        return;
    }

    const modal = document.getElementById("productOptionModal");
    const imgEl = document.getElementById("optionModalImg");
    const titleEl = document.getElementById("optionModalTitle");
    const sizeGroup = document.getElementById("optionModalSizeGroup");
    const sizePills = document.getElementById("optionModalSizePills");
    const colorGroup = document.getElementById("optionModalColorGroup");
    const colorPills = document.getElementById("optionModalColorPills");
    const qtyVal = document.getElementById("optionModalQtyVal");
    const noteInput = document.getElementById("optionModalNoteInput");
    if (!modal || !titleEl) {
        addToCart(product, clickedBtnId, sourceBtnEl, 1, "", "", "", activeCardImg);
        return;
    }

    const defaultSize = (variantCfg.sizes && variantCfg.sizes.length) ? resolveSizeOptionLabel(variantCfg.sizes[0]) : "";
    const defaultColor = (variantCfg.colors && variantCfg.colors.length) ? variantCfg.colors[0] : "";
    const initialUnitPrice = typeof resolveUnitPriceWithVariant === "function"
        ? resolveUnitPriceWithVariant(product, defaultSize)
        : (Number(product.price) || 0);
    writeOverlayGlobal("pendingOptionSelection", {
        productId: product.id,
        clickedBtnId,
        selectedSize: defaultSize,
        selectedColor: defaultColor,
        selectedImg: activeCardImg || product.img || "",
        currentPrice: initialUnitPrice,
        qty: 1
    });

    syncOptionModalGallery(product);
    const pendingAfterGal = readOverlayGlobal("pendingOptionSelection", {});
    if (imgEl && !pendingAfterGal.selectedImg) imgEl.classList.add("img-hidden");
    else if (imgEl) imgEl.classList.remove("img-hidden");
    titleEl.textContent = product.title;
    syncOptionModalPriceDisplay(product);
    if (qtyVal) qtyVal.textContent = "1";
    if (noteInput) noteInput.value = "";

    const sizeLabelEl = document.getElementById("optionModalSizeLabel");
    if (variantCfg.sizes && variantCfg.sizes.length) {
        if (sizeLabelEl) sizeLabelEl.textContent = variantCfg.sizeHeading || (typeof resolveProductOptionHeading === "function" ? resolveProductOptionHeading(product) : "المقاس / النوع");
        sizeGroup.classList.remove("is-hidden");
        sizePills.innerHTML = variantCfg.sizes.map((sz, idx) => {
            const label = resolveSizeOptionLabel(sz);
            return `<button type="button" class="option-pill-btn ${idx === 0 ? "selected" : ""}" onclick="selectOptionPill('size', '${escapeHtmlAttr(label)}', this)">${escapeHtmlAttr(label)}</button>`;
        }).join("");
    } else sizeGroup.classList.add("is-hidden");

    const colorLabelEl = document.getElementById("optionModalColorLabel");
    if (variantCfg.colors && variantCfg.colors.length) {
        if (colorLabelEl) colorLabelEl.textContent = variantCfg.colorHeading || (typeof resolveProductColorHeading === "function" ? resolveProductColorHeading(product) : "اللون");
        colorGroup.classList.remove("is-hidden");
        colorPills.innerHTML = variantCfg.colors.map((col, idx) => `<button type="button" class="option-pill-btn ${idx === 0 ? "selected" : ""}" onclick="selectOptionPill('color', '${escapeHtmlAttr(col)}', this)">${escapeHtmlAttr(col)}</button>`).join("");
    } else colorGroup.classList.add("is-hidden");

    ensureModalChristmasBadge("optionModalTitle", "caramelOptionXmasBadge");
    modal.classList.add("open");
    syncBodyScrollLock();
    pushOverlayState("option");
}

function selectOptionPill(kind, value, btnEl) {
    const prods = readOverlayGlobal("PRODUCTS", []);
    const pendingOpt = readOverlayGlobal("pendingOptionSelection", {});
    const parent = btnEl?.parentElement;
    if (parent) parent.querySelectorAll(".option-pill-btn").forEach(b => b.classList.remove("selected"));
    if (btnEl) btnEl.classList.add("selected");
    if (kind === "size") {
        pendingOpt.selectedSize = value;
        writeOverlayGlobal("pendingOptionSelection", pendingOpt);
        const product = prods.find(p => p.id === pendingOpt.productId);
        if (product) syncOptionModalPriceDisplay(product);
    } else if (kind === "color") {
        pendingOpt.selectedColor = value;
        writeOverlayGlobal("pendingOptionSelection", pendingOpt);
    }
}

function changeModalQty(delta) {
    const prods = readOverlayGlobal("PRODUCTS", []);
    const pendingOpt = readOverlayGlobal("pendingOptionSelection", {});
    const nextQty = Math.max(1, (pendingOpt.qty || 1) + delta);
    pendingOpt.qty = nextQty;
    writeOverlayGlobal("pendingOptionSelection", pendingOpt);

    const qtyVal = document.getElementById("optionModalQtyVal");
    if (qtyVal) qtyVal.textContent = String(nextQty);
    const product = prods.find(p => p.id === pendingOpt.productId);
    if (product) syncOptionModalPriceDisplay(product);
}

function confirmAddProductWithOptions() {
    const prods = readOverlayGlobal("PRODUCTS", []);
    const pendingOpt = readOverlayGlobal("pendingOptionSelection", {});
    const product = prods.find(p => p.id === pendingOpt.productId);
    if (!product) { closeProductOptionModal(); return; }
    const noteVal = document.getElementById("optionModalNoteInput")?.value.trim() || "";
    const { clickedBtnId, selectedSize, selectedColor, selectedImg, qty } = pendingOpt;
    closeProductOptionModal();
    addToCart(product, clickedBtnId, null, qty, selectedSize, selectedColor, noteVal, selectedImg);
}

function closeProductOptionModal(fromPopState = false) {
    const modal = document.getElementById("productOptionModal");
    if (modal) modal.classList.remove("open");
    syncBodyScrollLock();
    if (!fromPopState) removeOverlayState("option");
}

document.addEventListener("keydown", e => {
    const imgModal = document.getElementById("imageModal");
    if (!imgModal || !imgModal.classList.contains("open")) return;
    if (e.key === "ArrowRight") {
        stepPreviewImage(-1, e);
    } else if (e.key === "ArrowLeft") {
        stepPreviewImage(1, e);
    }
});

if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", hydrateModalStaticIcons, { once: true });
} else {
    hydrateModalStaticIcons();
}
