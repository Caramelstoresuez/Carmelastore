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
