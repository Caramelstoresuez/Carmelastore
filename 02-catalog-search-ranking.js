// ============================================================================
// MODULE 2: CATALOG, VARIANTS, SEARCH & SMART RANKING (UPDATED: 2026-12-07)
// ============================================================================

const MERCHANT_LOGOS_MAP = new Map();
let cachedSearchSuggestionChips = null;
let cachedSuggestionCatalogSize = -1;

function hasGlobalConfig() {
    return typeof GITHUB_MERCHANTS_CONFIG === "object" && GITHUB_MERCHANTS_CONFIG !== null;
}

function getStorefrontBaseUrl() {
    if (typeof STORE_URL === "string" && STORE_URL.trim()) {
        return STORE_URL.trim().replace(/\/+$/, "") + "/";
    }
    if (typeof window !== "undefined" && window.location) {
        return `${window.location.origin}${window.location.pathname}`;
    }
    return "https://caramelstoresuez.github.io/Carmelastore/";
}

function getWhatsAppContactNumber() {
    if (typeof resolveDefaultWhatsAppNumber === "function") {
        const resolved = String(resolveDefaultWhatsAppNumber() || "").replace(/\D/g, "");
        if (resolved) return resolved;
    }
    if (typeof WHATSAPP_NUMBER === "string" && WHATSAPP_NUMBER.trim()) {
        const cleaned = typeof sanitizePhoneNumber === "function"
            ? sanitizePhoneNumber(WHATSAPP_NUMBER)
            : WHATSAPP_NUMBER.replace(/\D/g, "");
        if (cleaned) return cleaned;
    }
    return typeof DEFAULT_WHATSAPP_FALLBACK_NUMBER === "string" && DEFAULT_WHATSAPP_FALLBACK_NUMBER.trim()
        ? DEFAULT_WHATSAPP_FALLBACK_NUMBER.replace(/\D/g, "")
        : "201055436305";
}

function normalizeMerchantLogoKey(name) {
    return typeof normalizeText === "function"
        ? normalizeText(name || "")
        : String(name || "").trim().toLowerCase();
}

function normalizeArabicQuery(str) {
    if (typeof normalizeText === "function") {
        return normalizeText(str || "");
    }
    return String(str || "")
        .toLowerCase()
        .replace(/[\u064B-\u065F\u0670]/g, "")
        .replace(/[إأآا]/g, "ا")
        .replace(/ى/g, "ي")
        .replace(/ة/g, "ه")
        .replace(/\s+/g, " ")
        .trim();
}

function registerMerchantLogo(merchantName, rawLogo) {
    const cleanName = String(merchantName || "").trim();
    const normLogo = normalizeProductImageUrl(rawLogo || "");
    if (!cleanName || !normLogo) return;
    MERCHANT_LOGOS_MAP.set(cleanName, normLogo);
    const normKey = normalizeMerchantLogoKey(cleanName);
    if (normKey) MERCHANT_LOGOS_MAP.set(normKey, normLogo);
}

function getMerchantLogoUrl(merchantName) {
    if (!merchantName) return "";
    return MERCHANT_LOGOS_MAP.get(String(merchantName).trim())
        || MERCHANT_LOGOS_MAP.get(normalizeMerchantLogoKey(merchantName))
        || "";
}

function handleMerchantLogoError(imgEl, fallbackChar = "ت") {
    if (!imgEl) return;
    const step = Number(imgEl.getAttribute("data-logo-step") || "0");
    const src = imgEl.getAttribute("src") || "";

    if (step === 0 && src && !/^https?:\/\//i.test(src) && hasGlobalConfig()) {
        imgEl.setAttribute("data-logo-step", "1");
        const cleanPath = src.replace(/^\.?\/+/, "");
        const owner = GITHUB_MERCHANTS_CONFIG.owner || "Caramelstoresuez";
        const repo = GITHUB_MERCHANTS_CONFIG.repo || "Carmelastore";
        const branch = GITHUB_MERCHANTS_CONFIG.branch || "main";
        imgEl.src = `https://raw.githubusercontent.com/${owner}/${repo}/${branch}/${cleanPath}`;
        return;
    }

    const parent = imgEl.parentElement;
    if (parent) {
        imgEl.remove();
        if (!parent.querySelector(".merchant-logo-fallback-char")) {
            const span = document.createElement("span");
            span.className = "merchant-logo-fallback-char";
            span.textContent = fallbackChar || "ت";
            parent.appendChild(span);
        }
    }
}

const KNOWN_MERCHANT_SLUGS = {
    "mohamed-ghareeb": "محمد غريب",
    "shireen-ghareeb": "شيرين غريب",
    "umm-ammar": "أم عمار",
    "umm-waleed": "أم وليد",
    "products": "متجر كارامل",
    "catalog": "متجر كارامل",
    "store": "متجر كارامل"
};

if (typeof window.loadStoreConfigFromJson !== "function") {
    window.loadStoreConfigFromJson = async function(forceRefresh = false) {
        const qSuffix = forceRefresh ? `?ts=${Date.now()}` : "";
        const candidates = [`./store-config.json${qSuffix}`, `./config/store-config.json${qSuffix}`];
        for (const url of candidates) {
            try {
                const resp = await fetch(url, { cache: forceRefresh ? "no-store" : "default" });
                if (resp && resp.ok) {
                    const text = (await resp.text()).replace(/^\uFEFF/, "").trim();
                    if (text) {
                        const cfg = JSON.parse(text);
                        if (cfg && cfg.categories && typeof CATEGORY_NAMES === "object") {
                            Object.assign(CATEGORY_NAMES, cfg.categories);
                        }
                        if (cfg && cfg.merchantProfiles && typeof registerMerchantProfile === "function") {
                            Object.entries(cfg.merchantProfiles).forEach(([mName, mProf]) => {
                                registerMerchantProfile(mName, mProf);
                            });
                        }
                        return cfg;
                    }
                }
            } catch (e) {}
        }
        return null;
    };
}

const FALLBACK_MERCHANT_FILES = [
    "merchants/shireen-ghareeb-updated.json",
    "shireen-ghareeb-updated.json",
    "merchants/mohamed-ghareeb.json",
    "merchants/shireen-ghareeb.json",
    "merchants/umm-ammar.json",
    "merchants/umm-waleed.json",
    "products.json",
    "data/products.json"
];

const DEFAULT_APPAREL_SIZES = ["S", "M", "L", "XL", "XXL"];
const PRODUCT_VARIANTS = {};

window.deferredInstallPrompt = window.deferredInstallPrompt ?? null;
window.toastTimer = window.toastTimer ?? null;
window.isAppendingBatch = window.isAppendingBatch ?? false;
window.currentFeedMode = window.currentFeedMode ?? "for-you";
window.currentSortMode = window.currentSortMode ?? "smart";
window.onlyFavoritesMode = window.onlyFavoritesMode ?? false;
window.isLoadingJsonProducts = window.isLoadingJsonProducts ?? true;
window.appendTargetOrderId = window.appendTargetOrderId ?? null;
window.activeCartOrdersTab = window.activeCartOrdersTab ?? "cart";
window.expandedOrderIds = window.expandedOrderIds ?? new Set();
window.pendingConfirmAction = window.pendingConfirmAction ?? null;
window.pendingConfirmCancelAction = window.pendingConfirmCancelAction ?? null;
window.pendingOptionSelection = window.pendingOptionSelection ?? {
    productId: null,
    clickedBtnId: null,
    selectedSize: "",
    selectedColor: "",
    selectedImg: "",
    currentPrice: 0,
    qty: 1
};

window.trendSlideList = window.trendSlideList ?? [];
window.dealSlideList = window.dealSlideList ?? [];
window.trendSlideIdx = window.trendSlideIdx ?? 0;
window.dealSlideIdx = window.dealSlideIdx ?? 0;
window.pausedMotionKind = window.pausedMotionKind ?? { trends: false, deals: false };
let autoHoverSlideTimer = null;
let activeHoveredCard = null;
let previewModalState = { productId: null, imgs: [], idx: 0 };
let feedObserver = null;

function createDebounced(fn, delay = 180) {
    let timer = null;
    const debouncedFn = function (...args) {
        if (timer !== null) {
            clearTimeout(timer);
        }
        timer = setTimeout(() => {
            timer = null;
            fn.apply(this, args);
        }, delay);
    };
    debouncedFn.cancel = function () {
        if (timer !== null) {
            clearTimeout(timer);
            timer = null;
        }
    };
    return debouncedFn;
}

function formatPriceNumber(priceOrLabel) {
    if (typeof priceOrLabel === "string" && /[a-zA-Z\u0600-\u06FF]/.test(priceOrLabel)) {
        return priceOrLabel.trim();
    }
    const num = Number(priceOrLabel);
    return (Number.isFinite(num) ? num : 0).toLocaleString("ar-EG");
}

function syncHeaderStickyOffsets() {
    const header = document.querySelector(".top-app-bar");
    if (!header) return;
    const h = Math.round(header.getBoundingClientRect().height);
    document.documentElement.style.setProperty("--header-offset", `${h}px`);
    document.querySelectorAll(".section-heading").forEach(el => {
        el.style.scrollMarginTop = `${h + 62}px`;
    });
}

function syncThemeIcon() {
    const isDark = document.body.classList.contains("dark-theme")
        || document.documentElement.getAttribute("data-caramel-theme") === "dark";
    if (typeof syncCaramelThemeToggleButtons === "function") {
        syncCaramelThemeToggleButtons(isDark ? "dark" : "light");
    }
}

function syncBrandLogos() {
    const logoUrl = typeof BRAND_LOGO_URL === "string" ? BRAND_LOGO_URL : "";
    if (!logoUrl) return;

    document.querySelectorAll("[data-brand-logo]").forEach(img => {
        if (img.tagName === "IMG") {
            img.classList.add("caramel-logo-mark");
            if (!img.getAttribute("src")) {
                img.src = logoUrl;
            }
            img.alt = "لوجو متجر كارامل - Caramel Store";
        }
    });

    document.querySelectorAll("[data-brand-bg]").forEach(el => {
        el.style.backgroundImage = `url("${logoUrl.replace(/"/g, "%22")}")`;
    });

    document.querySelectorAll('link[rel="icon"], link[rel="shortcut icon"], link[rel="apple-touch-icon"]').forEach(linkEl => {
        if (!linkEl.getAttribute("href")) {
            linkEl.href = logoUrl;
        }
    });
}

function initThemeMode() {
    const mode = typeof getSavedCaramelColorMode === "function"
        ? getSavedCaramelColorMode()
        : "dark";
    if (typeof setCaramelColorMode === "function") {
        setCaramelColorMode(mode, false);
    } else {
        const isDark = mode === "dark";
        document.body.classList.toggle("dark-theme", isDark);
        document.documentElement.classList.toggle("boot-dark-root", isDark);
    }
    syncThemeIcon();
}

function toggleThemeMode() {
    const nextMode = typeof toggleCaramelColorMode === "function"
        ? toggleCaramelColorMode()
        : (document.body.classList.toggle("dark-theme") ? "dark" : "light");
    const isDark = nextMode === "dark";
    syncThemeIcon();
    if (typeof renderSideCategoriesList === "function") renderSideCategoriesList();
    showCaramelToast(isDark ? "تم تفعيل المظهر الليلي" : "تم تفعيل المظهر النهاري");
}

function openConfirmModal(title, message, onConfirm, confirmLabel = "تأكيد", onCancel = null) {
    const modal = document.getElementById("confirmActionModal");
    const titleEl = document.getElementById("confirmModalTitle");
    const msgEl = document.getElementById("confirmModalMessage");
    const okBtn = document.getElementById("confirmModalOkBtn");
    if (!modal || !titleEl || !msgEl || !okBtn) {
        if (window.confirm(message)) {
            if (typeof onConfirm === "function") onConfirm();
        } else if (typeof onCancel === "function") {
            onCancel();
        }
        return;
    }
    titleEl.textContent = title || "تأكيد العملية";
    msgEl.textContent = message || "";
    okBtn.textContent = confirmLabel;
    pendingConfirmAction = onConfirm;
    pendingConfirmCancelAction = onCancel;
    modal.classList.add("open");
    if (typeof syncBodyScrollLock === "function") syncBodyScrollLock();
    if (typeof pushOverlayState === "function") pushOverlayState("confirm");
}

