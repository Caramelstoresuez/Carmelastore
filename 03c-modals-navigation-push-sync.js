
// ============================================================================
// 03c-modals-navigation-push-sync.js — MODALS, NAVIGATION, PUSH & LIVE SYNC
// ============================================================================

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

function pushOverlayState(name) {
    overlayStack = overlayStack.filter(n => n !== name);
    overlayStack.push(name);
    if (!suppressHistoryStep) {
        try {
            history.pushState({ caramelOverlay: name, ts: Date.now() }, "");
            pushedHistoryDepth += 1;
        } catch (e) {}
    }
}

function removeOverlayState(name) {
    overlayStack = overlayStack.filter(n => n !== name);
    if (!suppressHistoryStep && pushedHistoryDepth > 0) {
        pushedHistoryDepth = Math.max(0, pushedHistoryDepth - 1);
        suppressHistoryStep = true;
        try {
            history.back();
        } catch (e) {
            suppressHistoryStep = false;
        }
        setTimeout(() => { suppressHistoryStep = false; }, 90);
    }
}

function isAnyOverlayOpen() {
    return Boolean(
        document.getElementById("cartDrawer")?.classList.contains("open") ||
        document.getElementById("catsDrawer")?.classList.contains("open") ||
        document.getElementById("imageModal")?.classList.contains("open") ||
        document.getElementById("productOptionModal")?.classList.contains("open") ||
        document.getElementById("serviceInfoModal")?.classList.contains("open") ||
        document.getElementById("becomeMerchantModal")?.classList.contains("open") ||
        document.getElementById("confirmActionModal")?.classList.contains("open")
    );
}

function syncBodyScrollLock() {
    if (isAnyOverlayOpen()) document.body.classList.add("modal-open");
    else document.body.classList.remove("modal-open");
}

function closeTopOverlay(fromPopState = false) {
    if (!overlayStack.length) { syncBodyScrollLock(); return false; }
    const topName = overlayStack.pop();
    const prevSuppress = suppressHistoryStep;
    suppressHistoryStep = true;
    try {
        if (topName === "cart") closeCart(true);
        else if (topName === "cats") closeCategoriesDrawer(true);
        else if (topName === "image") closeImageModal(true);
        else if (topName === "option") closeProductOptionModal(true);
        else if (topName === "serviceInfo") {
            if (typeof closeServiceInfoModal === "function") closeServiceInfoModal(true);
        } else if (topName === "becomeMerchant") {
            if (typeof closeBecomeMerchantModal === "function") closeBecomeMerchantModal(true);
        } else if (topName === "confirm") {
            if (typeof closeConfirmModal === "function") closeConfirmModal(true, true);
        }
    } finally {
        setTimeout(() => { suppressHistoryStep = prevSuppress; }, 90);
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
        if (suppressHistoryStep) return;
        if (overlayStack.length > 0 || isAnyOverlayOpen()) {
            closeTopOverlay(true);
        }
    });
}

function closeAllOverlays() {
    while (overlayStack.length > 0) closeTopOverlay(false);
    closeCart(true);
    closeCategoriesDrawer(true);
    closeImageModal(true);
    closeProductOptionModal(true);
    if (typeof closeServiceInfoModal === "function") closeServiceInfoModal(true);
    if (typeof closeBecomeMerchantModal === "function") closeBecomeMerchantModal(true);
    if (typeof closeConfirmModal === "function") closeConfirmModal(true, true);
    overlayStack = [];
    syncBodyScrollLock();
}

