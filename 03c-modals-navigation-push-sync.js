// ============================================================================
// 03c-modals-navigation-push-sync.js — MODALS, NAVIGATION, PUSH & LIVE SYNC
// ============================================================================

function getOverlayStackSafe() {
    if (typeof window.overlayStack === "undefined" || !Array.isArray(window.overlayStack)) {
        window.overlayStack = [];
    }
    return window.overlayStack;
}

function setOverlayStackSafe(nextStack) {
    window.overlayStack = Array.isArray(nextStack) ? nextStack : [];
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
    { name: "confirm", id: "confirmActionModal" }
];

function isAnyOverlayOpen() {
    return OVERLAY_ELEMENT_MAP.some(item =>
        Boolean(document.getElementById(item.id)?.classList.contains("open"))
    );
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
    else if (name === "serviceInfo") {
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
        const openItem = OVERLAY_ELEMENT_MAP.find(item =>
            document.getElementById(item.id)?.classList.contains("open")
        );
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
    if (typeof updateCartUI === "function") updateCartUI();
    const curTab = readGlobalState("activeCartOrdersTab", "cart");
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
    const prods = readGlobalState("PRODUCTS", []);
    const card = imgBoxEl ? imgBoxEl.closest(".product-card") : null;
    const product = prods.find(p => p.id === productId);
    const activeSrc = typeof getActiveCardImageSrc === "function"
        ? getActiveCardImageSrc(card, product)
        : normalizeProductImageUrl(product?.img || "");
    openImageModal(activeSrc, productId);
}

function syncPreviewGalleryUI() {
    const prods = readGlobalState("PRODUCTS", []);
    const pState = readGlobalState("previewModalState", { productId: "", imgs: [], idx: 0 });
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
    if (previewProduct && waBtn && typeof buildProductWhatsAppUrl === "function") {
        waBtn.href = buildProductWhatsAppUrl(previewProduct, currentSrc);
    }
}

function stepPreviewImage(delta, event) {
    if (event) { event.preventDefault(); event.stopPropagation(); }
    const pState = readGlobalState("previewModalState", { productId: "", imgs: [], idx: 0 });
    const imgs = pState.imgs || [];
    if (imgs.length <= 1) return;
    pState.idx = ((pState.idx + delta) % imgs.length + imgs.length) % imgs.length;
    writeGlobalState("previewModalState", pState);
    syncPreviewGalleryUI();
}

function selectPreviewThumb(idx, event) {
    if (event) { event.preventDefault(); event.stopPropagation(); }
    const pState = readGlobalState("previewModalState", { productId: "", imgs: [], idx: 0 });
    const imgs = pState.imgs || [];
    if (!imgs.length) return;
    pState.idx = Math.max(0, Math.min(imgs.length - 1, Number(idx) || 0));
    writeGlobalState("previewModalState", pState);
    syncPreviewGalleryUI();
}

function openImageModal(src, productId = "") {
    const prods = readGlobalState("PRODUCTS", []);
    const catNamesMap = readGlobalState("CATEGORY_NAMES", {});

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
    writeGlobalState("previewModalState", nextPreviewState);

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
            merchantChipEl.textContent = `التاجر: ${mName}`;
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
                const st = readGlobalState("previewModalState", nextPreviewState);
                const chosenPreviewImg = (st.imgs && st.imgs[st.idx]) || product.img || "";
                closeImageModal();
                handleAddOrSelectOptions(product.id, `btn-${product.id}`, null, chosenPreviewImg);
            };
        }
        if (waBtn && typeof buildProductWhatsAppUrl === "function") {
            const st = readGlobalState("previewModalState", nextPreviewState);
            const activePreviewImg = (st.imgs && st.imgs[st.idx]) || product.img || "";
            waBtn.href = buildProductWhatsAppUrl(product, activePreviewImg);
        }

        if (relatedSection && relatedList) {
            const sameMerchantOrCat = prods.filter(p => p.id !== product.id && (p.merchant === product.merchant || p.category === product.category)).slice(0, 4);
            if (sameMerchantOrCat.length) {
                relatedList.innerHTML = sameMerchantOrCat.map(rp => `
                    <button type="button" class="preview-related-chip" onclick="openImageModal('${escapeHtmlAttr(rp.img)}', '${escapeHtmlAttr(rp.id)}')">
                        <img src="${escapeHtmlAttr(rp.img)}" alt="${escapeHtmlAttr(rp.title)}" onerror="handleProductImageError(this, '${escapeHtmlAttr(rp.id)}')">
                        <span class="preview-related-meta">
                            <span class="preview-related-title">${escapeHtmlAttr(rp.title)}</span>
                            <span class="preview-related-price">${formatPriceNumber(rp.priceLabel || rp.price)} جنيه</span>
                        </span>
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
        if (waBtn) waBtn.href = `https://wa.me/${typeof getSafeWhatsAppNumber === "function" ? getSafeWhatsAppNumber() : "201055436305"}`;
    }

    modal.classList.add("open");
    syncBodyScrollLock();
    pushOverlayState("image");
}

function closeImageModal(fromPopState = false) {
    const modal = document.getElementById("imageModal");
    if (modal) modal.classList.remove("open");
    syncBodyScrollLock();
    if (!fromPopState) removeOverlayState("image");
}

function syncOptionModalPriceDisplay(product) {
    const priceEl = document.getElementById("optionModalPrice");
    if (!priceEl || !product) return;
    const pendingOpt = readGlobalState("pendingOptionSelection", {});
    const qty = Math.max(1, Number(pendingOpt.qty) || 1);
    const totalLine = typeof computeLineTotalForItem === "function"
        ? computeLineTotalForItem(product, pendingOpt.selectedSize, qty)
        : ((Number(product.price) || 0) * qty);
    const effectiveUnit = totalLine / qty;
    pendingOpt.currentPrice = Number(effectiveUnit.toFixed(2));
    writeGlobalState("pendingOptionSelection", pendingOpt);

    const unitDisplay = formatPriceNumber(Number(effectiveUnit.toFixed(2)));
    const totalDisplay = formatPriceNumber(Number(totalLine.toFixed(2)));
    priceEl.innerHTML = `${unitDisplay} <span>جنيه</span>${qty > 1 ? ` <small>(الإجمالي: ${totalDisplay} جنيه)</small>` : ""}`;
}

function syncOptionModalGallery(product) {
    const imgs = typeof getProductImagesList === "function" ? getProductImagesList(product) : [normalizeProductImageUrl(product.img)].filter(Boolean);
    const imgEl = document.getElementById("optionModalImg");
    const thumbsRow = document.getElementById("optionModalThumbsRow");
    const pendingOpt = readGlobalState("pendingOptionSelection", {});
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
    const prods = readGlobalState("PRODUCTS", []);
    const pendingOpt = readGlobalState("pendingOptionSelection", {});
    const product = prods.find(p => p.id === pendingOpt.productId);
    if (!product) return;
    const imgs = typeof getProductImagesList === "function" ? getProductImagesList(product) : [normalizeProductImageUrl(product.img)].filter(Boolean);
    if (!imgs.length) return;
    const safeIdx = Math.max(0, Math.min(imgs.length - 1, Number(idx) || 0));
    pendingOpt.selectedImg = imgs[safeIdx];
    writeGlobalState("pendingOptionSelection", pendingOpt);
    syncOptionModalGallery(product);
}

function handleAddOrSelectOptions(productId, clickedBtnId, sourceBtnEl = null, preferredImg = "") {
    const prods = readGlobalState("PRODUCTS", []);
    const product = prods.find(p => p.id === productId);
    if (!product) return;
    if (typeof trackProductInterest === "function") trackProductInterest(product, 2.5, true);

    const cardEl = sourceBtnEl ? sourceBtnEl.closest(".product-card") : document.getElementById(`prod-${productId}`);
    const activeCardImg = preferredImg || (typeof getActiveCardImageSrc === "function"
        ? getActiveCardImageSrc(cardEl, product)
        : normalizeProductImageUrl(product.img || ""));

    const variantCfg = typeof getProductVariantConfig === "function" ? getProductVariantConfig(product) : null;
    if (!variantCfg) {
        if (typeof addToCart === "function") {
            addToCart(product, clickedBtnId, sourceBtnEl, 1, "", "", "", activeCardImg);
        }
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
        if (typeof addToCart === "function") {
            addToCart(product, clickedBtnId, sourceBtnEl, 1, "", "", "", activeCardImg);
        }
        return;
    }

    const defaultSize = (variantCfg.sizes && variantCfg.sizes.length) ? resolveSizeOptionLabel(variantCfg.sizes[0]) : "";
    const defaultColor = (variantCfg.colors && variantCfg.colors.length) ? variantCfg.colors[0] : "";
    const initialUnitPrice = typeof resolveUnitPriceWithVariant === "function"
        ? resolveUnitPriceWithVariant(product, defaultSize)
        : (Number(product.price) || 0);
    writeGlobalState("pendingOptionSelection", {
        productId: product.id,
        clickedBtnId,
        selectedSize: defaultSize,
        selectedColor: defaultColor,
        selectedImg: activeCardImg || product.img || "",
        currentPrice: initialUnitPrice,
        qty: 1
    });

    syncOptionModalGallery(product);
    const pendingAfterGal = readGlobalState("pendingOptionSelection", {});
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

    modal.classList.add("open");
    syncBodyScrollLock();
    pushOverlayState("option");
}

function selectOptionPill(kind, value, btnEl) {
    const prods = readGlobalState("PRODUCTS", []);
    const pendingOpt = readGlobalState("pendingOptionSelection", {});
    const parent = btnEl?.parentElement;
    if (parent) parent.querySelectorAll(".option-pill-btn").forEach(b => b.classList.remove("selected"));
    if (btnEl) btnEl.classList.add("selected");
    if (kind === "size") {
        pendingOpt.selectedSize = value;
        writeGlobalState("pendingOptionSelection", pendingOpt);
        const product = prods.find(p => p.id === pendingOpt.productId);
        if (product) syncOptionModalPriceDisplay(product);
    } else if (kind === "color") {
        pendingOpt.selectedColor = value;
        writeGlobalState("pendingOptionSelection", pendingOpt);
    }
}

function changeModalQty(delta) {
    const prods = readGlobalState("PRODUCTS", []);
    const pendingOpt = readGlobalState("pendingOptionSelection", {});
    const nextQty = Math.max(1, (pendingOpt.qty || 1) + delta);
    pendingOpt.qty = nextQty;
    writeGlobalState("pendingOptionSelection", pendingOpt);

    const qtyVal = document.getElementById("optionModalQtyVal");
    if (qtyVal) qtyVal.textContent = String(nextQty);
    const product = prods.find(p => p.id === pendingOpt.productId);
    if (product) syncOptionModalPriceDisplay(product);
}

function confirmAddProductWithOptions() {
    const prods = readGlobalState("PRODUCTS", []);
    const pendingOpt = readGlobalState("pendingOptionSelection", {});
    const product = prods.find(p => p.id === pendingOpt.productId);
    if (!product) { closeProductOptionModal(); return; }
    const noteVal = document.getElementById("optionModalNoteInput")?.value.trim() || "";
    const { clickedBtnId, selectedSize, selectedColor, selectedImg, qty } = pendingOpt;
    closeProductOptionModal();
    if (typeof addToCart === "function") {
        addToCart(product, clickedBtnId, null, qty, selectedSize, selectedColor, noteVal, selectedImg);
    }
}

function closeProductOptionModal(fromPopState = false) {
    const modal = document.getElementById("productOptionModal");
    if (modal) modal.classList.remove("open");
    syncBodyScrollLock();
    if (!fromPopState) removeOverlayState("option");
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
    return isAnyOverlayOpen();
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