function closeConfirmModal(fromPopState = false, invokeCancel = false) {
    const modal = document.getElementById("confirmActionModal");
    if (modal) modal.classList.remove("open");
    const cancelFn = pendingConfirmCancelAction;
    pendingConfirmAction = null;
    pendingConfirmCancelAction = null;
    if (typeof syncBodyScrollLock === "function") syncBodyScrollLock();
    if (!fromPopState && typeof removeOverlayState === "function") removeOverlayState("confirm");
    if (invokeCancel && typeof cancelFn === "function") cancelFn();
}

function executeConfirmedAction() {
    const fn = pendingConfirmAction;
    pendingConfirmAction = null;
    pendingConfirmCancelAction = null;
    closeConfirmModal(false, false);
    if (typeof fn === "function") fn();
}

function loadWishlistFromStorage() {
    try {
        const storageKey = typeof WISHLIST_STORAGE_KEY === "string" ? WISHLIST_STORAGE_KEY : "caramel_wishlist_v1";
        const raw = localStorage.getItem(storageKey);
        const arr = raw ? JSON.parse(raw) : [];
        return Array.isArray(arr) ? arr.map(String) : [];
    } catch (e) {
        return [];
    }
}

let wishlistIds = loadWishlistFromStorage();
window.wishlistIds = wishlistIds;

function saveWishlist() {
    window.wishlistIds = wishlistIds;
    try {
        const storageKey = typeof WISHLIST_STORAGE_KEY === "string" ? WISHLIST_STORAGE_KEY : "caramel_wishlist_v1";
        localStorage.setItem(storageKey, JSON.stringify(wishlistIds));
    } catch (e) {}
    if (typeof bumpCatalogStateVersion === "function") bumpCatalogStateVersion();
}

function updateWishlistUI() {
    const badge = document.getElementById("headerFavCount");
    const btn = document.getElementById("headerFavFilterBtn");
    if (badge) {
        badge.textContent = String(wishlistIds.length);
        badge.classList.toggle("visible", wishlistIds.length > 0);
    }
    if (btn) btn.classList.toggle("active", Boolean(window.onlyFavoritesMode));
}