function openCart() {
    closeCategoriesDrawer(true);
    loadCustomerProfileToInputs();
    updateCartUI();
    const curTab = readGlobalState("activeCartOrdersTab", "cart");
    switchCartOrdersTab(curTab);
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
    renderSideCategoriesList();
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
    const isMainSoldOut = safeIsProductImageSoldOut(previewProduct, currentSrc);

    if (modalImg && currentSrc) {
        modalImg.style.opacity = "1";
        modalImg.removeAttribute("data-broken");
        modalImg.setAttribute("data-retry-step", "0");
        modalImg.src = currentSrc;
        safeSyncSoldOutOverlay(modalImg, isMainSoldOut);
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
                const thumbSoldOut = safeIsProductImageSoldOut(previewProduct, u);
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
        trackProductInterest(product, 1.5, true);
        if (titleEl) titleEl.textContent = product.title;
        if (mainPriceEl) mainPriceEl.innerHTML = `${formatPriceNumber(product.priceLabel || product.price)} <span>جنيه</span>`;
        if (subPriceEl) {
            if (product.subPrice) { subPriceEl.textContent = product.subPrice; subPriceEl.classList.remove("is-hidden"); }
            else subPriceEl.classList.add("is-hidden");
        }
        if (storyEl) storyEl.textContent = product.desc || "منتج مختار بعناية من متجر كارامل بجودة عملية وسعر مناسب.";
        if (hookEl) hookEl.textContent = buildEngagingHookForProduct(product);
        if (catChipEl) catChipEl.textContent = catNamesMap[product.category] || "متجر كارامل";
        if (merchantChipEl) {
            const mName = product.merchant || "متجر كارامل";
            merchantChipEl.textContent = `التاجر: ${mName}`;
            merchantChipEl.classList.remove("is-hidden");
            merchantChipEl.onclick = () => {
                closeImageModal();
                filterByMerchant(mName, true);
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
        if (waBtn) waBtn.href = `https://wa.me/${getSafeWhatsAppNumber()}`;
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
    const totalLine = computeLineTotalForItem(product, pendingOpt.selectedSize, qty);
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
    const isCurrentSoldOut = safeIsProductImageSoldOut(product, currentSrc);

    if (imgEl && currentSrc) {
        imgEl.style.opacity = "1";
        imgEl.removeAttribute("data-broken");
        imgEl.src = currentSrc;
        safeSyncSoldOutOverlay(imgEl, isCurrentSoldOut);
    }

    if (thumbsRow) {
        if (imgs.length <= 1) {
            thumbsRow.innerHTML = "";
            thumbsRow.classList.add("is-hidden");
        } else {
            thumbsRow.classList.remove("is-hidden");
            thumbsRow.innerHTML = imgs.map((u, idx) => {
                const thumbSoldOut = safeIsProductImageSoldOut(product, u);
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
    trackProductInterest(product, 2.5, true);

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
    const initialUnitPrice = resolveUnitPriceWithVariant(product, defaultSize);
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
    addToCart(product, clickedBtnId, null, qty, selectedSize, selectedColor, noteVal, selectedImg);
}

function closeProductOptionModal(fromPopState = false) {
    const modal = document.getElementById("productOptionModal");
    if (modal) modal.classList.remove("open");
    syncBodyScrollLock();
    if (!fromPopState) removeOverlayState("option");
}

function addToCart(product, clickedBtnId = null, sourceBtnEl = null, qtyToAdd = 1, selectedSize = "", selectedColor = "", note = "", customImg = "") {
    if (!product) return;
    trackProductInterest(product, 3, true);
    const addQty = Math.max(1, Number(qtyToAdd) || 1);
    const chosenImg = normalizeProductImageUrl(customImg || product.img);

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
    showCaramelToast(`تمت إضافة "${product.title}" إلى السلة`);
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

    if (bottomCartCount) {
        bottomCartCount.textContent = String(totalPieces);
        bottomCartCount.classList.toggle("visible", totalPieces > 0);
    }
    if (currentCartBadge) currentCartBadge.textContent = String(totalPieces);
    if (currentCartChip) currentCartChip.textContent = `${totalPieces} قطعة`;
    if (distinctCountEl) distinctCountEl.textContent = String(distinctCount);
    if (totalPiecesEl) totalPiecesEl.textContent = String(totalPieces);
    if (cartTotalAmount) cartTotalAmount.textContent = `${formatPriceNumber(totalAmount)} جنيه`;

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
                const safeImg = normalizeProductImageUrl(item.img);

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
                                <div class="cart-item-price">${formatPriceNumber(itemTotal)} جنيه</div>
                                <div class="cart-item-sub">${safeQty} × ${formatPriceNumber(displayUnitPrice)} جنيه</div>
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

    renderActiveOrdersSection();
    renderReceivedOrdersSection();
    updateAppendModeBanner();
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
    openConfirmModal("تفريغ السلة", "هل تريد تفريغ جميع المنتجات من السلة الحالية؟", () => {
        cart = [];
        saveCart();
        updateCartUI();
        showCaramelToast("تم تفريغ السلة");
    }, "تفريغ");
}

function copyOrderSummaryText() {
    if (!cart.length) {
        showCaramelToast("السلة فارغة — أضف منتجات أولاً");
        return;
    }
    const prods = readGlobalState("PRODUCTS", []);
    const name = (document.getElementById("checkoutCustomerName")?.value || "").trim();
    const phone = (document.getElementById("checkoutCustomerPhone")?.value || "").trim();
    const addr = (document.getElementById("checkoutCustomerAddress")?.value || "").trim();
    const { totalPieces, totalAmount } = getCartTotals();
    const lines = cart.map((item, i) => {
        const optionTag = typeof resolveCartOptionShortTag === "function"
            ? resolveCartOptionShortTag(prods.find(p => p.id === item.id))
            : "المقاس";
        const opts = [
            item.selectedSize ? `${optionTag}: ${item.selectedSize}` : "",
            item.selectedColor ? `لون: ${item.selectedColor}` : "",
            item.note ? `ملاحظة: ${item.note}` : ""
        ].filter(Boolean).join(" | ");
        return `${i + 1}. ${item.title} (${item.qty} × ${formatPriceNumber(item.price)} ج)${opts ? ` — ${opts}` : ""}`;
    });
    let summary = `ملخص طلب متجر كارامل:\n${lines.join("\n")}\nعدد القطع: ${totalPieces}\nالإجمالي: ${formatPriceNumber(totalAmount)} جنيه`;
    if (name) summary += `\nالاسم: ${name}`;
    if (phone) summary += `\nالهاتف: ${phone}`;
    if (addr) summary += `\nالعنوان: ${addr}`;

    if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(summary).then(() => showCaramelToast("تم نسخ ملخص الطلب ✓")).catch(() => showCaramelToast("تعذر النسخ التلقائي"));
    } else {
        showCaramelToast("تم تجهيز ملخص الطلب");
    }
}

function checkoutOnWhatsApp() {
    if (!cart.length) { showCaramelToast("سلتك فارغة! أضف منتجات أولاً."); return; }

    const nameInput = document.getElementById("checkoutCustomerName");
    const phoneInput = document.getElementById("checkoutCustomerPhone");
    const addrInput = document.getElementById("checkoutCustomerAddress");
    const customerName = nameInput?.value.trim() || "";
    const customerPhone = phoneInput?.value.trim() || "";
    const customerAddress = addrInput?.value.trim() || "";

    if (!customerName || !customerPhone) {
        toggleProfileEditorPanel(true);
        showCaramelToast("برجاء إدخال الاسم ورقم التواصل أولاً");
        if (!customerName && nameInput) nameInput.focus();
        else if (!customerPhone && phoneInput) phoneInput.focus();
        return;
    }

    saveCustomerProfileInputs(customerName, customerPhone, customerAddress);
    const orderId = generateOrderNumber();
    const nowText = new Date().toLocaleString("ar-EG", { hour: "2-digit", minute: "2-digit", day: "numeric", month: "short" });
    const locationUrl = customerLocationCoords ? `https://maps.google.com/?q=${customerLocationCoords.lat},${customerLocationCoords.lng}` : "";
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
    const expandedSet = readGlobalState("expandedOrderIds", new Set());
    expandedSet.add(orderId);
    writeGlobalState("expandedOrderIds", expandedSet);
    saveActiveOrders();

    cart = [];
    saveCart();
    updateCartUI();
    switchCartOrdersTab("pending");
    showCaramelToast(`تم تسجيل الطلب ${orderId} بنجاح ✓`);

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