function toggleProductFavorite(productId, btnEl, event) {
    if (event) {
        event.preventDefault();
        event.stopPropagation();
    }
    const idStr = String(productId || "");
    if (!idStr) return;
    const idx = wishlistIds.indexOf(idStr);
    let added = false;
    if (idx > -1) {
        wishlistIds.splice(idx, 1);
    } else {
        wishlistIds.unshift(idStr);
        added = true;
        const prod = PRODUCTS.find(p => String(p.id) === idStr);
        if (prod && typeof trackProductInterest === "function") trackProductInterest(prod, 2, true);
    }
    saveWishlist();
    updateWishlistUI();

    const escapedId = typeof CSS !== "undefined" && typeof CSS.escape === "function"
        ? CSS.escape(idStr)
        : idStr.replace(/([!"#$%&'()*+,./:;<=>?@[\\\]^`{|}~])/g, "\\$1");
    document.querySelectorAll(`.fav-toggle-btn[data-fav-id="${escapedId}"]`).forEach(el => {
        el.classList.toggle("active", added);
        el.setAttribute("aria-pressed", String(added));
    });

    if (window.onlyFavoritesMode && !added && typeof renderProducts === "function") {
        renderProducts(currentCategory);
    }
    showCaramelToast(added ? "تمت الإضافة إلى المفضلة" : "تمت الإزالة من المفضلة");
}

function toggleFavoritesFilter() {
    if (!wishlistIds.length && !window.onlyFavoritesMode) {
        showCaramelToast("قائمة المفضلة فارغة حالياً — اضغط على القلب في أي منتج لحفظه");
        return;
    }
    onlyFavoritesMode = !window.onlyFavoritesMode;
    window.onlyFavoritesMode = onlyFavoritesMode;
    updateWishlistUI();
    if (typeof renderProducts === "function") renderProducts(currentCategory);
    if (onlyFavoritesMode && typeof scrollToProductsTop === "function") scrollToProductsTop();
}

function copyProductShareLink(productId, event) {
    if (event) {
        event.preventDefault();
        event.stopPropagation();
    }
    if (!productId) return;
    const base = getStorefrontBaseUrl();
    const sep = base.includes("?") ? "&" : "?";
    const shareUrl = `${base}${sep}product=${encodeURIComponent(productId)}`;
    if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(shareUrl).then(() => {
            showCaramelToast("تم نسخ رابط المنتج المباشر!");
        }).catch(() => {
            showCaramelToast(shareUrl);
        });
    } else {
        showCaramelToast("رابط المنتج: " + shareUrl);
    }
}

function renderMerchantsQuickStrip() {
    const strip = document.getElementById("merchantsQuickStrip");
    if (!strip) return;
    strip.innerHTML = "";
    strip.classList.add("is-hidden");
}

function selectMerchantInnerCategory(catKey) {
    if (!currentMerchant) return;
    currentCategory = catKey || "all";
    window.currentCategory = currentCategory;
    document.querySelectorAll(".quick-top-tabs .quick-tab-item").forEach(el => {
        el.classList.toggle("active", el.getAttribute("data-quick") === currentCategory);
    });
    if (typeof renderProducts === "function") renderProducts(currentCategory);
    if (typeof scrollToProductsTop === "function") scrollToProductsTop();
}

function toggleHeaderSearchBar(forceOpen = null) {
    const wrap = document.getElementById("collapsibleSearchWrap");
    const toggleBtn = document.getElementById("headerSearchToggleBtn");
    const input = document.getElementById("homeSearchInput");
    if (!wrap) return;
    const shouldOpen = typeof forceOpen === "boolean" ? forceOpen : !wrap.classList.contains("open");
    wrap.classList.toggle("open", shouldOpen);
    if (toggleBtn) toggleBtn.classList.toggle("active", shouldOpen);
    renderSmartSearchSuggestions();
    setTimeout(syncHeaderStickyOffsets, 200);
    if (shouldOpen && input) {
        setTimeout(() => {
            input.focus();
            try { input.scrollIntoView({ behavior: "smooth", block: "center" }); } catch (e) {}
        }, 60);
    }
}

function openGlobalSearchBar() {
    if (typeof closeAllOverlays === "function") closeAllOverlays();
    toggleHeaderSearchBar(true);
}

function openServiceInfoModal(type) {
    const titleEl = document.getElementById("serviceInfoModalTitle");
    const bodyEl = document.getElementById("serviceInfoModalBody");
    const modal = document.getElementById("serviceInfoModal");
    if (!titleEl || !bodyEl || !modal) return;

    if (type === "payment") {
        titleEl.textContent = "طرق الدفع في متجر كارامل";
        bodyEl.innerHTML = `
            <div class="service-info-list">
                <div class="service-info-item"><strong>السويس:</strong> الدفع عند الاستلام.</div>
                <div class="service-info-item"><strong>المحافظات الأخرى:</strong> الدفع إنستا باي أو فوري أو كاش.</div>
            </div>
        `;
    } else if (type === "delivery") {
        titleEl.textContent = "مواعيد التوصيل";
        bodyEl.innerHTML = `
            <div class="service-info-list">
                <div class="service-info-item"><strong>التوصيل:</strong> التوصيل خلال يوم عمل.</div>
            </div>
        `;
    } else if (type === "return") {
        titleEl.textContent = "سياسة الاسترجاع";
        bodyEl.innerHTML = `
            <div class="service-info-list">
                <div class="service-info-item"><strong>سياسة الاسترجاع:</strong> خلال أسبوع لو المنتج تالف / به عيوب / أو غير الوصف.</div>
            </div>
        `;
    }

    modal.classList.add("open");
    if (typeof syncBodyScrollLock === "function") syncBodyScrollLock();
    if (typeof pushOverlayState === "function") pushOverlayState("serviceInfo");
}

function closeServiceInfoModal(fromPopState = false) {
    const modal = document.getElementById("serviceInfoModal");
    if (modal) modal.classList.remove("open");
    if (typeof syncBodyScrollLock === "function") syncBodyScrollLock();
    if (!fromPopState && typeof removeOverlayState === "function") removeOverlayState("serviceInfo");
}

function escapeHtml(str) {
    if (str === null || str === undefined) return "";
    return String(str)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
}

let scrollRafScheduled = false;
window.addEventListener("scroll", () => {
    if (scrollRafScheduled) return;
    scrollRafScheduled = true;
    requestAnimationFrame(() => {
        scrollRafScheduled = false;
        const fill = document.getElementById("scrollProgressFill");
        const btt = document.getElementById("backToTopFab");
        const y = window.scrollY;
        if (fill) {
            const docHeight = document.documentElement.scrollHeight - window.innerHeight;
            const pct = docHeight > 0 ? Math.min(100, Math.max(0, (y / docHeight) * 100)) : 0;
            fill.style.width = `${pct}%`;
        }
        if (btt) {
            btt.classList.toggle("visible", y > 420);
        }
    });
}, { passive: true });

document.addEventListener("keydown", e => {
    const stack = typeof overlayStack !== "undefined" && Array.isArray(overlayStack)
        ? overlayStack
        : (Array.isArray(window.overlayStack) ? window.overlayStack : null);
    if (e.key === "Escape" && stack && stack.length > 0 && typeof closeAllOverlays === "function") {
        closeAllOverlays();
    }
});

window.addEventListener("resize", syncHeaderStickyOffsets, { passive: true });

function escapeHtmlAttr(str) {
    return escapeHtml(str);
}

function normalizeProductImageUrl(rawImg) {
    if (!rawImg || typeof rawImg !== "string") return "";
    let cleaned = rawImg.trim().replace(/\\/g, "/");
    if (!cleaned) return "";
    if (/^https?:\/\//i.test(cleaned) || cleaned.startsWith("data:") || cleaned.startsWith("blob:")) {
        return cleaned;
    }
    cleaned = cleaned.replace(/^\.\/+/, "");
    try {
        cleaned = decodeURI(cleaned);
    } catch (e) {}
    return encodeURI(cleaned);
}

function extractImagesFromRawProduct(rawItem) {
    if (!rawItem || typeof rawItem !== "object") return [];
    const candidates = [];
    const fields = [
        rawItem.img, rawItem.image, rawItem.photo, rawItem.imgUrl, rawItem.imageUrl,
        rawItem.thumbnail, rawItem.thumb, rawItem.picture, rawItem.pic,
        rawItem.images, rawItem.photos, rawItem.imgs, rawItem.gallery
    ];

    fields.forEach(val => {
        if (!val) return;
        if (Array.isArray(val)) {
            val.forEach(v => {
                if (typeof v === "string") candidates.push(v);
                else if (v && typeof v === "object") {
                    const nested = v.url || v.src || v.img || v.image || v.link;
                    if (nested) candidates.push(nested);
                }
            });
        } else if (typeof val === "string") {
            if (val.includes(",") || val.includes("\n") || val.includes("|")) {
                val.split(/[\n,|]+/).forEach(part => candidates.push(part));
            } else {
                candidates.push(val);
            }
        } else if (typeof val === "object") {
            const nested = val.url || val.src || val.img || val.image;
            if (nested) candidates.push(nested);
        }
    });

    return Array.from(new Set(candidates.map(u => normalizeProductImageUrl(u)).filter(Boolean)));
}

function getProductImagesList(product) {
    if (!product) return [];
    const rawList = [];
    if (Array.isArray(product.images)) rawList.push(...product.images);
    if (product.img) rawList.unshift(product.img);

    const normalized = rawList
        .map(u => normalizeProductImageUrl(u))
        .filter(Boolean);

    return Array.from(new Set(normalized));
}

function getActiveCardImageSrc(cardEl, product) {
    const imgs = getProductImagesList(product);
    if (cardEl) {
        const imgEl = cardEl.querySelector(".product-img-box img");
        const idxAttr = imgEl?.getAttribute("data-img-idx");
        if (idxAttr !== null && imgs.length) {
            const idx = Number(idxAttr);
            if (!Number.isNaN(idx) && imgs[idx]) return imgs[idx];
        }
        const currentDomSrc = imgEl?.getAttribute("src") || "";
        if (currentDomSrc && imgEl?.getAttribute("data-broken") !== "1") {
            return normalizeProductImageUrl(currentDomSrc);
        }
    }
    return imgs[0] || "";
}

function buildProductWhatsAppUrl(product, activeImgSrc = "") {
    const waNum = getWhatsAppContactNumber();
    if (!product) return `https://wa.me/${waNum}`;
    const displayPrice = product.priceLabel || product.price;
    const merchantName = product.merchant || "متجر كارامل";
    const imgs = getProductImagesList(product);
    const chosenImg = normalizeProductImageUrl(activeImgSrc) || (imgs[0] || "");
    const imgIndex = chosenImg && imgs.length ? imgs.indexOf(chosenImg) : -1;
    const imgLabel = chosenImg
        ? ` — الصورة المختارة${imgIndex >= 0 && imgs.length > 1 ? ` (${imgIndex + 1}/${imgs.length})` : ""}: ${chosenImg}`
        : "";
    const waText = encodeURIComponent(`أريد طلب ${product.title} بسعر ${displayPrice} جنيه (التاجر: ${merchantName})${imgLabel} من متجر كارامل`);
    return `https://wa.me/${waNum}?text=${waText}`;
}

function setCardImageByIndex(card, product, targetIdx) {
    if (!card || !product) return;
    const imgs = getProductImagesList(product);
    if (!imgs.length) return;
    const safeIdx = ((targetIdx % imgs.length) + imgs.length) % imgs.length;

    const imgEl = card.querySelector(".product-img-box img");
    const counterEl = card.querySelector(".card-img-counter");
    const dots = card.querySelectorAll(".card-img-dot");
    const waLinkEl = card.querySelector(".direct-wa-link");

    const nextImgSrc = imgs[safeIdx];
    const isNextSoldOut = typeof isProductImageSoldOut === "function"
        ? isProductImageSoldOut(product, nextImgSrc)
        : false;

    if (imgEl) {
        imgEl.setAttribute("data-img-idx", String(safeIdx));
        imgEl.setAttribute("data-retry-step", "0");
        imgEl.style.opacity = "1";
        imgEl.removeAttribute("data-broken");
        imgEl.src = nextImgSrc;
        if (typeof syncSoldOutOverlayOnElement === "function") {
            syncSoldOutOverlayOnElement(imgEl, isNextSoldOut);
        }
    }
    if (counterEl && imgs.length > 1) {
        counterEl.textContent = `${safeIdx + 1}/${imgs.length}`;
    }
    if (dots && dots.length) {
        dots.forEach((d, idx) => d.classList.toggle("active", idx === safeIdx));
    }
    if (waLinkEl) {
        waLinkEl.href = buildProductWhatsAppUrl(product, imgs[safeIdx]);
    }
}

function cycleCardImage(btnEl, productId, delta, event) {
    if (event) {
        event.preventDefault();
        event.stopPropagation();
    }
    const card = btnEl ? btnEl.closest(".product-card") : null;
    const id = productId || card?.dataset?.productId;
    const product = PRODUCTS.find(p => String(p.id) === String(id));
    if (!card || !product) return;

    const imgs = getProductImagesList(product);
    if (imgs.length <= 1) return;

    const imgEl = card.querySelector(".product-img-box img");
    const currentIdx = Number(imgEl?.getAttribute("data-img-idx") || "0");
    setCardImageByIndex(card, product, currentIdx + delta);
}

function jumpCardImage(dotEl, productId, targetIdx, event) {
    if (event) {
        event.preventDefault();
        event.stopPropagation();
    }
    const card = dotEl ? dotEl.closest(".product-card") : null;
    const id = productId || card?.dataset?.productId;
    const product = PRODUCTS.find(p => String(p.id) === String(id));
    if (!card || !product) return;
    setCardImageByIndex(card, product, Number(targetIdx) || 0);
}

function startCardAutoSlide(cardEl, productId) {
    const id = productId || cardEl?.dataset?.productId;
    const product = PRODUCTS.find(p => String(p.id) === String(id));
    if (!product || !cardEl) return;
    const imgs = getProductImagesList(product);
    if (imgs.length <= 1) return;

    stopCardAutoSlide();
    activeHoveredCard = cardEl;

    autoHoverSlideTimer = setInterval(() => {
        if (!activeHoveredCard || !document.body.contains(activeHoveredCard)) {
            stopCardAutoSlide();
            return;
        }
        const imgEl = activeHoveredCard.querySelector(".product-img-box img");
        const currentIdx = Number(imgEl?.getAttribute("data-img-idx") || "0");
        setCardImageByIndex(activeHoveredCard, product, currentIdx + 1);
    }, 1300);
}

function stopCardAutoSlide() {
    if (autoHoverSlideTimer) {
        clearInterval(autoHoverSlideTimer);
        autoHoverSlideTimer = null;
    }
    activeHoveredCard = null;
}

function attachCardSwipeSupport(cardEl) {
    if (!cardEl || cardEl.dataset.swipeBound === "1") return;
    cardEl.dataset.swipeBound = "1";
    const imgBox = cardEl.querySelector(".product-img-box");
    if (!imgBox) return;

    let startX = 0;
    let startY = 0;
    imgBox.addEventListener("touchstart", e => {
        if (!e.touches || !e.touches[0]) return;
        startX = e.touches[0].clientX;
        startY = e.touches[0].clientY;
    }, { passive: true });

    imgBox.addEventListener("touchend", e => {
        if (!e.changedTouches || !e.changedTouches[0]) return;
        const dx = e.changedTouches[0].clientX - startX;
        const dy = e.changedTouches[0].clientY - startY;
        if (Math.abs(dx) > 38 && Math.abs(dx) > Math.abs(dy) * 1.35) {
            const product = PRODUCTS.find(p => String(p.id) === String(cardEl.dataset.productId));
            const imgs = getProductImagesList(product);
            if (product && imgs.length > 1) {
                const imgEl = cardEl.querySelector(".product-img-box img");
                const cur = Number(imgEl?.getAttribute("data-img-idx") || "0");
                setCardImageByIndex(cardEl, product, cur + (dx < 0 ? 1 : -1));
            }
        }
    }, { passive: true });
}

function hydrateCardsInteractivity(rootEl = document) {
    if (typeof hydrateCaramelIcons === "function") hydrateCaramelIcons(rootEl);
    rootEl.querySelectorAll(".product-card").forEach(attachCardSwipeSupport);
}

function isBagOrNonApparelProduct(product) {
    if (!product) return false;
    const normFn = typeof normalizeText === "function" ? normalizeText : (s => String(s || "").toLowerCase());
    const text = normFn(`${product.title || ""} ${product.desc || ""} ${product.category || ""}`);
    return /(شنطه|شنط|حقيبه|حقائب|باك|كروس|توت|محفظه|مقلمه|بوكس|مج|كوب|كوبايات|كاس|كاسات|عطر|برفان|سبلاش|اسبلش|مخمرية|ساعه|اكسسوار|انسيال|سلسله|خاتم|مكرميه|مفارش|مفرش|سجاده|منشر|شماعه|صينيه|صواني)/.test(text);
}

function isApparelProduct(product) {
    if (!product) return false;
    if (Array.isArray(product.sizes) && product.sizes.length) return true;
    if (isBagOrNonApparelProduct(product)) return false;
    const apparelCats = ["women", "men", "kids"];
    if (apparelCats.includes(product.category)) return true;
    if (Array.isArray(product.categories) && product.categories.some(c => apparelCats.includes(c))) return true;
    return false;
}

function extractJsonPriceOptions(product) {
    if (!product || typeof product !== "object") return [];
    const fallbackPrice = Number(product.price) || 0;
    const collected = [];

    const pushChoice = (lbl, prc) => {
        const label = String(lbl || "").trim();
        if (!label) return;
        const parsedP = parseNumericPrice(prc);
        const finalPrice = parsedP > 0 ? parsedP : fallbackPrice;
        const formattedLabel = /جنيه| ج |EGP/i.test(label)
            ? label
            : (finalPrice > 0 ? `${label} (${finalPrice} جنيه)` : label);
        collected.push({ label: formattedLabel, price: finalPrice });
    };

    if (Array.isArray(product.priceOptions)) {
        product.priceOptions.forEach(item => {
            if (typeof item === "string") pushChoice(item, item);
            else if (item && typeof item === "object") {
                pushChoice(item.label || item.name || item.title || item.value, item.price ?? item.cost ?? item.amount);
            }
        });
    }

    if (!collected.length && Array.isArray(product.variants)) {
        product.variants.forEach(item => {
            if (typeof item === "string") pushChoice(item, item);
            else if (item && typeof item === "object") {
                pushChoice(item.label || item.name || item.title || item.value, item.price ?? item.cost ?? item.amount);
            }
        });
    }

    if (!collected.length && Array.isArray(product.options)) {
        product.options.forEach(opt => {
            if (!opt || typeof opt !== "object") return;
            const priceMap = (opt.prices && typeof opt.prices === "object") ? opt.prices : null;
            if (Array.isArray(opt.values)) {
                opt.values.forEach(v => {
                    if (typeof v === "string") {
                        const mappedPrice = priceMap && v in priceMap ? priceMap[v] : v;
                        pushChoice(v, mappedPrice);
                    } else if (v && typeof v === "object") {
                        pushChoice(v.label || v.name || v.value, v.price ?? v.cost ?? v.amount);
                    }
                });
            } else if (priceMap) {
                Object.entries(priceMap).forEach(([k, val]) => pushChoice(k, val));
            }
        });
    }

    return collected;
}

function normalizeSizeOrOptionEntry(entry, fallbackPrice = 0) {
    if (!entry) return null;
    if (typeof entry === "string") {
        const label = entry.trim();
        if (!label) return null;
        const priceMatch = label.match(/(\d+(?:\.\d+)?)\s*(?:جنيه| ج |egp)/i);
        const parsed = priceMatch ? parseNumericPrice(priceMatch[1]) : 0;
        return { label, price: parsed > 0 ? parsed : (Number(fallbackPrice) || 0) };
    }
    if (typeof entry === "object") {
        const label = String(entry.label || entry.name || entry.title || entry.value || entry.size || "").trim();
        if (!label) return null;
        const rawP = entry.price ?? entry.cost ?? entry.amount ?? entry.salePrice;
        const parsed = rawP !== undefined && rawP !== null && String(rawP).trim() !== "" ? parseNumericPrice(rawP) : 0;
        const finalPrice = parsed > 0 ? parsed : (Number(fallbackPrice) || 0);
        const formattedLabel = (parsed > 0 && !/جنيه| ج |egp/i.test(label))
            ? `${label} (${finalPrice} جنيه)`
            : label;
        return { label: formattedLabel, price: finalPrice };
    }
    return null;
}

function resolveProductOptionHeading(product, fallback = "اختر المواصفات:") {
    if (!product || typeof product !== "object") return fallback;
    const customLabel = String(
        product.sizeLabel || product.optionLabel || product.variantLabel || product.choiceLabel || ""
    ).trim();
    if (customLabel) {
        return customLabel.endsWith(":") ? customLabel : `${customLabel}:`;
    }
    if (Array.isArray(product.options) && product.options.length) {
        const firstOpt = product.options.find(o => o && typeof o === "object" && (o.label || o.name || o.title));
        if (firstOpt) {
            const lbl = String(firstOpt.label || firstOpt.name || firstOpt.title).trim();
            if (lbl) return lbl.endsWith(":") ? lbl : `${lbl}:`;
        }
    }
    const apparelCats = ["women", "men", "kids"];
    const isApparel = !isBagOrNonApparelProduct(product) && (
        apparelCats.includes(product.category) ||
        (Array.isArray(product.categories) && product.categories.some(c => apparelCats.includes(c)))
    );
    return isApparel ? "اختر المقاس:" : fallback;
}

function resolveProductColorHeading(product, fallback = "اختر اللون:") {
    if (!product || typeof product !== "object") return fallback;
    const customColorLabel = String(product.colorLabel || "").trim();
    if (customColorLabel) {
        return customColorLabel.endsWith(":") ? customColorLabel : `${customColorLabel}:`;
    }
    return fallback;
}

function resolveCartOptionShortTag(product) {
    if (!product || typeof product !== "object") return "الاختيار";
    const customLabel = String(
        product.sizeLabel || product.optionLabel || product.variantLabel || product.choiceLabel || ""
    ).trim();
    if (customLabel) {
        return customLabel.replace(/^اختر\s+/, "").replace(/:+$/, "").trim() || "الاختيار";
    }
    const apparelCats = ["women", "men", "kids"];
    const isApparel = !isBagOrNonApparelProduct(product) && (
        apparelCats.includes(product.category) ||
        (Array.isArray(product.categories) && product.categories.some(c => apparelCats.includes(c)))
    );
    return isApparel ? "المقاس" : "الاختيار";
}

function getBaseProductVariantConfig(product) {
    if (!product) return null;
    const explicit = PRODUCT_VARIANTS[product.id] || {};
    const config = {};
    const fallbackPrice = Number(product.price) || 0;

    if (Array.isArray(product.colors) && product.colors.length) {
        config.colors = product.colors.map(c => typeof c === "string" ? c.trim() : String(c?.label || c?.name || "").trim()).filter(Boolean);
    } else if (Array.isArray(explicit.colors) && explicit.colors.length) {
        config.colors = explicit.colors;
    }

    const jsonPriceOpts = extractJsonPriceOptions(product);
    if (jsonPriceOpts.length) {
        config.sizes = jsonPriceOpts;
    } else if (Array.isArray(product.sizes) && product.sizes.length) {
        const normalizedSizes = product.sizes.map(s => normalizeSizeOrOptionEntry(s, fallbackPrice)).filter(Boolean);
        if (normalizedSizes.length) config.sizes = normalizedSizes;
    } else if (Array.isArray(explicit.sizes) && explicit.sizes.length) {
        config.sizes = explicit.sizes.map(s => normalizeSizeOrOptionEntry(s, fallbackPrice)).filter(Boolean);
    }

    if (config.sizes && config.sizes.length) {
        config.sizeHeading = resolveProductOptionHeading(product);
        config.shortTag = resolveCartOptionShortTag(product);
    }
    if (config.colors && config.colors.length) {
        config.colorHeading = resolveProductColorHeading(product);
    }

    return ((config.colors && config.colors.length) || (config.sizes && config.sizes.length)) ? config : null;
}

function showCaramelToast(message) {
    const toastEl = document.getElementById("caramelToast");
    if (!toastEl || !message) return;
    toastEl.textContent = message;
    toastEl.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { toastEl.classList.remove("show"); }, 3200);
}

const APP_BUILD_VERSION = typeof CARAMEL_BRAND_CONFIG !== "undefined" && CARAMEL_BRAND_CONFIG.versionTag
    ? CARAMEL_BRAND_CONFIG.versionTag
    : "v20261207-01";
const APPLIED_BUILD_KEY = "caramel_applied_build_version_v1";
let pendingSilentUpdate = false;
let lastHiddenAt = 0;

function isAppRunningStandalone() {
    if (window.matchMedia && window.matchMedia("(display-mode: standalone)").matches) return true;
    if (window.matchMedia && window.matchMedia("(display-mode: minimal-ui)").matches) return true;
    if (window.navigator && window.navigator.standalone === true) return true;
    return false;
}

function isIosDevice() {
    return /iphone|ipad|ipod/i.test(navigator.userAgent || "");
}

function isInAppBrowser() {
    const ua = navigator.userAgent || "";
    return /FBAN|FBAV|Instagram|Line|Twitter|MicroMessenger|Snapchat/i.test(ua);
}

function getSavedAppliedBuildVersion() {
    try {
        return localStorage.getItem(APPLIED_BUILD_KEY) || "";
    } catch (e) {
        return "";
    }
}

function setSavedAppliedBuildVersion(ver) {
    try {
        localStorage.setItem(APPLIED_BUILD_KEY, String(ver || ""));
    } catch (e) {}
}

function syncHeaderInstallOrUpdateButton() {
    const headerBtn = document.getElementById("headerInstallBtn");
    if (!headerBtn) return;

    if (isAppRunningStandalone()) {
        headerBtn.classList.remove("visible");
        headerBtn.style.display = "none";
        return;
    }

    headerBtn.textContent = pendingSilentUpdate ? "تحديث" : "تثبيت";
    headerBtn.classList.add("visible");
    headerBtn.style.display = "inline-flex";
    headerBtn.setAttribute(
        "aria-label",
        pendingSilentUpdate ? "تحديث التطبيق" : "تثبيت التطبيق"
    );
}

window.addEventListener("beforeinstallprompt", e => {
    e.preventDefault();
    deferredInstallPrompt = e;
    syncHeaderInstallOrUpdateButton();
});

async function triggerInstallApp() {
    if (pendingSilentUpdate) {
        setSavedAppliedBuildVersion(APP_BUILD_VERSION);
        window.location.reload();
        return;
    }

    if (isAppRunningStandalone()) {
        showCaramelToast("التطبيق مثبت بالفعل على جهازك");
        syncHeaderInstallOrUpdateButton();
        return;
    }

    if (deferredInstallPrompt) {
        const promptEvent = deferredInstallPrompt;
        deferredInstallPrompt = null;
        try {
            promptEvent.prompt();
            const choice = await promptEvent.userChoice;
            if (choice && choice.outcome === "accepted") {
                showCaramelToast("جاري تثبيت متجر كارامل...");
            } else {
                deferredInstallPrompt = promptEvent;
                showCaramelToast("يمكنك تثبيت التطبيق في أي وقت من نفس الزر");
            }
        } catch (e) {
            showCaramelToast("تعذر فتح نافذة التثبيت، جرّب من قائمة المتصفح (⋮)");
        }
        syncHeaderInstallOrUpdateButton();
        return;
    }

    if (isIosDevice()) {
        if (isInAppBrowser()) {
            showCaramelToast("افتح الرابط في Safari أولاً، ثم اضغط مشاركة ← إضافة إلى الشاشة الرئيسية");
        } else {
            showCaramelToast("على الآيفون: اضغط زر المشاركة ثم «إضافة إلى الشاشة الرئيسية»");
        }
        return;
    }

    if (isInAppBrowser()) {
        showCaramelToast("افتح الرابط في Chrome أو Edge ثم اختر «تثبيت التطبيق»");
        return;
    }

    showCaramelToast("لتثبيت المتجر: افتح قائمة المتصفح (⋮) واختر «تثبيت التطبيق» أو «إضافة إلى الشاشة الرئيسية»");
}

function handleInstallOrUpdateAction() {
    triggerInstallApp();
}

window.addEventListener("appinstalled", () => {
    deferredInstallPrompt = null;
    setSavedAppliedBuildVersion(APP_BUILD_VERSION);
    syncHeaderInstallOrUpdateButton();
    showCaramelToast("تم تثبيت تطبيق متجر كارامل بنجاح!");
});

(function watchStandaloneDisplayMode() {
    if (!window.matchMedia) return;
    const queries = [
        window.matchMedia("(display-mode: standalone)"),
        window.matchMedia("(display-mode: minimal-ui)")
    ];
    queries.forEach(mq => {
        if (typeof mq.addEventListener === "function") {
            mq.addEventListener("change", syncHeaderInstallOrUpdateButton);
        } else if (typeof mq.addListener === "function") {
            mq.addListener(syncHeaderInstallOrUpdateButton);
        }
    });
})();

async function shareStoreApp() {
    const storeUrl = getStorefrontBaseUrl();
    const shareTitle = "متجر كارامل - Caramel Store";
    const shareText = "حمّل متجر كارامل على موبايلك واطلب كل اللي تحتاجه بأرخص الأسعار:\n" + storeUrl;
    if (navigator.share) {
        try {
            await navigator.share({ title: shareTitle, text: shareText, url: storeUrl });
            return;
        } catch (err) {
            if (err && err.name === "AbortError") return;
        }
    }
    try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
            await navigator.clipboard.writeText(storeUrl);
        }
        showCaramelToast("تم نسخ رابط متجر كارامل بنجاح!");
    } catch (e) {
        if (typeof launchWhatsAppTarget === "function") {
            launchWhatsAppTarget(`https://wa.me/?text=${encodeURIComponent(shareText)}`);
        }
    }
}

(function initServiceWorkerQuietly() {
    if (isAppRunningStandalone() && getSavedAppliedBuildVersion() !== APP_BUILD_VERSION) {
        setSavedAppliedBuildVersion(APP_BUILD_VERSION);
    }
    syncHeaderInstallOrUpdateButton();

    if (!("serviceWorker" in navigator)) return;

    let isReloadingForUpdate = false;

    const activateWorker = reg => {
        if (reg && reg.waiting) {
            reg.waiting.postMessage({ type: "SKIP_WAITING" });
        }
    };

    navigator.serviceWorker.addEventListener("controllerchange", () => {
        if (isReloadingForUpdate) return;
        setSavedAppliedBuildVersion(APP_BUILD_VERSION);
        if (document.hidden) {
            isReloadingForUpdate = true;
            window.location.reload();
        } else {
            pendingSilentUpdate = true;
            syncHeaderInstallOrUpdateButton();
        }
    });

    document.addEventListener("visibilitychange", () => {
        if (document.hidden) {
            lastHiddenAt = Date.now();
            return;
        }
        syncHeaderInstallOrUpdateButton();
        const awayDuration = lastHiddenAt ? (Date.now() - lastHiddenAt) : 0;
        if (pendingSilentUpdate && awayDuration > 8000 && !isReloadingForUpdate) {
            isReloadingForUpdate = true;
            pendingSilentUpdate = false;
            window.location.reload();
        }
    });

    window.addEventListener("load", async () => {
        try {
            const pathname = window.location.pathname || "/";
            const isSubdir = pathname.indexOf("/Carmelastore/") === 0 || pathname === "/Carmelastore";
            const swUrl = isSubdir ? "/Carmelastore/sw.js" : "./sw.js";
            const swScope = isSubdir ? "/Carmelastore/" : "./";

            const reg = await navigator.serviceWorker.register(swUrl, {
                scope: swScope,
                updateViaCache: "none"
            });

            if (reg.waiting && navigator.serviceWorker.controller) {
                pendingSilentUpdate = true;
                syncHeaderInstallOrUpdateButton();
                activateWorker(reg);
            }

            reg.update().catch(() => {});

            reg.addEventListener("updatefound", () => {
                const newWorker = reg.installing;
                if (!newWorker) return;
                newWorker.addEventListener("statechange", () => {
                    if (newWorker.state === "installed" && navigator.serviceWorker.controller) {
                        pendingSilentUpdate = true;
                        syncHeaderInstallOrUpdateButton();
                        activateWorker(reg);
                    }
                });
            });
        } catch (e) {}
    });
})();

const CATEGORY_NAMES = {
    all: "الكل",
    trends: "ترندات",
    home: "المنزل",
    appliances: "الأدوات الكهربائية",
    phones: "الهواتف والإكسسوارات",
    jewelry: "مجوهرات وإكسسوارات",
    perfume: "الجمال والصحة",
    school: "اللوازم المكتبية والمدرسة",
    gifts: "الهدايا",
    tafse: "هاند ميد",
    women: "النساء",
    men: "الرجال",
    kids: "الأطفال"
};

const CATEGORY_SUBTITLES = {
    all: "تشكيلة المتجر بالكامل",
    trends: "أحدث الترندات والمنتجات الرائجة",
    home: "تنظيم، مطبخ، ومفروشات",
    appliances: "أجهزة وأدوات كهربائية منزلية",
    phones: "هواتف، شواحن، وسماعات",
    jewelry: "إكسسوارات، سلاسل، وخواتم",
    perfume: "عطور، عناية شخصية، وصحة",
    school: "كشاكيل، أقلام، وأدوات دراسة",
    gifts: "هدايا مخصصة وذكريات",
    tafse: "شغل يدوي ومكرميات",
    women: "أزياء وعناية نسائية",
    men: "اختيارات عملية للرجال",
    kids: "مستلزمات وتفاصيل للأطفال"
};

const CATEGORY_THEME_META = {
    all:        { bar: "#e5be96", bg: "rgba(200, 150, 102, 0.18)", stroke: "#c89666" },
    trends:     { bar: "#f97316", bg: "#ffedd5", stroke: "#ea580c" },
    home:       { bar: "#d4a373", bg: "#faefe3", stroke: "#996738" },
    appliances: { bar: "#38bdf8", bg: "#e0f2fe", stroke: "#0284c7" },
    phones:     { bar: "#818cf8", bg: "#e0e7ff", stroke: "#4338ca" },
    jewelry:    { bar: "#fb7185", bg: "#ffe4e6", stroke: "#be123c" },
    perfume:    { bar: "#60a5fa", bg: "#dbeafe", stroke: "#1d4ed8" },
    school:     { bar: "#0ea5e9", bg: "#e0f2fe", stroke: "#0369a1" },
    gifts:      { bar: "#f472b6", bg: "#fce7f3", stroke: "#be185d" },
    tafse:      { bar: "#84a98c", bg: "#e8f0ea", stroke: "#354f52" },
    women:      { bar: "#fbbf24", bg: "#fef3c7", stroke: "#b45309" },
    men:        { bar: "#94a3b8", bg: "#e2e8f0", stroke: "#1e293b" },
    kids:       { bar: "#22d3ee", bg: "#cffafe", stroke: "#0e7490" }
};

function buildCategoryGraphicSvg(catKey, customStroke = "") {
    const s = customStroke || (CATEGORY_THEME_META[catKey]?.stroke || "#996738");
    switch (catKey) {
        case "trends":
            return `<svg viewBox="0 0 32 32" fill="none" stroke="${s}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M16 4c1.5 4.2 5.5 6.5 5.5 11.5a5.5 5.5 0 1 1-11 0c0-2.1.9-3.9 2.2-5.4.3 2.1 1.6 3.2 2.8 3.2-.6-3.1-.4-6.1.5-9.3z"></path></svg>`;
        case "appliances":
            return `<svg viewBox="0 0 32 32" fill="none" stroke="${s}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 4L8 18h8l-2 10 10-14h-8l2-10z"></path></svg>`;
        case "phones":
            return `<svg viewBox="0 0 32 32" fill="none" stroke="${s}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9.5" y="4.5" width="13" height="23" rx="2.8"></rect><path d="M14 7.5h4"></path><circle cx="16" cy="24" r="1" fill="${s}" stroke="none"></circle></svg>`;
        case "jewelry":
            return `<svg viewBox="0 0 32 32" fill="none" stroke="${s}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 7l7 5 7-5"></path><circle cx="16" cy="18.5" r="7"></circle><path d="M16 14.5l2.2 2.2-2.2 2.2-2.2-2.2 2.2-2.2z"></path></svg>`;
        case "school":
            return `<svg viewBox="0 0 32 32" fill="none" stroke="${s}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="6" y="5" width="16" height="22" rx="2.5"></rect><path d="M10 11h8M10 15h6"></path><path d="M22 8l4 4-8 8-4 1 1-4 7-9z"></path></svg>`;
        case "home":
            return `<svg viewBox="0 0 32 32" fill="none" stroke="${s}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 14.5L16 5.5l11 9V26a1.5 1.5 0 0 1-1.5 1.5h-19A1.5 1.5 0 0 1 5 26V14.5z"></path><path d="M13 27.5v-8h6v8"></path></svg>`;
        case "kids":
            return `<svg viewBox="0 0 32 32" fill="none" stroke="${s}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="16" cy="17" r="9.5"></circle><circle cx="13" cy="15.5" r="1.2" fill="${s}" stroke="none"></circle><circle cx="19" cy="15.5" r="1.2" fill="${s}" stroke="none"></circle><path d="M12.5 19.5c1.1 1.5 2.2 2.2 3.5 2.2s2.4-.7 3.5-2.2"></path><path d="M16 7.5c1.2-2 3-2 3.8-0.8"></path></svg>`;
        case "tafse":
            return `<svg viewBox="0 0 32 32" fill="none" stroke="${s}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 7h16"></path><path d="M11 7v10c0 3 2.2 4.5 5 4.5s5-1.5 5-4.5V7"></path><path d="M12.5 21.5v5.5M16 21.5v6M19.5 21.5v5.5"></path></svg>`;
        case "men":
            return `<svg viewBox="0 0 32 32" fill="none" stroke="${s}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 7l5 3 5-3 4 4.5-3.5 3.5V26h-11V15L7 11.5 11 7z"></path></svg>`;
        case "women":
            return `<svg viewBox="0 0 32 32" fill="none" stroke="${s}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="16" cy="13" r="6.5"></circle><path d="M16 19.5v8M12.5 24.5h7"></path></svg>`;
        case "perfume":
            return `<svg viewBox="0 0 32 32" fill="none" stroke="${s}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="13" y="4.5" width="6" height="3.5" rx="1"></rect><rect x="9.5" y="10.5" width="13" height="16.5" rx="4.5"></rect><path d="M13 18.5h6"></path></svg>`;
        case "gifts":
            return `<svg viewBox="0 0 32 32" fill="none" stroke="${s}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="6.5" y="14" width="19" height="12.5" rx="2"></rect><rect x="5" y="10.5" width="22" height="4" rx="1.5"></rect><path d="M16 10.5v16"></path><path d="M16 10.5c-1.8-3.5-6.2-3.8-6.2-1 0 1.8 3.5 1.4 6.2 1zm0 0c1.8-3.5 6.2-3.8 6.2-1 0 1.8-3.5 1.4-6.2 1z"></path></svg>`;
        default:
            return `<svg viewBox="0 0 32 32" fill="none" stroke="${s}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5.5" y="5.5" width="8.5" height="8.5" rx="2"></rect><rect x="18" y="5.5" width="8.5" height="8.5" rx="2"></rect><rect x="5.5" y="18" width="8.5" height="8.5" rx="2"></rect><rect x="18" y="18" width="8.5" height="8.5" rx="2"></rect></svg>`;
    }
}

function applyCategoryPageMood(category) {
    const validModes = ["all", "trends", "home", "appliances", "phones", "jewelry", "school", "tafse", "kids", "women", "men", "gifts", "perfume"];
    const mode = validModes.includes(category) ? category : "all";
    document.body.className = document.body.className
        .split(/\s+/)
        .filter(cls => cls && !cls.startsWith("cat-mode-"))
        .concat(`cat-mode-${mode}`)
        .join(" ");
}

const SHIREEN_PRODUCT_IDS = new Set([
    "hm-1", "hm-32", "hm-33", "hm-35", "hm-36", "hm-37", "hm-39",
    "hm-40", "hm-41", "hm-42", "hm-43", "hm-44", "hm-45", "hm-46", "hm-47",
    "hm-48", "hm-49", "hm-50", "hm-51", "hm-52", "hm-53", "hm-54", "hm-55",
    "hm-56", "hm-57", "hm-58", "hm-59", "hm-60", "hm-61",
    "hm-62", "hm-63", "hm-64", "hm-65", "hm-66", "hm-67",
    "tafse-1", "tafse-2", "tafse-3", "tafse-4", "tafse-5", "tafse-23",
    "wmn-1", "wmn-2", "wmn-3",
    "htm-5", "htm-6", "htm-7", "htm-8", "htm-9", "htm-10", "htm-11", "htm-12",
    "htm-13", "htm-14", "htm-15", "libr-29",
    "brf-1", "brf-2", "brf-3", "brf-4", "brf-5", "brf-6", "brf-7", "brf-8",
    "brf-9", "brf-10", "brf-11", "brf-12", "brf-13", "brf-14", "brf-16"
]);

const UMM_WALEED_PRODUCT_IDS = new Set([
    "amn-1", "amn-2", "amn-3", "amn-4", "amn-5", "amn-6", "amn-7", "amn-8", "amn-9", "amn-10",
    "hm-2", "hm-3", "hm-4", "hm-5", "hm-6", "hm-7", "hm-8", "hm-19",
    "hm-9", "hm-10", "hm-11", "hm-12", "hm-34", "hm-38",
    "hm-14", "hm-15", "hm-16", "hm-17",
    "hm-22", "hm-23", "hm-26", "hm-28", "hm-29", "hm-30", "hm-31"
]);

const UMM_AMMAR_PRODUCT_IDS = new Set([
    "tafse-6", "tafse-7", "tafse-8", "tafse-9", "tafse-10", "tafse-11", "tafse-12",
    "tafse-13", "tafse-14", "tafse-15", "tafse-16", "tafse-17", "tafse-18", "tafse-19",
    "tafse-20", "tafse-21", "tafse-22",
    "om-ammar-1", "om-ammar-2", "om-ammar-3", "om-ammar-pearl-bag-350"
]);

function resolveMerchantNameFromFile(fileNameOrUrl) {
    const cleanBase = String(fileNameOrUrl || "")
        .split("/").pop()
        .replace(/\.json$/i, "")
        .toLowerCase()
        .trim();
    if (KNOWN_MERCHANT_SLUGS[cleanBase]) return KNOWN_MERCHANT_SLUGS[cleanBase];
    if (!cleanBase) return "";
    return cleanBase
        .replace(/[-_]+/g, " ")
        .replace(/\b\w/g, ch => ch.toUpperCase());
}

function inferCategorySmartly(rawCat, title = "", desc = "") {
    const validKeys = Object.keys(CATEGORY_NAMES).filter(k => k !== "all");
    const normFn = typeof normalizeText === "function" ? normalizeText : (s => String(s || "").trim().toLowerCase());
    const normCat = normFn(rawCat || "");
    if (validKeys.includes(normCat)) return normCat;

    const catAliases = {
        "ترندات": "trends", "ترند": "trends", "الترندات": "trends", "الترند": "trends", "trends": "trends", "trend": "trends",
        "المنزل": "home", "منزل": "home", "مطبخ": "home", "ادوات منزليه": "home", "ديكور": "home",
        "الادوات الكهربائيه": "appliances", "ادوات كهربائيه": "appliances", "كهربائيات": "appliances", "اجهزه كهربائيه": "appliances", "كهرباء": "appliances",
        "الهواتف والاكسسوارات": "phones", "هواتف": "phones", "موبايل": "phones", "موبايلات": "phones", "اكسسوارات موبايل": "phones", "شواحن": "phones", "سماعات": "phones",
        "مجوهرات واكسسوارات": "jewelry", "مجوهرات": "jewelry", "اكسسوارات": "jewelry", "حلي": "jewelry", "سلاسل": "jewelry", "خواتم": "jewelry", "اساور": "jewelry",
        "الجمال والصحه": "perfume", "الجمال": "perfume", "الصحه": "perfume", "صحه": "perfume", "تجميل": "perfume",
        "اللوازم المكتبيه والمدرسه": "school", "لوازم مكتبيه": "school", "مكتبيه": "school",
        "المدرسه": "school", "مدرسه": "school", "مكتبه": "school", "ادوات مدرسيه": "school", "قرطاسيه": "school",
        "هاند ميد": "tafse", "هاندميد": "tafse", "يدوي": "tafse", "مكرميه": "tafse", "تفصيل": "tafse",
        "الاطفال": "kids", "اطفال": "kids", "بيبي": "kids", "العاب": "kids",
        "النساء": "women", "نساء": "women", "حريمي": "women", "بناتي": "women", "ملابس حريمي": "women",
        "الرجال": "men", "رجال": "men", "رجالي": "men", "شبابي": "men",
        "العنايه والعطور": "perfume", "عطور": "perfume", "برفان": "perfume", "برفانات": "perfume", "عنايه": "perfume", "سبلاش": "perfume",
        "الهدايا": "gifts", "هدايا": "gifts", "هديه": "gifts", "طباعه": "gifts"
    };
    if (catAliases[normCat]) return catAliases[normCat];

    const combined = normFn(`${rawCat || ""} ${title} ${desc}`);
    if (/(موبايل|هاتف|تليفون|ايفون|سامسونج|ريلمي|شاومي|انفنكس|شاحن|باور بنك|كفر|سكرينه|سماعه بلوتوث|ايربودز|وصله|كابل)/.test(combined)) return "phones";
    if (/(خلاط|مكواه|مكواة|كاتل|غلايه|مضرب|هاند بلندر|ميكروويف|سشوار|مجفف شعر|مروحه|لمبه|ليد|فيشه|مشترك|كهربائيه|كهربائي)/.test(combined)) return "appliances";
    if (/(مجوهرات|ذهب|فضه|فضة|انسيال|سلسله|سلسلة|خاتم|حلق|اسوره|اسواره|خلخال|دبله|تعليقه|اكسسوارات حريمي|اكسسوار)/.test(combined)) return "jewelry";
    if (/(عطر|برفان|سبلاش|اسبلش|مخمريه|بادي|لوشن|كريم|شامبو|ماسك|تجميل|ميك اب|مكياج|روج|واقي شمس|سيروم|صحه|طبي|عنايه)/.test(combined)) return "perfume";
    if (/(كشكول|نوت بوك|دفتر|قلم|اقلام|استيكه|برايه|مسطره|كراسه|دفتر|ملف|مكتب|سبوره|الوان|مدرس|مكتبي|قرطاسيه)/.test(combined)) return "school";
    if (/(هاند ميد|مكرميه|خرز|لولي|كروشيه|تطريز|عبايه|ملحفه)/.test(combined)) return "tafse";
    if (/(هديه|هدايا|بوكس|مرايا سحريه|طباعه|مج حراري)/.test(combined)) return "gifts";
    if (/(اطفال|طفل|بيبي|لعبه|العاب)/.test(combined)) return "kids";
    if (/(حريمي|نسائي|طرحه|بلوزه|دريس|فستان|بيجامه حريمي)/.test(combined)) return "women";
    if (/(رجالي|شبابي|محفظه رجالي|تيشيرت رجالي)/.test(combined)) return "men";
    return "home";
}

function inferAdditionalCategoriesSmartly(primaryCat, title = "", desc = "", badge = "", rawCategory = "") {
    const normFn = typeof normalizeText === "function" ? normalizeText : (s => String(s || "").toLowerCase());
    const combined = normFn(`${rawCategory} ${title} ${desc} ${badge}`);
    const extras = new Set();
    if (primaryCat) extras.add(primaryCat);
    if (/(ترندات|ترند|trends|trend)/i.test(combined)) extras.add("trends");
    if (/(هديه|هدية|هدايا|بوكس|تغليف)/.test(combined)) extras.add("gifts");
    if (/(شاحن|سماعه|كفر|موبايل|هاتف)/.test(combined)) extras.add("phones");
    if (/(خلاط|مكواه|مكواة|كاتل|غلايه|مروحه|كهربائيه)/.test(combined)) extras.add("appliances");
    if (/(سلسله|خاتم|اسوره|حلق|مجوهرات|اكسسوار)/.test(combined)) extras.add("jewelry");
    if (/(عطر|برفان|سبلاش|كريم|تجميل|عنايه|صحه)/.test(combined)) extras.add("perfume");
    if (/(كشكول|قلم|دفتر|مكتب|مدرسه|مكتبيه)/.test(combined)) extras.add("school");
    return Array.from(extras);
}

function inferMerchantForProduct(product, fallbackMerchant = "") {
    if (!product) return fallbackMerchant || "متجر كارامل";
    const directMerchant = product.merchant || product.seller || product.vendor || product.store || product.owner;
    if (directMerchant && String(directMerchant).trim()) return String(directMerchant).trim();
    if (SHIREEN_PRODUCT_IDS.has(product.id)) return "شيرين غريب";
    if (UMM_AMMAR_PRODUCT_IDS.has(product.id)) return "أم عمار";
    if (UMM_WALEED_PRODUCT_IDS.has(product.id) || (product.id && String(product.id).startsWith("amn-"))) return "أم وليد";
    if (product.id && String(product.id).startsWith("libr-")) return "محمد غريب";
    if (product.id && String(product.id).startsWith("tafse-")) return "كارامل للهاند ميد";
    if (product.id && String(product.id).startsWith("wmn-")) return "أم عمار";
    if (fallbackMerchant) return fallbackMerchant;
    return "متجر كارامل";
}

function parseNumericPrice(rawPrice) {
    if (typeof rawPrice === "number") return Number.isFinite(rawPrice) && rawPrice >= 0 ? rawPrice : 0;
    const normDigits = typeof normalizeArabicDigits === "function" ? normalizeArabicDigits : (s => String(s || ""));
    const cleaned = normDigits(String(rawPrice || "")).replace(/[^\d.]/g, "");
    const num = parseFloat(cleaned);
    return Number.isFinite(num) && num >= 0 ? num : 0;
}

function extractRawItemsFromJsonPayload(payload, fileMerchantName = "") {
    if (!payload) return { items: [], fileMerchant: fileMerchantName, fileStyle: "" };
    let detectedMerchant = fileMerchantName;
    let detectedStyle = "";

    if (Array.isArray(payload)) {
        return { items: payload, fileMerchant: detectedMerchant, fileStyle: detectedStyle };
    }

    if (typeof payload === "object") {
        if (payload.merchant || payload.merchantName || payload.seller || payload.name) {
            const topName = payload.merchant || payload.merchantName || payload.seller || (!payload.price && !payload.img ? payload.name : "");
            if (topName && typeof topName === "string") detectedMerchant = topName.trim();
        }
        if (payload.style || payload.theme || payload.cardStyle) {
            detectedStyle = String(payload.style || payload.theme || payload.cardStyle).trim();
        }

        const arrayKeys = ["products", "items", "data", "catalog", "list", "offers", "goods"];
        for (const key of arrayKeys) {
            if (Array.isArray(payload[key])) {
                return { items: payload[key], fileMerchant: detectedMerchant, fileStyle: detectedStyle };
            }
        }

        const collected = [];
        Object.entries(payload).forEach(([key, val]) => {
            if (Array.isArray(val)) {
                val.forEach(entry => {
                    if (entry && typeof entry === "object") {
                        collected.push({ category: entry.category || key, ...entry });
                    }
                });
            } else if (val && typeof val === "object" && (val.title || val.name || val.price || val.img || val.image)) {
                collected.push({ id: val.id || key, ...val });
            }
        });
        if (collected.length) {
            return { items: collected, fileMerchant: detectedMerchant, fileStyle: detectedStyle };
        }
    }

    return { items: [], fileMerchant: detectedMerchant, fileStyle: detectedStyle };
}

function collectExtraSearchableTextFromRaw(rawItem) {
    const skipKeys = new Set(["id", "code", "sku", "img", "image", "photo", "imgUrl", "imageUrl", "thumbnail", "thumb", "picture", "pic", "images", "photos", "imgs", "gallery", "url", "link", "download_url", "merchant", "seller", "vendor", "store", "owner"]);
    const parts = [];
    const walk = (v, depth = 0) => {
        if (depth > 3 || v === null || v === undefined) return;
        if (typeof v === "string" || typeof v === "number" || typeof v === "boolean") {
            const s = String(v).trim();
            if (s && !/^https?:\/\//i.test(s)) parts.push(s);
        } else if (Array.isArray(v)) {
            v.forEach(item => walk(item, depth + 1));
        } else if (typeof v === "object") {
            Object.entries(v).forEach(([k, val]) => {
                if (!skipKeys.has(k)) {
                    parts.push(k);
                    walk(val, depth + 1);
                }
            });
        }
    };
    walk(rawItem, 0);
    return parts.join(" ");
}

function normalizeRawJsonProduct(rawItem, index, slugPrefix, fileMerchant, fileStyle) {
    if (!rawItem || typeof rawItem !== "object") return null;
    const itemTitle = String(rawItem.title || rawItem.name || rawItem.product_name || rawItem.productName || "").trim();
    if (!itemTitle) return null;

    const itemId = String(rawItem.id || rawItem.code || rawItem.sku || `${slugPrefix}-${index + 1}`).trim();
    const itemDesc = String(rawItem.desc || rawItem.description || rawItem.details || rawItem.notes || "").trim();
    const extractedImgs = extractImagesFromRawProduct(rawItem);
    const rawPriceVal = rawItem.price ?? rawItem.cost ?? rawItem.amount ?? rawItem.salePrice ?? 0;
    const numericPrice = parseNumericPrice(rawPriceVal);
    const priceLabel = rawItem.priceLabel || (typeof rawPriceVal === "string" && /[a-zA-Z\u0600-\u06FF]/.test(rawPriceVal) ? rawPriceVal.trim() : "");
    const rawCategory = rawItem.category || rawItem.section || rawItem.department || rawItem.type || "";
    const resolvedCategory = inferCategorySmartly(rawCategory, itemTitle, itemDesc);
    const extraSearchText = collectExtraSearchableTextFromRaw(rawItem);

    const normalized = {
        ...rawItem,
        id: itemId,
        title: itemTitle,
        desc: itemDesc,
        img: extractedImgs[0] || "",
        images: extractedImgs,
        price: numericPrice,
        priceLabel: priceLabel || undefined,
        subPrice: rawItem.subPrice || rawItem.oldPrice || rawItem.unit || "",
        category: resolvedCategory,
        badge: String(rawItem.badge || rawItem.tag || rawItem.label || "").trim(),
        cardStyle: String(rawItem.style || rawItem.cardStyle || fileStyle || "").trim().toLowerCase(),
        _extraSearchText: extraSearchText
    };

    normalized.merchant = inferMerchantForProduct(normalized, fileMerchant);
    const existingExtraCats = Array.isArray(rawItem.categories) ? rawItem.categories.map(c => inferCategorySmartly(c, itemTitle, itemDesc)) : [];
    normalized.soldOutImages = Array.isArray(rawItem.soldOutImages)
        ? rawItem.soldOutImages.map(u => normalizeProductImageUrl(u)).filter(Boolean)
        : [];
    if (rawItem.trend === true || rawItem.isTrend === true || String(rawItem.spotlight || "").trim().toLowerCase() === "trends" || String(rawItem.spotlight || "").trim().toLowerCase() === "both") {
        existingExtraCats.push("trends");
    }
    normalized.categories = Array.from(new Set([...existingExtraCats, ...inferAdditionalCategoriesSmartly(resolvedCategory, itemTitle, itemDesc, normalized.badge, rawCategory)]));
    return normalized;
}

const PRODUCTS = Array.isArray(window.PRODUCTS) ? window.PRODUCTS : [];
window.PRODUCTS = PRODUCTS;

function buildGitHubRawUrl(normalizedPath) {
    if (!hasGlobalConfig()) return "";
    const owner = GITHUB_MERCHANTS_CONFIG.owner || "Caramelstoresuez";
    const repo = GITHUB_MERCHANTS_CONFIG.repo || "Carmelastore";
    const branch = GITHUB_MERCHANTS_CONFIG.branch || "main";
    return `https://raw.githubusercontent.com/${owner}/${repo}/${branch}/${normalizedPath}`;
}

function getMerchantsFolderName() {
    if (hasGlobalConfig() && GITHUB_MERCHANTS_CONFIG.folder) {
        return String(GITHUB_MERCHANTS_CONFIG.folder).replace(/^\.?\/+|\/+$/g, "");
    }
    return "merchants";
}

async function discoverMerchantJsonSources(forceRefresh = false) {
    const sourcesMap = new Map();
    const qSuffix = forceRefresh ? `?ts=${Date.now()}` : "";
    const folderName = getMerchantsFolderName();

    const registerJsonPath = (relPath, customDownloadUrl = "") => {
        const normalizedPath = String(relPath || "").replace(/^\.?\/+/, "").trim();
        if (!normalizedPath || !/\.json$/i.test(normalizedPath)) return;
        const key = normalizedPath.toLowerCase();
        if (!sourcesMap.has(key)) {
            const fileName = normalizedPath.split("/").pop();
            const slug = fileName.replace(/\.json$/i, "");
            sourcesMap.set(key, {
                slug,
                localUrl: normalizedPath,
                rawUrl: customDownloadUrl || buildGitHubRawUrl(normalizedPath),
                defaultMerchant: resolveMerchantNameFromFile(fileName)
            });
        }
    };

    let loadedManifest = false;
    try {
        const indexJsonResp = await fetch(`./${folderName}/index.json${qSuffix}`, { cache: forceRefresh ? "no-store" : "default" });
        if (indexJsonResp && indexJsonResp.ok) {
            const idxData = await indexJsonResp.json();
            const fileEntries = Array.isArray(idxData) ? idxData : (Array.isArray(idxData?.files) ? idxData.files : []);
            fileEntries.forEach(entry => {
                if (typeof entry === "string") {
                    registerJsonPath(entry.includes("/") ? entry : `${folderName}/${entry}`);
                } else if (entry && typeof entry === "object") {
                    const p = entry.path || entry.file || entry.name || "";
                    if (p) registerJsonPath(p.includes("/") ? p : `${folderName}/${p}`, entry.url || "");
                }
            });
            loadedManifest = fileEntries.length > 0;
        }
    } catch (e) {}

    if (!loadedManifest && hasGlobalConfig()) {
        try {
            const owner = GITHUB_MERCHANTS_CONFIG.owner || "Caramelstoresuez";
            const repo = GITHUB_MERCHANTS_CONFIG.repo || "Carmelastore";
            const branch = GITHUB_MERCHANTS_CONFIG.branch || "main";
            const apiUrl = `https://api.github.com/repos/${owner}/${repo}/contents/${folderName}?ref=${branch}`;
            const apiResp = await fetch(apiUrl, { cache: forceRefresh ? "no-store" : "default" });
            if (apiResp && apiResp.ok) {
                const filesList = await apiResp.json();
                if (Array.isArray(filesList)) {
                    filesList.forEach(f => {
                        if (f && f.type === "file" && /\.json$/i.test(f.name) && f.name.toLowerCase() !== "index.json") {
                            registerJsonPath(`${folderName}/${f.name}`, f.download_url || "");
                        }
                    });
                }
            }
        } catch (e) {}
    }

    FALLBACK_MERCHANT_FILES.forEach(path => registerJsonPath(path));
    return Array.from(sourcesMap.values());
}

async function fetchWithTimeoutAndRetry(url, fetchInit = {}, timeoutMs = 6500, retries = 1) {
    for (let attempt = 0; attempt <= retries; attempt++) {
        const controller = typeof AbortController !== "undefined" ? new AbortController() : null;
        const timer = controller ? setTimeout(() => controller.abort(), timeoutMs) : null;
        try {
            const resp = await fetch(url, {
                ...fetchInit,
                signal: controller ? controller.signal : undefined
            });
            if (timer) clearTimeout(timer);
            if (resp && resp.ok) return resp;
        } catch (e) {
            if (timer) clearTimeout(timer);
            if (attempt < retries) {
                await new Promise(r => setTimeout(r, 180 * (attempt + 1)));
            }
        }
    }
    return null;
}

async function fetchJsonWithFallback(source, forceRefresh = false) {
    const qSuffix = forceRefresh ? `?ts=${Date.now()}` : "";
    const urlsToTry = [
        `${source.localUrl}${qSuffix}`,
        source.rawUrl ? `${source.rawUrl}${qSuffix}` : ""
    ].filter(Boolean);

    for (const url of urlsToTry) {
        try {
            const resp = await fetchWithTimeoutAndRetry(
                url,
                { cache: forceRefresh ? "no-store" : "default" },
                6500,
                1
            );
            if (resp && resp.ok) {
                const text = await resp.text();
                const cleanText = text.replace(/^\uFEFF/, "").trim();
                if (cleanText) return JSON.parse(cleanText);
            }
        } catch (e) {}
    }
    return null;
}

function invalidateSearchSuggestionCache() {
    cachedSearchSuggestionChips = null;
    cachedSuggestionCatalogSize = -1;
}

async function loadMerchantProductsFromJson(forceRefresh = false) {
    isLoadingJsonProducts = true;
    window.isLoadingJsonProducts = true;
    if (typeof renderProducts === "function") renderProducts(currentCategory);
    await window.loadStoreConfigFromJson(forceRefresh);

    const merchantSources = await discoverMerchantJsonSources(forceRefresh);
    const jsonProductsById = new Map();

    const fetchedPayloads = await Promise.all(
        merchantSources.map(async source => ({
            source,
            payload: await fetchJsonWithFallback(source, forceRefresh)
        }))
    );

    fetchedPayloads.forEach(({ source, payload }) => {
        if (!payload) return;
        const { items, fileMerchant, fileStyle } = extractRawItemsFromJsonPayload(payload, source.defaultMerchant);
        const slugPrefix = source.slug.replace(/[^a-z0-9\u0600-\u06FF]/gi, "-");
        const payloadLogo = payload.logo || payload.merchantLogo || payload.brandLogo || "";
        if (payloadLogo && fileMerchant) {
            registerMerchantLogo(fileMerchant, payloadLogo);
        }
        items.forEach(rawItem => {
            if (!rawItem || typeof rawItem !== "object") return;
            const itemMerchant = String(rawItem.merchant || rawItem.seller || rawItem.store || fileMerchant || "").trim();
            const itemLogo = rawItem.merchantLogo || rawItem.logo || "";
            if (itemMerchant && itemLogo) {
                registerMerchantLogo(itemMerchant, itemLogo);
            }
        });

        items.forEach((rawItem, idx) => {
            const normalized = normalizeRawJsonProduct(rawItem, idx, slugPrefix, fileMerchant, fileStyle);
            if (!normalized) return;
            const uniqueKey = `${slugPrefix}::${normalized.id}`;
            jsonProductsById.set(uniqueKey, normalized);
        });
    });

    const loadedList = Array.from(jsonProductsById.values());
    PRODUCTS.splice(0, PRODUCTS.length, ...loadedList);
    window.PRODUCTS = PRODUCTS;
    invalidateSearchSuggestionCache();
    if (typeof rebuildSearchIndex === "function") rebuildSearchIndex();
    if (typeof bumpCatalogStateVersion === "function") bumpCatalogStateVersion();
    isLoadingJsonProducts = false;
    window.isLoadingJsonProducts = false;

    renderMerchantsQuickStrip();
    renderSmartSearchSuggestions();
    if (typeof renderSpotlightBoxes === "function") renderSpotlightBoxes();
    if (typeof renderProducts === "function") renderProducts(currentCategory);
    if (typeof setupInfiniteScrollObserver === "function") setupInfiniteScrollObserver();
    if (typeof updateCartUI === "function") updateCartUI();
    updateWishlistUI();
    applyUrlDeepLinkParams();
}

function applyUrlDeepLinkParams() {
    try {
        const params = new URLSearchParams(window.location.search || "");
        const productParam = (params.get("product") || "").trim();
        const catParam = (params.get("category") || "").trim();
        const merchantParam = (params.get("merchant") || "").trim();
        const normFn = typeof normalizeText === "function" ? normalizeText : (s => String(s || "").trim().toLowerCase());

        if (catParam && CATEGORY_NAMES[catParam] && typeof filterByCategory === "function") {
            const tabEl = document.querySelector(`.quick-top-tabs .quick-tab-item[data-quick="${catParam}"]`);
            filterByCategory(catParam, tabEl || null, true);
        }

        if (merchantParam && PRODUCTS.length && typeof filterByMerchant === "function") {
            const matchedMerchant = PRODUCTS.find(p => normFn(p.merchant) === normFn(merchantParam))?.merchant || merchantParam;
            filterByMerchant(matchedMerchant, true);
        }

        if (productParam && PRODUCTS.length && typeof openImageModal === "function") {
            const found = PRODUCTS.find(p => String(p.id) === productParam);
            if (found) {
                const targetImg = found.img || (Array.isArray(found.images) ? found.images[0] : "") || "";
                setTimeout(() => openImageModal(targetImg, found.id), 420);
            }
        }
    } catch (e) {}
}

let currentCategory = typeof window.currentCategory === "string" ? window.currentCategory : "all";
let currentMerchant = typeof window.currentMerchant === "string" ? window.currentMerchant : "";
let currentMaxPrice = Number(window.currentMaxPrice) || 0;
window.currentCategory = currentCategory;
window.currentMerchant = currentMerchant;
window.currentMaxPrice = currentMaxPrice;

function setPriceFilter(maxPrice) {
    currentMaxPrice = Number(maxPrice) || 0;
    window.currentMaxPrice = currentMaxPrice;
    if (typeof renderProducts === "function") renderProducts(currentCategory);
    if (typeof scrollToProductsTop === "function") scrollToProductsTop();
}

function setSortMode(mode) {
    currentSortMode = mode || "smart";
    window.currentSortMode = currentSortMode;
    if (typeof renderProducts === "function") renderProducts(currentCategory);
}

function renderSmartPriceChips(baseList) {
    const container = document.getElementById("smartPriceChipsContainer");
    if (!container) return;

    const prices = (baseList || [])
        .map(p => Number(p.price) || 0)
        .filter(val => val > 0);

    const tiers = [100, 200, 300, 400, 500, 600, 700, 800, 900, 1000];
    const availableTiers = tiers.filter(tier => prices.some(pr => pr <= tier));
    const hasAbove1000 = prices.some(pr => pr > 1000);

    if (currentMaxPrice > 0 && currentMaxPrice <= 1000 && !availableTiers.includes(currentMaxPrice)) {
        currentMaxPrice = 0;
        window.currentMaxPrice = 0;
    }

    let html = `<button type="button" class="price-chip-btn ${currentMaxPrice === 0 ? "active" : ""}" onclick="setPriceFilter(0)">الكل</button>`;
    availableTiers.forEach(tier => {
        html += `<button type="button" class="price-chip-btn ${currentMaxPrice === tier ? "active" : ""}" onclick="setPriceFilter(${tier})">حتى ${tier} ج</button>`;
    });
    if (hasAbove1000) {
        html += `<button type="button" class="price-chip-btn ${currentMaxPrice === 1001 ? "active" : ""}" onclick="setPriceFilter(1001)">أكثر من 1000 ج</button>`;
    }
    container.innerHTML = html;
}

function getSavedSearchHistory() {
    try {
        const storageKey = typeof SEARCH_HISTORY_KEY === "string" ? SEARCH_HISTORY_KEY : "caramel_search_history_v1";
        const raw = localStorage.getItem(storageKey);
        const arr = raw ? JSON.parse(raw) : [];
        return Array.isArray(arr) ? arr.filter(Boolean).slice(0, 4) : [];
    } catch (e) {
        return [];
    }
}

function saveSearchTermToHistory(term) {
    const clean = String(term || "").trim();
    if (clean.length < 2) return;
    const normFn = typeof normalizeText === "function" ? normalizeText : (s => String(s || "").trim().toLowerCase());
    try {
        const storageKey = typeof SEARCH_HISTORY_KEY === "string" ? SEARCH_HISTORY_KEY : "caramel_search_history_v1";
        const existing = getSavedSearchHistory().filter(t => normFn(t) !== normFn(clean));
        const next = [clean, ...existing].slice(0, 4);
        localStorage.setItem(storageKey, JSON.stringify(next));
    } catch (e) {}
}

function buildDynamicSuggestionTerms(normFn, defaults) {
    const freqMap = new Map();
    const stopWords = new Set(["من", "في", "على", "مع", "او", "و", "ال", "قطعه", "منتج", "جنيه", "مقاس", "لون"]);

    PRODUCTS.forEach(p => {
        const words = normFn(`${p.title || ""} ${p.badge || ""}`).split(" ");
        words.forEach(w => {
            if (w.length >= 3 && !stopWords.has(w)) {
                freqMap.set(w, (freqMap.get(w) || 0) + 1);
            }
        });
    });

    return Array.from(freqMap.entries())
        .sort((a, b) => b[1] - a[1])
        .map(([w]) => w)
        .filter(w => !defaults.some(d => normFn(d) === w))
        .slice(0, 4);
}

function renderSmartSearchSuggestions() {
    const container = document.getElementById("smartSearchSuggestions");
    if (!container) return;

    const normFn = typeof normalizeText === "function" ? normalizeText : (s => String(s || "").trim().toLowerCase());
    const recent = getSavedSearchHistory();
    const defaults = ["عطر", "هاند ميد", "مطبخ", "كشكول", "هدية"];
    const clockIcon = (typeof CARAMEL_MODERN_ICONS !== "undefined" && CARAMEL_MODERN_ICONS.clock) || "";

    if (!cachedSearchSuggestionChips || cachedSuggestionCatalogSize !== PRODUCTS.length) {
        const dynamicChips = buildDynamicSuggestionTerms(normFn, defaults);
        cachedSearchSuggestionChips = [...defaults, ...dynamicChips];
        cachedSuggestionCatalogSize = PRODUCTS.length;
    }

    const filteredCatalogChips = cachedSearchSuggestionChips.filter(
        w => !recent.some(r => normFn(r) === normFn(w))
    );

    const chips = [
        ...recent.map(term => ({ icon: clockIcon, term, isRecent: true })),
        ...filteredCatalogChips.map(term => ({ icon: "", term, isRecent: false }))
    ];

    container.innerHTML = chips.map(item =>
        `<button type="button" class="search-suggest-chip${item.isRecent ? " is-recent" : ""}" onclick="applyQuickSearch('${escapeHtmlAttr(item.term)}')">${item.icon ? `<span class="chip-icon" aria-hidden="true">${item.icon}</span>` : ""}<span>${escapeHtml(item.term)}</span></button>`
    ).join("");
}

function applyQuickSearch(term) {
    const input = document.getElementById("homeSearchInput");
    if (!input) return;
    input.value = term;
    saveSearchTermToHistory(term);
    renderSmartSearchSuggestions();
    if (typeof performSearchRender === "function") performSearchRender();
    if (typeof scrollToProductsTop === "function") scrollToProductsTop();
}

function shareCurrentMerchantPage() {
    const merchantName = currentMerchant || window.currentMerchant || "";
    if (!merchantName) return;
    const base = getStorefrontBaseUrl();
    const sep = base.includes("?") ? "&" : "?";
    const shareUrl = `${base}${sep}merchant=${encodeURIComponent(merchantName)}`;
    const shareText = `تصفح تشكيلة منتجات "${merchantName}" في متجر كارامل:\n${shareUrl}`;
    if (navigator.share) {
        navigator.share({ title: `${merchantName} - متجر كارامل`, text: shareText, url: shareUrl }).catch(() => {});
    } else if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(shareUrl).then(() => {
            showCaramelToast(`تم نسخ رابط صفحة ${merchantName}`);
        }).catch(() => {
            if (typeof launchWhatsAppTarget === "function") {
                launchWhatsAppTarget(`https://wa.me/?text=${encodeURIComponent(shareText)}`);
            }
        });
    } else if (typeof launchWhatsAppTarget === "function") {
        launchWhatsAppTarget(`https://wa.me/?text=${encodeURIComponent(shareText)}`);
    }
}

function resolveSizeOptionLabel(sz) {
    if (!sz) return "";
    if (typeof sz === "string") return sz.trim();
    if (typeof sz === "object") {
        return String(sz.label || sz.name || sz.title || sz.value || sz.size || "").trim();
    }
    return String(sz).trim();
}

function extractWholesaleAndQtyConfig(product) {
    if (!product || typeof product !== "object") return { qtyOptions: [], tiers: [] };

    const basePrice = Number(product.price) || 0;
    const qtyOptions = [];
    const tiers = [];

    const rawQtyList = product.qtyOptions || product.quantities || product.packOptions || product.countOptions;
    if (Array.isArray(rawQtyList)) {
        rawQtyList.forEach(entry => {
            if (typeof entry === "number") {
                const q = Math.max(1, Math.floor(entry));
                qtyOptions.push({ qty: q, label: `${q} قطع`, price: basePrice });
            } else if (typeof entry === "string") {
                const qMatch = entry.match(/\d+/);
                const q = qMatch ? Math.max(1, parseInt(qMatch[0], 10)) : 1;
                const hasPrice = /(\d+(?:\.\d+)?)\s*(?:جنيه| ج |egp)/i.test(entry);
                const p = hasPrice ? parseNumericPrice(entry) : basePrice;
                qtyOptions.push({ qty: q, label: entry.trim(), price: p });
            } else if (entry && typeof entry === "object") {
                const q = Math.max(1, Number(entry.qty ?? entry.count ?? entry.minQty ?? 1) || 1);
                const rawP = entry.price ?? entry.unitPrice ?? entry.cost;
                const p = rawP !== undefined && rawP !== null && String(rawP).trim() !== "" ? parseNumericPrice(rawP) : basePrice;
                const lbl = String(entry.label || entry.name || entry.title || `${q} قطع`).trim();
                qtyOptions.push({ qty: q, label: lbl, price: p });
                if (entry.minQty !== undefined || entry.fromQty !== undefined || rawP !== undefined) {
                    tiers.push({ minQty: q, price: p, label: lbl });
                }
            }
        });
    }

    const rawWholesale = product.wholesale || product.tiers || product.wholesaleTiers || product.bulk;
    if (Array.isArray(rawWholesale)) {
        rawWholesale.forEach(t => {
            if (!t || typeof t !== "object") return;
            const minQty = Math.max(1, Number(t.minQty ?? t.fromQty ?? t.qty ?? t.count ?? 1) || 1);
            const rawP = t.price ?? t.unitPrice ?? t.wholesalePrice ?? t.cost;
            const p = rawP !== undefined && rawP !== null && String(rawP).trim() !== "" ? parseNumericPrice(rawP) : basePrice;
            const lbl = String(t.label || t.name || t.title || `جملة من ${minQty} (${p} جنيه)`).trim();
            tiers.push({ minQty, price: p, label: lbl });
            if (!qtyOptions.some(qo => qo.qty === minQty)) {
                qtyOptions.push({ qty: minQty, label: lbl, price: p });
            }
        });
    } else if (rawWholesale && typeof rawWholesale === "object") {
        const minQty = Math.max(1, Number(rawWholesale.minQty ?? rawWholesale.qty ?? rawWholesale.count ?? 1) || 1);
        const rawP = rawWholesale.price ?? rawWholesale.unitPrice ?? rawWholesale.wholesalePrice ?? rawWholesale.cost;
        const p = rawP !== undefined && rawP !== null && String(rawP).trim() !== "" ? parseNumericPrice(rawP) : basePrice;
        const lbl = String(rawWholesale.label || `جملة من ${minQty} (${p} جنيه)`).trim();
        tiers.push({ minQty, price: p, label: lbl });
        if (!qtyOptions.some(qo => qo.qty === minQty)) {
            qtyOptions.push({ qty: minQty, label: lbl, price: p });
        }
    }

    tiers.sort((a, b) => a.minQty - b.minQty);
    return { qtyOptions, tiers };
}

function getProductVariantConfig(product) {
    const cfg = getBaseProductVariantConfig(product) || {};
    const { qtyOptions, tiers } = extractWholesaleAndQtyConfig(product);

    if (qtyOptions.length && (!cfg.sizes || !cfg.sizes.length)) {
        cfg.sizes = qtyOptions;
        cfg.sizeHeading = product.qtyLabel || product.wholesaleLabel || "اختر العدد / الجملة:";
        cfg.shortTag = product.qtyShortTag || "العدد";
    }
    if (tiers.length) {
        cfg.wholesaleTiers = tiers;
    }

    const hasSizes = Array.isArray(cfg.sizes) && cfg.sizes.length > 0;
    const hasColors = Array.isArray(cfg.colors) && cfg.colors.length > 0;
    const hasTiers = Array.isArray(cfg.wholesaleTiers) && cfg.wholesaleTiers.length > 0;
    return (hasSizes || hasColors || hasTiers) ? cfg : null;
}

function resolveUnitPriceWithVariant(product, selectedSize = "") {
    if (!product) return 0;
    const base = Number(product.price) || 0;
    if (!selectedSize) return base;
    const cfg = getProductVariantConfig(product);
    if (cfg && Array.isArray(cfg.sizes)) {
        const matched = cfg.sizes.find(s => resolveSizeOptionLabel(s) === String(selectedSize).trim());
        if (matched && typeof matched === "object" && Number.isFinite(Number(matched.price)) && Number(matched.price) > 0) {
            return Number(matched.price);
        }
    }
    return base;
}

function resolveEffectiveUnitPriceForQty(product, selectedSize = "", qty = 1, fallbackUnitPrice = null) {
    if (!product) return Number(fallbackUnitPrice) || 0;
    const safeQty = Math.max(1, Number(qty) || 1);
    let unit = resolveUnitPriceWithVariant(product, selectedSize);
    if (!unit && fallbackUnitPrice !== null) unit = Number(fallbackUnitPrice) || 0;

    const { tiers } = extractWholesaleAndQtyConfig(product);
    for (const tier of tiers) {
        if (safeQty >= tier.minQty && tier.price > 0) {
            unit = tier.price;
        }
    }
    return unit;
}

function computeLineTotalForItem(product, selectedSize = "", qty = 1) {
    const safeQty = Math.max(1, Number(qty) || 1);
    const unit = resolveEffectiveUnitPriceForQty(product, selectedSize, safeQty);
    return Number((unit * safeQty).toFixed(2));
}

function getCartItemLineTotal(item) {
    if (!item) return 0;
    const safeQty = Math.max(1, Number(item.qty) || 1);
    const prods = typeof readGlobalState === "function" ? readGlobalState("PRODUCTS", []) : (Array.isArray(window.PRODUCTS) ? window.PRODUCTS : []);
    const product = Array.isArray(prods) ? prods.find(p => String(p.id) === String(item.id)) : null;
    if (product) {
        return computeLineTotalForItem(product, item.selectedSize, safeQty);
    }
    return Number(((Number(item.price) || 0) * safeQty).toFixed(2));
}

function scheduleCatalogBootLoad() {
    const runBoot = () => {
        if (typeof window.__caramelCatalogBootStarted === "boolean" && window.__caramelCatalogBootStarted) {
            return;
        }
        if (Array.isArray(window.PRODUCTS) && window.PRODUCTS.length > 0 && window.isLoadingJsonProducts === false) {
            return;
        }
        window.__caramelCatalogBootStarted = true;
        Promise.resolve()
            .then(() => loadMerchantProductsFromJson(false))
            .catch(() => {
                window.__caramelCatalogBootStarted = false;
            });
    };

    if (typeof document !== "undefined") {
        if (document.readyState === "loading") {
            document.addEventListener("DOMContentLoaded", () => setTimeout(runBoot, 30), { once: true });
        } else {
            setTimeout(runBoot, 30);
        }
        window.addEventListener("load", () => {
            if (!Array.isArray(window.PRODUCTS) || window.PRODUCTS.length === 0) {
                window.__caramelCatalogBootStarted = false;
                runBoot();
            }
        }, { once: true });
    }
}

scheduleCatalogBootLoad();
