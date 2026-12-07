// ============================================================================
// MODULE 4: MODALS, DRAWERS, MERCHANT HUB & BOOTSTRAP (CLEANED & UNIFIED)
// ============================================================================

const HUB_ICONS = {
    whatsapp: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"></path></svg>`,
    categoryFallback: `<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="7" height="7" rx="2"></rect><rect x="14" y="3" width="7" height="7" rx="2"></rect><rect x="14" y="14" width="7" height="7" rx="2"></rect><rect x="3" y="14" width="7" height="7" rx="2"></rect></svg>`
};

function injectMerchantHubStyles() {
    if (typeof document === "undefined" || document.getElementById("caramelMerchantHubStyles")) return;
    const style = document.createElement("style");
    style.id = "caramelMerchantHubStyles";
    style.textContent = `
        .merchant-wa-inquiry-btn {
            display: inline-flex;
            align-items: center;
            justify-content: center;
            gap: 6px;
            padding: 7px 12px;
            border-radius: 12px;
            font-size: 12.5px;
            font-weight: 700;
            text-decoration: none;
            background: rgba(37, 211, 102, 0.14);
            color: #22c55e;
            border: 1px solid rgba(37, 211, 102, 0.35);
            transition: transform 0.16s ease, background-color 0.16s ease, border-color 0.16s ease;
        }
        .merchant-wa-inquiry-btn:hover {
            background: rgba(37, 211, 102, 0.24);
            border-color: rgba(37, 211, 102, 0.55);
            transform: translateY(-1px);
        }
        .merchant-wa-inquiry-btn .merchant-btn-icon {
            display: inline-flex;
            align-items: center;
            justify-content: center;
            width: 15px;
            height: 15px;
            flex-shrink: 0;
        }
        .merchant-wa-inquiry-btn svg {
            width: 100%;
            height: 100%;
            fill: none;
            stroke: currentColor;
            stroke-width: 2;
            stroke-linecap: round;
            stroke-linejoin: round;
        }
        #headerInstallBtn.is-app-installed {
            display: none !important;
        }
    `;
    document.head.appendChild(style);
}

function escapeHubText(value) {
    return String(value ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
}

function readGlobalStateSafe(name, fallback) {
    try {
        if (typeof window !== "undefined" && name in window && window[name] !== undefined) {
            return window[name];
        }
    } catch (_) {}
    return fallback;
}

function writeGlobalStateSafe(name, value) {
    try {
        if (typeof window !== "undefined") {
            window[name] = value;
        }
    } catch (_) {}
}

function resolveWhatsAppNumberSafe() {
    if (typeof resolveDefaultWhatsAppNumber === "function") {
        const resolved = resolveDefaultWhatsAppNumber();
        const digits = String(resolved || "").replace(/\D/g, "");
        if (digits.length >= 8) return digits;
    }
    const directNum = readGlobalStateSafe("WHATSAPP_NUMBER", "");
    if (typeof directNum === "string" && directNum.trim()) {
        const digits = directNum.replace(/\D/g, "");
        if (digits.length >= 8) return digits;
    }
    return "201055436305";
}

function callSafe(fnName, ...args) {
    if (typeof window !== "undefined" && typeof window[fnName] === "function") {
        return window[fnName](...args);
    }
    return undefined;
}

function launchWhatsAppSafe(url) {
    if (!url) return;
    if (typeof launchWhatsAppTarget === "function") {
        launchWhatsAppTarget(url);
        return;
    }
    if (typeof window !== "undefined") {
        window.open(url, "_blank", "noopener,noreferrer");
    }
}

const CARAMEL_APP_INSTALLED_KEY = "caramel_app_installed_v1";
let __caramelDeferredInstallPrompt = null;

function isCaramelIosSafari() {
    if (typeof navigator === "undefined" || typeof window === "undefined") return false;
    const ua = navigator.userAgent || "";
    const isAppleMobile = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
    const isWebKit = /WebKit/i.test(ua);
    const isOtherIosBrowser = /CriOS|FxiOS|EdgiOS|OPiOS/i.test(ua);
    return isAppleMobile && isWebKit && !isOtherIosBrowser;
}

function isCaramelStandaloneApp() {
    if (typeof window === "undefined") return false;
    const byDisplayMode = Boolean(
        window.matchMedia &&
        (window.matchMedia("(display-mode: standalone)").matches || window.matchMedia("(display-mode: minimal-ui)").matches)
    );
    const byIos = Boolean(window.navigator && window.navigator.standalone === true);
    const byAndroid = Boolean(typeof document !== "undefined" && document.referrer && document.referrer.startsWith("android-app://"));
    return byDisplayMode || byIos || byAndroid;
}

function hasCaramelInstallFlag() {
    try {
        return typeof localStorage !== "undefined" && localStorage.getItem(CARAMEL_APP_INSTALLED_KEY) === "1";
    } catch (_) {
        return false;
    }
}

function setCaramelInstallFlag(installed = true) {
    try {
        if (typeof localStorage !== "undefined") {
            if (installed) {
                localStorage.setItem(CARAMEL_APP_INSTALLED_KEY, "1");
            } else {
                localStorage.removeItem(CARAMEL_APP_INSTALLED_KEY);
            }
        }
    } catch (_) {}
}

function notifyCaramelInstallMessage(msg) {
    if (typeof window !== "undefined" && typeof window.showToast === "function") {
        window.showToast(msg);
        return;
    }
    const toast = typeof document !== "undefined" ? document.getElementById("caramelToast") : null;
    if (!toast) return;
    toast.textContent = msg;
    toast.classList.add("show");
    clearTimeout(window.__caramelInstallToastTimer);
    window.__caramelInstallToastTimer = setTimeout(() => {
        toast.classList.remove("show");
    }, 3200);
}

function syncHeaderInstallOrUpdateButton() {
    if (typeof document === "undefined") return;
    const btn = document.getElementById("headerInstallBtn");
    if (!btn) return;

    if (isCaramelStandaloneApp()) {
        setCaramelInstallFlag(true);
        __caramelDeferredInstallPrompt = null;
        btn.classList.add("is-app-installed");
        btn.setAttribute("hidden", "");
        btn.setAttribute("aria-hidden", "true");
        return;
    }

    if (hasCaramelInstallFlag()) {
        btn.classList.add("is-app-installed");
        btn.setAttribute("hidden", "");
        btn.setAttribute("aria-hidden", "true");
        return;
    }

    btn.classList.remove("is-app-installed");
    btn.removeAttribute("hidden");
    btn.removeAttribute("aria-hidden");
}

async function handleInstallOrUpdateAction() {
    const btn = typeof document !== "undefined" ? document.getElementById("headerInstallBtn") : null;

    if (isCaramelStandaloneApp() || hasCaramelInstallFlag()) {
        syncHeaderInstallOrUpdateButton();
        return;
    }

    if (__caramelDeferredInstallPrompt) {
        try {
            if (btn) btn.disabled = true;
            __caramelDeferredInstallPrompt.prompt();
            const choice = await __caramelDeferredInstallPrompt.userChoice;
            if (choice && choice.outcome === "accepted") {
                setCaramelInstallFlag(true);
                __caramelDeferredInstallPrompt = null;
                notifyCaramelInstallMessage("تم تثبيت متجر كارامل بنجاح");
            } else {
                __caramelDeferredInstallPrompt = null;
            }
        } catch (_) {
            __caramelDeferredInstallPrompt = null;
        } finally {
            if (btn) btn.disabled = false;
            syncHeaderInstallOrUpdateButton();
        }
        return;
    }

    if (isCaramelIosSafari()) {
        notifyCaramelInstallMessage("اضغط على زر المشاركة (Share) في Safari ثم اختر «إضافة إلى الشاشة الرئيسية»");
        return;
    }

    notifyCaramelInstallMessage("يمكنك التثبيت من قائمة المتصفح (⋮) ← «تثبيت التطبيق» أو «إضافة إلى الشاشة الرئيسية»");
}

if (typeof window !== "undefined") {
    window.syncHeaderInstallOrUpdateButton = syncHeaderInstallOrUpdateButton;
    window.handleInstallOrUpdateAction = handleInstallOrUpdateAction;

    window.addEventListener("beforeinstallprompt", (event) => {
        if (isCaramelStandaloneApp() || hasCaramelInstallFlag()) {
            syncHeaderInstallOrUpdateButton();
            return;
        }
        event.preventDefault();
        __caramelDeferredInstallPrompt = event;
        syncHeaderInstallOrUpdateButton();
    });

    window.addEventListener("appinstalled", () => {
        setCaramelInstallFlag(true);
        __caramelDeferredInstallPrompt = null;
        syncHeaderInstallOrUpdateButton();
        notifyCaramelInstallMessage("تم تثبيت متجر كارامل بنجاح على جهازك");
    });

    if (window.matchMedia) {
        const displayModeQuery = window.matchMedia("(display-mode: standalone)");
        if (typeof displayModeQuery.addEventListener === "function") {
            displayModeQuery.addEventListener("change", syncHeaderInstallOrUpdateButton);
        } else if (typeof displayModeQuery.addListener === "function") {
            displayModeQuery.addListener(syncHeaderInstallOrUpdateButton);
        }
    }
}

function initCaramelSplashScreen() {
    const splash = document.getElementById("caramelSplashScreen");
    if (!splash) return;

    const SPLASH_SHOWN_KEY = "caramel_splash_shown_session_v1";
    try {
        if (window.sessionStorage && sessionStorage.getItem(SPLASH_SHOWN_KEY) === "1") {
            if (splash.parentNode) splash.parentNode.removeChild(splash);
            return;
        }
        if (window.sessionStorage) {
            sessionStorage.setItem(SPLASH_SHOWN_KEY, "1");
        }
    } catch (_) {}

    const SPLASH_VIDEO_URL = "https://github.com/Caramelstoresuez/Carmelastore/raw/refs/heads/main/shotcut.mp4";
    const prefersReducedMotion = typeof window !== "undefined" &&
        window.matchMedia &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let dismissTimer = null;
    let ceilingTimer = null;
    let removeTimer = null;
    let dismissed = false;

    const cleanupTimers = () => {
        if (dismissTimer) clearTimeout(dismissTimer);
        if (ceilingTimer) clearTimeout(ceilingTimer);
        if (removeTimer) clearTimeout(removeTimer);
        dismissTimer = ceilingTimer = removeTimer = null;
    };

    const finishSplash = () => {
        if (dismissed) return;
        dismissed = true;
        cleanupTimers();
        splash.classList.add("hide");
        const delay = prefersReducedMotion ? 100 : 750;
        removeTimer = setTimeout(() => {
            if (splash && splash.parentNode) splash.parentNode.removeChild(splash);
        }, delay);
    };

    if (prefersReducedMotion) {
        dismissTimer = setTimeout(finishSplash, 600);
        splash.addEventListener("click", finishSplash, { once: true });
        return;
    }

    let videoEl = splash.querySelector("video.caramel-splash-video");
    if (!videoEl) {
        videoEl = document.createElement("video");
        videoEl.className = "caramel-splash-video";
        videoEl.src = SPLASH_VIDEO_URL;
        videoEl.autoplay = true;
        videoEl.muted = true;
        videoEl.defaultMuted = true;
        videoEl.playsInline = true;
        videoEl.setAttribute("playsinline", "");
        videoEl.setAttribute("webkit-playsinline", "");
        videoEl.preload = "auto";
        splash.appendChild(videoEl);
    }

    videoEl.style.cssText = [
        "position:relative",
        "width:auto",
        "height:auto",
        "max-width:min(320px, 82vw)",
        "max-height:62vh",
        "object-fit:contain",
        "z-index:2",
        "display:block",
        "border-radius:22px",
        "background:#000000"
    ].join(";");

    videoEl.addEventListener("ended", () => {
        dismissTimer = setTimeout(finishSplash, 900);
    }, { once: true });

    videoEl.addEventListener("error", () => {
        dismissTimer = setTimeout(finishSplash, 1200);
    }, { once: true });

    const playPromise = videoEl.play?.();
    if (playPromise && typeof playPromise.catch === "function") {
        playPromise.catch(() => {
            dismissTimer = setTimeout(finishSplash, 1200);
        });
    }

    ceilingTimer = setTimeout(finishSplash, 8500);
    window.addEventListener("pageshow", (event) => {
        if (event && event.persisted) {
            dismissed = true;
            cleanupTimers();
            if (splash && splash.parentNode) splash.parentNode.removeChild(splash);
        }
    }, { once: true });
    splash.addEventListener("click", finishSplash, { once: true });
}

function openBecomeMerchantModal() {
    const waPhone = resolveWhatsAppNumberSafe();
    const msg = "مرحباً متجر كارامل، أرغب في الانضمام كتاجر وعرض منتجاتي لديكم.";
    const waUrl = `https://wa.me/${waPhone}?text=${encodeURIComponent(msg)}`;
    launchWhatsAppSafe(waUrl);
}

function closeBecomeMerchantModal(fromPopState = false) {
    const modal = document.getElementById("becomeMerchantModal");
    if (modal) modal.classList.remove("open");
    callSafe("syncBodyScrollLock");
    if (!fromPopState) callSafe("removeOverlayState", "becomeMerchant");
}

function submitBecomeMerchantForm(event) {
    if (event) event.preventDefault();
    openBecomeMerchantModal();
}

function isProductImageSoldOut(product, imgSrc) {
    if (!product || !Array.isArray(product.soldOutImages) || !product.soldOutImages.length) {
        return false;
    }
    const normImg = typeof normalizeProductImageUrl === "function"
        ? normalizeProductImageUrl
        : (u => String(u || "").trim());
    const target = normImg(imgSrc);
    if (!target) return false;
    const soldSet = new Set(
        product.soldOutImages.map(u => normImg(u)).filter(Boolean)
    );
    return soldSet.has(target);
}

function syncSoldOutOverlayOnElement(mediaEl, isSoldOut, labelText = "نفدت الكمية") {
    if (!mediaEl || !mediaEl.parentElement) return;
    let wrap = mediaEl.parentElement.classList.contains("media-soldout-wrap")
        ? mediaEl.parentElement
        : mediaEl.parentElement.closest(".media-soldout-wrap");

    if (!wrap) {
        wrap = document.createElement("div");
        wrap.className = "media-soldout-wrap";
        mediaEl.parentNode.insertBefore(wrap, mediaEl);
        wrap.appendChild(mediaEl);
    }

    wrap.classList.toggle("is-soldout", Boolean(isSoldOut));
    let badge = wrap.querySelector(":scope > .soldout-badge-overlay");
    if (isSoldOut) {
        if (!badge) {
            badge = document.createElement("span");
            badge.className = "soldout-badge-overlay";
            badge.textContent = labelText;
            wrap.appendChild(badge);
        } else {
            badge.textContent = labelText;
        }
    } else if (badge) {
        badge.remove();
    }
}

const MERCHANT_PROFILES_MAP = new Map();

function normalizeMerchantProfileKey(name) {
    return typeof normalizeText === "function"
        ? normalizeText(name || "")
        : String(name || "").trim().toLowerCase();
}

function registerMerchantProfile(merchantName, rawProfile = {}) {
    const cleanName = String(merchantName || "").trim();
    if (!cleanName || !rawProfile || typeof rawProfile !== "object") return;

    const existing = MERCHANT_PROFILES_MAP.get(cleanName)
        || MERCHANT_PROFILES_MAP.get(normalizeMerchantProfileKey(cleanName))
        || {};

    const bio = String(
        rawProfile.bio ||
        rawProfile.tagline ||
        rawProfile.description ||
        rawProfile.desc ||
        existing.bio ||
        ""
    ).trim();

    const badge = String(
        rawProfile.badge ||
        rawProfile.tag ||
        rawProfile.subtitle ||
        existing.badge ||
        ""
    ).trim();

    const accentColor = String(
        rawProfile.accentColor ||
        rawProfile.color ||
        rawProfile.themeColor ||
        existing.accentColor ||
        ""
    ).trim();

    const whatsappNumber = String(
        rawProfile.whatsapp ||
        rawProfile.phone ||
        existing.whatsappNumber ||
        existing.whatsapp ||
        ""
    ).replace(/\D/g, "");

    const rawRating = Number(
        rawProfile.rating ??
        rawProfile.avgRating ??
        rawProfile.score ??
        existing.rating
    );
    const rating = Number.isFinite(rawRating) && rawRating > 0 && rawRating <= 5
        ? Number(rawRating.toFixed(1))
        : (existing.rating || null);

    const rawCount = Number(
        rawProfile.ratingCount ??
        rawProfile.reviewsCount ??
        rawProfile.reviewCount ??
        rawProfile.ordersCount ??
        existing.ratingCount
    );
    const ratingCount = Number.isFinite(rawCount) && rawCount > 0
        ? Math.floor(rawCount)
        : (existing.ratingCount || 0);

    const merged = {
        name: cleanName,
        bio,
        badge,
        accentColor,
        whatsappNumber,
        rating,
        ratingCount
    };

    MERCHANT_PROFILES_MAP.set(cleanName, merged);
    const normKey = normalizeMerchantProfileKey(cleanName);
    if (normKey) MERCHANT_PROFILES_MAP.set(normKey, merged);
}

function getMerchantProfile(merchantName) {
    if (!merchantName) return null;
    return MERCHANT_PROFILES_MAP.get(String(merchantName).trim())
        || MERCHANT_PROFILES_MAP.get(normalizeMerchantProfileKey(merchantName))
        || null;
}

function getMerchantRatingInfo(merchantName) {
    const profile = getMerchantProfile(merchantName);
    if (!profile || !profile.rating) return null;
    return {
        rating: profile.rating,
        count: profile.ratingCount || 0
    };
}

function buildMerchantRatingHtml(merchantName) {
    const info = getMerchantRatingInfo(merchantName);
    if (!info) return "";
    const countPart = info.count > 0
        ? `<span class="merchant-rating-count">(${escapeHubText(info.count)})</span>`
        : "";
    return `
        <span class="merchant-rating-badge" aria-label="تقييم التاجر ${escapeHubText(info.rating)} من 5">
            <span class="merchant-rating-star" aria-hidden="true">★</span>
            <span>${escapeHubText(info.rating.toFixed(1))}</span>
            ${countPart}
        </span>
    `;
}

if (typeof window !== "undefined") {
    window.registerMerchantProfile = registerMerchantProfile;
    window.getMerchantProfile = getMerchantProfile;
    window.getMerchantRatingInfo = getMerchantRatingInfo;
    window.buildMerchantRatingHtml = buildMerchantRatingHtml;
}

function inferMerchantBadge(merchantName, merchantProducts = []) {
    const profile = getMerchantProfile(merchantName);
    if (profile && profile.badge) return profile.badge;

    const cats = new Set(merchantProducts.map(p => p.category).filter(Boolean));
    if (cats.has("tafse") || cats.has("gifts")) return "شغل مميز وهدايا";
    if (cats.has("perfume")) return "عطور وعناية";
    if (cats.has("women") || cats.has("jewelry")) return "تشكيلة أنيقة";
    if (cats.has("home") || cats.has("appliances")) return "مستلزمات عملية";
    return "تاجر في متجر كارامل";
}

function computeMerchantStatsSummary(merchantProducts = []) {
    const totalCount = merchantProducts.length;
    const catSet = new Set(merchantProducts.map(p => p.category).filter(Boolean));
    const prices = merchantProducts
        .map(p => Number(p.price) || 0)
        .filter(val => val > 0);

    const minPrice = prices.length ? Math.min(...prices) : 0;
    const maxPrice = prices.length ? Math.max(...prices) : 0;
    const multiImgCount = merchantProducts.filter(p => {
        const imgs = typeof getProductImagesList === "function" ? getProductImagesList(p) : (p.images || []);
        return Array.isArray(imgs) && imgs.length > 1;
    }).length;

    return {
        totalCount,
        categoriesCount: catSet.size,
        minPrice,
        maxPrice,
        multiImgCount
    };
}

function buildMerchantWhatsAppInquiryUrl(merchantName, stats = null) {
    const profile = getMerchantProfile(merchantName);
    const targetPhone = (profile && profile.whatsappNumber) || resolveWhatsAppNumberSafe();
    if (!targetPhone) return "";
    const activeCat = readGlobalStateSafe("currentCategory", "all");
    const catNames = readGlobalStateSafe("CATEGORY_NAMES", {});
    const activeCatLabel = (activeCat && activeCat !== "all")
        ? ` — قسم ${catNames[activeCat] || activeCat}`
        : "";
    const countPart = stats && stats.totalCount ? ` (${stats.totalCount} منتج معروض)` : "";
    const text = encodeURIComponent(
        `مرحبًا متجر كارامل، أستفسر بخصوص منتجات التاجر "${merchantName}"${activeCatLabel}${countPart}.`
    );
    return `https://wa.me/${targetPhone}?text=${text}`;
}

function ensureMerchantStorefrontExtras(bannerEl) {
    injectMerchantHubStyles();
    if (!bannerEl) return {};

    let heroRow = bannerEl.querySelector(".merchant-hero-row");
    if (!heroRow) {
        const avatarEl = bannerEl.querySelector("#merchantAvatarInitial") || bannerEl.querySelector(".merchant-avatar");
        const metaEl = bannerEl.querySelector(".merchant-banner-meta") || bannerEl.querySelector(".merchant-meta");
        const actionsEl = bannerEl.querySelector(".merchant-banner-actions") || bannerEl.querySelector(".merchant-actions");

        heroRow = document.createElement("div");
        heroRow.className = "merchant-hero-row";

        const identityWrap = document.createElement("div");
        identityWrap.className = "merchant-identity-wrap";
        if (avatarEl) identityWrap.appendChild(avatarEl);
        if (metaEl) identityWrap.appendChild(metaEl);

        heroRow.appendChild(identityWrap);
        if (actionsEl) heroRow.appendChild(actionsEl);
        bannerEl.prepend(heroRow);
    }

    const identityWrap = heroRow.querySelector(".merchant-identity-wrap");
    const metaEl = identityWrap?.querySelector(".merchant-banner-meta, .merchant-meta");
    const actionsEl = heroRow.querySelector(".merchant-banner-actions, .merchant-actions");

    let titleRow = metaEl?.querySelector(".merchant-title-row");
    const nameEl = metaEl?.querySelector("#merchantBannerName");
    if (metaEl && nameEl && !titleRow) {
        titleRow = document.createElement("div");
        titleRow.className = "merchant-title-row";
        nameEl.parentNode.insertBefore(titleRow, nameEl);
        titleRow.appendChild(nameEl);
    }

    let badgeEl = titleRow?.querySelector("#merchantStoreBadge");
    if (titleRow && !badgeEl) {
        badgeEl = document.createElement("span");
        badgeEl.id = "merchantStoreBadge";
        badgeEl.className = "merchant-store-badge";
        titleRow.appendChild(badgeEl);
    }

    let ratingEl = titleRow?.querySelector("#merchantRatingBadge");
    if (titleRow && !ratingEl) {
        ratingEl = document.createElement("span");
        ratingEl.id = "merchantRatingBadge";
        ratingEl.className = "merchant-rating-wrap";
        titleRow.appendChild(ratingEl);
    }

    let bioEl = metaEl?.querySelector("#merchantStoreBio");
    const countEl = metaEl?.querySelector("#merchantBannerCount");
    if (metaEl && !bioEl) {
        bioEl = document.createElement("p");
        bioEl.id = "merchantStoreBio";
        bioEl.className = "merchant-store-bio is-hidden";
        if (countEl && countEl.parentNode === metaEl) {
            metaEl.insertBefore(bioEl, countEl);
        } else {
            metaEl.appendChild(bioEl);
        }
    }

    let statsRow = bannerEl.querySelector("#merchantStoreStatsRow");
    if (!statsRow) {
        statsRow = document.createElement("div");
        statsRow.id = "merchantStoreStatsRow";
        statsRow.className = "merchant-store-stats";
        const innerCats = bannerEl.querySelector("#merchantInnerCatsWrap");
        if (innerCats && innerCats.parentNode === bannerEl) {
            bannerEl.insertBefore(statsRow, innerCats);
        } else {
            bannerEl.appendChild(statsRow);
        }
    }

    let waBtn = actionsEl?.querySelector("#merchantStoreWaBtn");
    if (actionsEl && !waBtn) {
        waBtn = document.createElement("a");
        waBtn.id = "merchantStoreWaBtn";
        waBtn.className = "merchant-wa-inquiry-btn";
        waBtn.target = "_blank";
        waBtn.rel = "noopener noreferrer";
        waBtn.innerHTML = `<span class="merchant-btn-icon" aria-hidden="true">${HUB_ICONS.whatsapp}</span><span>استفسار</span>`;
        waBtn.addEventListener("click", (ev) => {
            ev.preventDefault();
            if (waBtn.href) {
                launchWhatsAppSafe(waBtn.href);
            }
        });
        actionsEl.prepend(waBtn);
    }

    return { bannerEl, heroRow, metaEl, actionsEl, badgeEl, ratingEl, bioEl, statsRow, waBtn };
}

function renderMerchantAvatarContent(avatarEl, merchantName) {
    if (!avatarEl) return;
    const firstChar = Array.from(merchantName.trim())[0] || "ت";
    const logoUrl = typeof getMerchantLogoUrl === "function" ? getMerchantLogoUrl(merchantName) : "";

    const renderFallback = () => {
        avatarEl.innerHTML = `<span class="merchant-logo-fallback-char">${escapeHubText(firstChar)}</span>`;
    };

    if (!logoUrl) {
        renderFallback();
        return;
    }

    avatarEl.innerHTML = "";
    const img = document.createElement("img");
    img.src = logoUrl;
    img.alt = merchantName;
    img.dataset.logoStep = "0";
    img.style.opacity = "0";
    img.addEventListener("load", () => {
        img.style.opacity = "1";
    }, { once: true });
    img.addEventListener("error", () => {
        if (typeof handleMerchantLogoError === "function") {
            handleMerchantLogoError(img, firstChar);
        } else {
            renderFallback();
        }
    });
    avatarEl.appendChild(img);
}

function updateActiveMerchantBanner() {
    const banner = document.getElementById("activeMerchantBanner");
    const nameEl = document.getElementById("merchantBannerName");
    const countEl = document.getElementById("merchantBannerCount");
    const avatarEl = document.getElementById("merchantAvatarInitial");
    if (!banner || !nameEl || !countEl) return;

    const extras = ensureMerchantStorefrontExtras(banner);
    const activeMerchant = readGlobalStateSafe("currentMerchant", "");
    const rawCatalog = readGlobalStateSafe("PRODUCTS", []);
    const catalogList = Array.isArray(rawCatalog) ? rawCatalog : [];
    const rawFeed = readGlobalStateSafe("currentFeedItems", null);
    const feedItems = Array.isArray(rawFeed) ? rawFeed : null;

    if (activeMerchant) {
        document.body.classList.add("merchant-storefront-mode");

        const allMerchantProds = catalogList.filter(p => p.merchant === activeMerchant);
        const visibleCount = feedItems ? feedItems.length : allMerchantProds.length;
        const stats = computeMerchantStatsSummary(allMerchantProds);
        const profile = getMerchantProfile(activeMerchant);
        const badgeText = inferMerchantBadge(activeMerchant, allMerchantProds);

        if (profile && profile.accentColor) {
            banner.style.setProperty("--merchant-accent", profile.accentColor);
        } else {
            banner.style.removeProperty("--merchant-accent");
        }

        nameEl.textContent = activeMerchant;

        if (extras.badgeEl) {
            extras.badgeEl.textContent = badgeText;
        }

        if (extras.ratingEl) {
            const rHtml = buildMerchantRatingHtml(activeMerchant);
            extras.ratingEl.innerHTML = rHtml;
            extras.ratingEl.classList.toggle("is-hidden", !rHtml);
        }

        if (extras.bioEl) {
            const fallbackBio = stats.categoriesCount > 1
                ? `تشكيلة متنوعة عبر ${stats.categoriesCount} أقسام داخل متجر كارامل.`
                : `تشكيلة مختارة بعناية من ${activeMerchant} داخل متجر كارامل.`;
            const bioText = (profile && profile.bio) ? profile.bio : fallbackBio;
            extras.bioEl.textContent = bioText;
            extras.bioEl.classList.remove("is-hidden");
        }

        renderMerchantAvatarContent(avatarEl, activeMerchant);

        countEl.textContent = visibleCount !== allMerchantProds.length
            ? `المعروض حالياً: ${visibleCount} من أصل ${allMerchantProds.length} منتج`
            : `إجمالي التشكيلة: ${allMerchantProds.length} منتج جاهز للطلب`;

        if (extras.statsRow) {
            const fmtNum = typeof formatPriceNumber === "function"
                ? formatPriceNumber
                : (n => (Number(n) || 0).toLocaleString("ar-EG"));
            const priceText = stats.minPrice > 0
                ? (stats.minPrice === stats.maxPrice
                    ? `${fmtNum(stats.minPrice)} ج`
                    : `${fmtNum(stats.minPrice)} – ${fmtNum(stats.maxPrice)} ج`)
                : "أسعار متنوعة";

            const chips = [
                `<span class="merchant-stat-chip"><strong>${escapeHubText(stats.totalCount)}</strong> منتج</span>`,
                `<span class="merchant-stat-chip"><strong>${escapeHubText(Math.max(1, stats.categoriesCount))}</strong> ${stats.categoriesCount === 1 ? "قسم" : "أقسام"}</span>`,
                `<span class="merchant-stat-chip">الأسعار: <strong>${escapeHubText(priceText)}</strong></span>`
            ];

            if (stats.multiImgCount > 0) {
                chips.push(`<span class="merchant-stat-chip"><strong>${escapeHubText(stats.multiImgCount)}</strong> منتج بصور متعددة</span>`);
            }

            extras.statsRow.innerHTML = chips.join("");
            extras.statsRow.classList.remove("is-hidden");
        }

        if (extras.waBtn) {
            const inquiryUrl = buildMerchantWhatsAppInquiryUrl(activeMerchant, stats);
            if (inquiryUrl) {
                extras.waBtn.href = inquiryUrl;
                extras.waBtn.classList.remove("is-hidden");
            } else {
                extras.waBtn.removeAttribute("href");
                extras.waBtn.classList.add("is-hidden");
            }
        }

        banner.classList.add("visible");
        renderMerchantInnerCategories(activeMerchant);
    } else {
        document.body.classList.remove("merchant-storefront-mode");
        banner.classList.remove("visible");
        banner.style.removeProperty("--merchant-accent");
        if (extras.ratingEl) {
            extras.ratingEl.innerHTML = "";
            extras.ratingEl.classList.add("is-hidden");
        }
        if (extras.statsRow) {
            extras.statsRow.innerHTML = "";
            extras.statsRow.classList.add("is-hidden");
        }
        if (extras.bioEl) {
            extras.bioEl.textContent = "";
            extras.bioEl.classList.add("is-hidden");
        }
        renderMerchantInnerCategories("");
    }
}

function renderMerchantInnerCategories(merchantName) {
    const wrap = document.getElementById("merchantInnerCatsWrap");
    if (!wrap) return;

    if (!merchantName) {
        wrap.innerHTML = "";
        wrap.classList.add("is-hidden");
        return;
    }

    const rawCatalog = readGlobalStateSafe("PRODUCTS", []);
    const catalogList = Array.isArray(rawCatalog) ? rawCatalog : [];
    const merchantProducts = catalogList.filter(p => p.merchant === merchantName);
    if (!merchantProducts.length) {
        wrap.innerHTML = "";
        wrap.classList.add("is-hidden");
        return;
    }

    const catCounts = new Map();
    merchantProducts.forEach(p => {
        const catKey = p.category || "home";
        catCounts.set(catKey, (catCounts.get(catKey) || 0) + 1);
    });

    if (catCounts.size <= 1) {
        wrap.innerHTML = "";
        wrap.classList.add("is-hidden");
        return;
    }

    wrap.classList.remove("is-hidden");
    const activeCat = readGlobalStateSafe("currentCategory", "all");
    const catNames = readGlobalStateSafe("CATEGORY_NAMES", {});
    const isAllSelected = !activeCat || activeCat === "all";
    const sortedEntries = Array.from(catCounts.entries()).sort((a, b) => b[1] - a[1]);

    wrap.innerHTML = "";

    const createCategoryBtn = (catKey, labelText, countValue, isActive) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = `merchant-inner-cat-btn ${isActive ? "active" : ""}`;
        btn.dataset.catKey = catKey;

        const labelSpan = document.createElement("span");
        labelSpan.textContent = labelText;

        const countSpan = document.createElement("span");
        countSpan.className = "merchant-inner-cat-count";
        countSpan.textContent = String(countValue);

        btn.appendChild(labelSpan);
        btn.appendChild(document.createTextNode(" "));
        btn.appendChild(countSpan);

        btn.addEventListener("click", () => {
            if (typeof selectMerchantInnerCategory === "function") {
                const res = selectMerchantInnerCategory(catKey);
                if (res && typeof res.then === "function") {
                    res.then(() => updateActiveMerchantBanner());
                    return;
                }
            }
            updateActiveMerchantBanner();
        });
        return btn;
    };

    wrap.appendChild(createCategoryBtn("all", "كل أقسامه", merchantProducts.length, isAllSelected));

    sortedEntries.forEach(([catKey, cnt]) => {
        const label = catNames[catKey] || catKey;
        wrap.appendChild(createCategoryBtn(catKey, label, cnt, activeCat === catKey));
    });
}

if (typeof extractRawItemsFromJsonPayload === "function" && !extractRawItemsFromJsonPayload.__caramelProfileWrapped) {
    const _origExtractRawItemsFromJsonPayload = extractRawItemsFromJsonPayload;
    const wrappedExtractRawItems = function(payload, fileMerchantName = "") {
        const res = _origExtractRawItemsFromJsonPayload(payload, fileMerchantName);
        const effectiveMerchant = (res && res.fileMerchant) || fileMerchantName || "";
        if (effectiveMerchant && payload && typeof payload === "object" && !Array.isArray(payload)) {
            registerMerchantProfile(effectiveMerchant, payload);
        }
        return res;
    };
    wrappedExtractRawItems.__caramelProfileWrapped = true;
    extractRawItemsFromJsonPayload = wrappedExtractRawItems;
}

if (typeof window !== "undefined" && typeof window.syncSupportWhatsAppLinks !== "function") {
    window.syncSupportWhatsAppLinks = function() {
        const phone = resolveWhatsAppNumberSafe();
        if (!phone) return;
        document.querySelectorAll("[data-support-wa]").forEach(el => {
            if (el.tagName === "A") {
                el.href = `https://wa.me/${phone}`;
            }
        });
    };
}

function refreshUiAfterCatalogLoad() {
    const activeCat = readGlobalStateSafe("currentCategory", "all");
    callSafe("renderSideCategoriesList");
    callSafe("hydrateQuickTopTabsIcons");
    callSafe("renderSmartSearchSuggestions");
    callSafe("renderMerchantsQuickStrip");
    callSafe("renderSpotlightBoxes");
    callSafe("renderProducts", activeCat || "all");
    callSafe("updateActiveMerchantBanner");
    callSafe("syncSupportWhatsAppLinks");
}

let __caramelAppInitialized = false;

async function initApp() {
    if (__caramelAppInitialized) return;
    __caramelAppInitialized = true;

    injectMerchantHubStyles();
    syncHeaderInstallOrUpdateButton();
    callSafe("initThemeMode");
    callSafe("renderSideCategoriesList");
    callSafe("syncBrandLogos");
    initCaramelSplashScreen();
    callSafe("hydrateQuickTopTabsIcons");
    callSafe("syncHeaderStickyOffsets");
    callSafe("loadCustomerProfileToInputs");
    callSafe("updateSearchCancelButton");
    callSafe("renderSmartSearchSuggestions");
    callSafe("updateWishlistUI");
    callSafe("renderMerchantsQuickStrip");
    callSafe("renderSpotlightBoxes");
    callSafe("renderProducts", "all");
    callSafe("updateCartUI");
    callSafe("syncPushButtonState");
    callSafe("syncHeaderInstallOrUpdateButton");
    callSafe("syncSupportWhatsAppLinks");
    callSafe("setupInfiniteScrollObserver");

    try {
        if (typeof loadStoreConfigFromJson === "function") {
            await loadStoreConfigFromJson(false);
        }
        if (typeof loadMerchantProductsFromJson === "function") {
            await loadMerchantProductsFromJson(false);
        }

        refreshUiAfterCatalogLoad();

        const loadedProds = readGlobalStateSafe("PRODUCTS", []);
        if (Array.isArray(loadedProds) && loadedProds.length > 0 && typeof getCatalogChangeSignature === "function") {
            const sig = getCatalogChangeSignature(loadedProds);
            writeGlobalStateSafe("lastKnownCatalogSig", sig);
            writeGlobalStateSafe("hasBaselineCatalogSig", true);
        }
    } catch (_) {}
}

if (typeof document !== "undefined") {
    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", initApp, { once: true });
    } else {
        initApp();
    }
}
```[span_8](start_span)[span_8](end_span)

---

### 2. ملف `03c-modals-navigation-push-sync.js` (كامل)
```javascript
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
    `;
    document.head.appendChild(style);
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
            const rInfo = typeof getMerchantRatingInfo === "function" ? getMerchantRatingInfo(mName) : null;
            merchantChipEl.innerHTML = rInfo
                ? `التاجر: ${escapeHtmlAttr(mName)} <span class="preview-merchant-rating">★ ${escapeHtmlAttr(rInfo.rating.toFixed(1))}</span>`
                : `التاجر: ${mName}`;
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
```[span_9](start_span)[span_9](end_span)

---

### 3. ملف `style.css` (كامل)
```css
/* ============================================================================
   CARAMEL STORE - STYLESHEET (WARM EDITORIAL BOUTIQUE: CLEAN & UNIFIED)
   ============================================================================ */

html.boot-dark-root {
    background-color: #110f0d;
    color-scheme: dark;
}

:root {
    --caramel: #c89666;
    --caramel-light: #e8c39b;
    --caramel-dark: #9e6d40;
    --caramel-gold-grad: linear-gradient(135deg, #ecc99e 0%, #c89666 55%, #9f6d3f 100%);
    --caramel-dark-grad: linear-gradient(145deg, #1b1714 0%, #120f0d 100%);

    --accent: #b8814a;
    --accent-soft: #edd4b6;
    --accent-deep: #875526;
    --accent-glow: rgba(184, 129, 74, 0.22);
    --accent-tint: rgba(184, 129, 74, 0.1);

    --page-mood-bg: #f7f4ef;
    --surface-elevated: #ffffff;
    --surface-soft: #f2ede5;
    --espresso: #14110f;
    --espresso-soft: #211c18;
    --cream-soft: #f5efe6;
    --bg-main: #f7f4ef;
    --bg-card: #ffffff;
    --text-main: #191512;
    --text-muted: #5e554c;
    --border-subtle: rgba(25, 21, 18, 0.08);
    --border-gold: rgba(184, 129, 74, 0.28);
    --glow: rgba(184, 129, 74, 0.25);
    --shadow-main: 0 10px 24px -14px rgba(25, 21, 18, 0.14);
    --header-offset: 54px;

    /* Design Tokens */
    --caramel-bg: var(--page-mood-bg);
    --caramel-text: var(--text-main);
    --caramel-surface: var(--bg-card);
    --caramel-border: var(--border-subtle);
    --caramel-accent: var(--accent);
    --caramel-surface-radius: 20px;
    --card-radius-lg: 22px;
    --pill-radius-full: 999px;
    --btn-radius-modern: 14px;
    --caramel-shadow: var(--shadow-main);
    --ease-smooth: cubic-bezier(0.22, 1, 0.36, 1);

    transition: background-color 0.22s ease, color 0.22s ease;
}

body.dark-theme {
    --accent: #d4a16e;
    --accent-deep: #eac69f;
    --surface-elevated: #1a1714;
    --surface-soft: #231f1b;
    --bg-card: #1a1714;
    --text-main: #faf7f2;
    --text-muted: #b5a99c;
    --border-subtle: rgba(250, 247, 242, 0.08);
    --border-gold: rgba(212, 161, 110, 0.26);
    --shadow-main: 0 14px 28px -14px rgba(0, 0, 0, 0.55);

    --caramel-bg: #110f0d;
    --caramel-text: #faf7f2;
    --caramel-surface: #1a1714;
    --caramel-border: rgba(250, 247, 242, 0.08);
    --caramel-accent: #d4a16e;
    --caramel-shadow: 0 14px 28px -14px rgba(0, 0, 0, 0.55);
}

/* Category Mood Themes */
body.cat-mode-all { --accent: #b47d48; --accent-soft: #ebd0b0; --accent-deep: #875526; --accent-glow: rgba(180, 125, 72, 0.2); --accent-tint: rgba(180, 125, 72, 0.09); --page-mood-bg: #f7f4ef; }
body.cat-mode-home { --accent: #a87444; --accent-soft: #e6c6a5; --accent-deep: #7a4d22; --accent-glow: rgba(168, 116, 68, 0.2); --accent-tint: rgba(168, 116, 68, 0.09); --page-mood-bg: #f9f6f1; }
body.cat-mode-school { --accent: #0284c7; --accent-soft: #bae6fd; --accent-deep: #0369a1; --accent-glow: rgba(2, 132, 199, 0.18); --accent-tint: rgba(2, 132, 199, 0.08); --page-mood-bg: #f2f8fc; }
body.cat-mode-tafse { --accent: #52624b; --accent-soft: #c4d4bd; --accent-deep: #384532; --accent-glow: rgba(82, 98, 75, 0.18); --accent-tint: rgba(82, 98, 75, 0.08); --page-mood-bg: #f4f7f3; }
body.cat-mode-kids { --accent: #0e7490; --accent-soft: #a5f3fc; --accent-deep: #155e75; --accent-glow: rgba(14, 116, 144, 0.18); --accent-tint: rgba(14, 116, 144, 0.08); --page-mood-bg: #f2f9fb; }
body.cat-mode-women { --accent: #b86b14; --accent-soft: #fde68a; --accent-deep: #8c4e09; --accent-glow: rgba(184, 107, 20, 0.2); --accent-tint: rgba(184, 107, 20, 0.09); --page-mood-bg: #fcf8f2; }
body.cat-mode-men { --accent: #334155; --accent-soft: #cbd5e1; --accent-deep: #1e293b; --accent-glow: rgba(51, 65, 85, 0.18); --accent-tint: rgba(51, 65, 85, 0.08); --page-mood-bg: #f4f6f9; }
body.cat-mode-appliances { --accent: #0284c7; --accent-soft: #bae6fd; --accent-deep: #0369a1; --accent-glow: rgba(2, 132, 199, 0.18); --accent-tint: rgba(2, 132, 199, 0.08); --page-mood-bg: #f2f8fc; }
body.cat-mode-phones { --accent: #4f46e5; --accent-soft: #c7d2fe; --accent-deep: #3730a3; --accent-glow: rgba(79, 70, 229, 0.18); --accent-tint: rgba(79, 70, 229, 0.08); --page-mood-bg: #f4f5fe; }
body.cat-mode-jewelry { --accent: #be123c; --accent-soft: #fecdd3; --accent-deep: #9f1239; --accent-glow: rgba(190, 18, 60, 0.18); --accent-tint: rgba(190, 18, 60, 0.08); --page-mood-bg: #fdf5f7; }
body.cat-mode-gifts { --accent: #db2777; --accent-soft: #fbcfe8; --accent-deep: #9d174d; --accent-glow: rgba(219, 39, 119, 0.18); --accent-tint: rgba(219, 39, 119, 0.08); --page-mood-bg: #fdf5f9; }
body.cat-mode-perfume { --accent: #2563eb; --accent-soft: #bfdbfe; --accent-deep: #1d4ed8; --accent-glow: rgba(37, 99, 235, 0.18); --accent-tint: rgba(37, 99, 235, 0.08); --page-mood-bg: #f3f7fe; }

body.dark-theme[class*="cat-mode-"] {
    --accent: #d4a16e;
    --accent-deep: #eac69f;
    --page-mood-bg: #110f0d;
    --caramel-bg: #110f0d;
}

body.merchant-storefront-mode {
    --page-mood-bg: #f5f1eb;
    --caramel-bg: #f5f1eb;
}
body.dark-theme.merchant-storefront-mode {
    --page-mood-bg: #12100e;
    --caramel-bg: #12100e;
}

/* ============================================================================
   RESET & BASE STYLES
   ============================================================================ */
*, *::before, *::after {
    box-sizing: border-box;
    margin: 0;
    padding: 0;
    -webkit-tap-highlight-color: transparent;
}

:focus-visible {
    outline: 2px solid var(--caramel-accent, var(--accent));
    outline-offset: 2px;
}

::-webkit-scrollbar {
    width: 6px;
    height: 6px;
}
::-webkit-scrollbar-track {
    background: transparent;
}
::-webkit-scrollbar-thumb {
    background: rgba(184, 129, 74, 0.35);
    border-radius: 999px;
}
::-webkit-scrollbar-thumb:hover {
    background: rgba(184, 129, 74, 0.65);
}

.skip-to-content {
    position: fixed;
    top: -100px;
    right: 12px;
    z-index: 2000;
    background: var(--espresso);
    color: #fff;
    padding: 8px 14px;
    border-radius: 10px;
    font-size: 0.78rem;
    font-weight: 800;
    text-decoration: none;
    transition: top 0.18s ease;
}
.skip-to-content:focus {
    top: 10px;
}

body {
    font-family: 'Cairo', sans-serif;
    background: var(--caramel-bg, #000000);
    color: var(--caramel-text, #faf7f2);
    line-height: 1.55;
    padding-bottom: calc(92px + env(safe-area-inset-bottom, 0px));
    transition: background-color 0.22s ease, color 0.22s ease;
    overflow-x: hidden;
    -webkit-font-smoothing: antialiased;
    -moz-osx-font-smoothing: grayscale;
    letter-spacing: -0.005em;
}

body.dark-theme {
    background-image:
        radial-gradient(circle at 88% 4%, rgba(200, 150, 102, 0.08), transparent 34%),
        radial-gradient(circle at 10% 24%, rgba(200, 150, 102, 0.05), transparent 38%);
}

body.modal-open {
    overflow: hidden;
}

.is-hidden { display: none !important; }
.img-hidden { display: none !important; }
.no-margin { margin: 0 !important; }

/* Scroll Progress Bar */
.scroll-progress-track {
    position: fixed;
    top: 0;
    left: 0;
    right: 0;
    height: 3px;
    z-index: 1200;
    background: transparent;
    pointer-events: none;
}
.scroll-progress-fill {
    height: 100%;
    width: 0%;
    background: linear-gradient(90deg, var(--accent-deep), var(--caramel-accent), var(--accent-soft));
    transition: width 0.12s linear;
}

/* Splash Screen - Pure Black so video & edges never look grey/washed */
.caramel-splash-screen {
    position: fixed;
    inset: 0;
    z-index: 100000;
    display: flex;
    align-items: center;
    justify-content: center;
    overflow: hidden;
    background: #000000;
    transition: opacity 0.65s ease, visibility 0.65s ease;
}
.caramel-splash-screen.hide {
    opacity: 0;
    visibility: hidden;
    pointer-events: none;
}
.caramel-splash-video {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    object-fit: cover;
    display: block;
    background: #000000;
}

/* ============================================================================
   HEADER & THEME BUTTON
   ============================================================================ */
.top-app-bar {
    position: sticky;
    top: 0;
    z-index: 1000;
    background: rgba(18, 15, 13, 0.90);
    backdrop-filter: blur(16px);
    -webkit-backdrop-filter: blur(16px);
    border-bottom: 1px solid rgba(232, 195, 155, 0.16);
    box-shadow:
        inset 0 -1px 0 rgba(232, 195, 155, 0.12),
        0 10px 30px -15px rgba(0, 0, 0, 0.65);
}
.top-brand-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    padding: 8px 14px;
}
.header-left-slot {
    display: flex;
    align-items: center;
    gap: 7px;
    min-width: auto;
}
.header-left-slot > :empty {
    display: none !important;
}

#themeToggleBtn,
.theme-toggle-btn,
#darkModeToggle,
.header-left-slot .theme-btn {
    position: relative;
    width: 38px;
    height: 38px;
    border-radius: 13px;
    background: rgba(232, 195, 155, 0.14);
    border: 1px solid rgba(232, 195, 155, 0.32);
    color: #f5d7b3;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    transition: transform 0.2s var(--ease-smooth), background-color 0.2s ease, border-color 0.2s ease, color 0.2s ease;
}

#themeToggleBtn:hover,
.theme-toggle-btn:hover,
#darkModeToggle:hover,
.header-left-slot .theme-btn:hover {
    transform: translateY(-1px);
    background: rgba(232, 195, 155, 0.24);
    border-color: rgba(232, 195, 155, 0.58);
    color: #fff6ea;
}

#themeToggleBtn svg,
.theme-toggle-btn svg,
#darkModeToggle svg,
.header-left-slot .theme-btn svg {
    width: 18px;
    height: 18px;
    stroke: currentColor;
    fill: none;
    stroke-width: 2;
    stroke-linecap: round;
    stroke-linejoin: round;
}

.logo-pill {
    display: flex;
    align-items: center;
    gap: 9px;
    background: transparent;
    border: none;
    cursor: pointer;
    padding: 2px 4px;
    color: #ffffff;
}
.header-brand-img {
    width: 36px;
    height: 36px;
    border-radius: 50%;
    object-fit: cover;
    border: 1.5px solid rgba(232, 195, 155, 0.75);
    box-shadow: 0 0 0 2px rgba(232, 195, 155, 0.22);
    transition: transform 0.25s var(--ease-smooth);
}
.logo-pill:hover .header-brand-img {
    transform: scale(1.05);
}
.logo-text-group { text-align: right; }
.logo {
    font-size: 0.98rem;
    font-weight: 900;
    line-height: 1.12;
    letter-spacing: 0.6px;
    background: linear-gradient(135deg, #fffaf3 0%, #e8c39b 100%);
    -webkit-background-clip: text;
    -webkit-text-fill-color: transparent;
}
.logo-sub {
    font-size: 0.63rem;
    font-weight: 700;
    color: #dfc09d;
    line-height: 1.15;
}
.header-actions {
    display: flex;
    align-items: center;
    gap: 7px;
}
.icon-circle-btn {
    position: relative;
    width: 36px;
    height: 36px;
    border-radius: 12px;
    background: rgba(255, 255, 255, 0.06);
    border: 1px solid rgba(255, 255, 255, 0.11);
    color: #ffffff;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    transition: transform 0.18s var(--ease-smooth), background-color 0.2s ease, border-color 0.2s ease;
}
.icon-circle-btn:hover, .icon-circle-btn.active {
    background: rgba(200, 150, 102, 0.2);
    border-color: rgba(232, 195, 155, 0.5);
    transform: translateY(-1px);
}
.icon-circle-btn svg {
    width: 17px;
    height: 17px;
    stroke: currentColor;
    fill: none;
    stroke-width: 1.95;
    stroke-linecap: round;
    stroke-linejoin: round;
}
.fav-header-btn.active svg {
    fill: #fb7185;
    stroke: #fb7185;
}
.fav-header-badge {
    position: absolute;
    top: -4px;
    right: -4px;
    min-width: 16px;
    height: 16px;
    padding: 0 4px;
    border-radius: 999px;
    background: #e11d48;
    color: #ffffff;
    font-size: 0.62rem;
    font-weight: 900;
    display: none;
    align-items: center;
    justify-content: center;
}
.fav-header-badge.visible { display: inline-flex; }

.install-app-btn {
    display: none;
    align-items: center;
    padding: 5px 12px;
    border-radius: 11px;
    background: linear-gradient(135deg, #ebd0b0, #c89666);
    color: #16120f;
    border: none;
    font-family: 'Cairo', sans-serif;
    font-size: 0.72rem;
    font-weight: 900;
    cursor: pointer;
}
.install-app-btn.visible { display: inline-flex; }

/* Collapsible Search */
.collapsible-search-wrap {
    max-height: 0;
    opacity: 0;
    overflow: hidden;
    padding: 0 14px;
    transition: max-height 0.26s var(--ease-smooth), opacity 0.2s ease, padding 0.24s ease;
}
.collapsible-search-wrap.open {
    max-height: 130px;
    opacity: 1;
    padding: 4px 14px 10px;
}
.app-search-bar {
    display: flex;
    align-items: center;
    gap: 6px;
    background: rgba(255, 255, 255, 0.08);
    border: 1px solid rgba(200, 150, 102, 0.24);
    border-radius: 15px;
    padding: 4px 12px 4px 6px;
}
.app-search-bar input {
    flex: 1;
    background: transparent;
    border: none;
    outline: none;
    color: #ffffff;
    font-family: 'Cairo', sans-serif;
    font-size: 0.84rem;
    font-weight: 600;
}
.app-search-bar input::placeholder { color: rgba(255, 255, 255, 0.62); }
.search-cancel-btn {
    background: rgba(255, 255, 255, 0.12);
    border: none;
    color: #fff;
    border-radius: 999px;
    padding: 2px 9px;
    font-family: 'Cairo', sans-serif;
    font-size: 0.72rem;
    font-weight: 700;
    cursor: pointer;
    display: none;
}
.app-search-submit-btn {
    width: 30px;
    height: 30px;
    border-radius: 11px;
    border: none;
    background: linear-gradient(135deg, #e5be96, #c89666);
    color: #16120f;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
}
.app-search-submit-btn svg {
    width: 15px;
    height: 15px;
    stroke: currentColor;
    fill: none;
    stroke-width: 2.2;
}
.smart-search-suggestions {
    display: flex;
    align-items: center;
    gap: 6px;
    overflow-x: auto;
    scrollbar-width: none;
    padding-top: 6px;
}
.smart-search-suggestions::-webkit-scrollbar { display: none; }
.search-suggest-chip {
    flex: 0 0 auto;
    display: inline-flex;
    align-items: center;
    gap: 5px;
    background: rgba(255, 255, 255, 0.07);
    border: 1px solid rgba(255, 255, 255, 0.12);
    color: #f3dec2;
    border-radius: 999px;
    padding: 3px 10px;
    font-family: 'Cairo', sans-serif;
    font-size: 0.68rem;
    font-weight: 700;
    cursor: pointer;
    transition: background-color 0.18s ease, border-color 0.18s ease;
}
.search-suggest-chip:hover {
    background: rgba(200, 150, 102, 0.2);
    border-color: rgba(232, 195, 155, 0.45);
}

/* Quick Top Category Tabs */
.quick-top-tabs {
    position: sticky;
    top: var(--header-offset, 54px);
    z-index: 950;
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 9px 14px;
    overflow-x: auto;
    scrollbar-width: none;
    background: rgba(247, 244, 239, 0.88);
    backdrop-filter: blur(14px);
    -webkit-backdrop-filter: blur(14px);
    border-bottom: 1px solid var(--caramel-border);
}
body.dark-theme .quick-top-tabs {
    background: rgba(17, 15, 13, 0.86);
}
.quick-top-tabs::-webkit-scrollbar { display: none; }
.quick-tab-item {
    flex: 0 0 auto;
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 6px 14px;
    border-radius: 999px;
    background: var(--surface-elevated);
    border: 1px solid var(--caramel-border);
    color: var(--caramel-text);
    font-family: 'Cairo', sans-serif;
    font-size: 0.75rem;
    font-weight: 800;
    cursor: pointer;
    box-shadow: 0 2px 8px -4px rgba(0, 0, 0, 0.08);
    transition: transform 0.18s var(--ease-smooth), background-color 0.2s ease, border-color 0.2s ease, color 0.2s ease;
    white-space: nowrap;
}
.quick-tab-item:hover {
    transform: translateY(-1px);
    border-color: var(--border-gold);
}
.quick-tab-item.active {
    background: var(--caramel-gold-grad);
    color: #16110d;
    font-weight: 900;
    border-color: transparent;
    box-shadow: 0 6px 16px -6px rgba(184, 129, 74, 0.55);
}
.quick-tab-icon {
    width: 15px;
    height: 15px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
}
.quick-tab-icon svg { width: 100%; height: 100%; }

/* Sticky Price Bar */
.sticky-price-bar {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 7px 14px;
    overflow-x: auto;
    scrollbar-width: none;
    background: rgba(242, 237, 229, 0.72);
    backdrop-filter: blur(10px);
    -webkit-backdrop-filter: blur(10px);
    border-bottom: 1px solid var(--caramel-border);
}
body.dark-theme .sticky-price-bar {
    background: rgba(26, 23, 20, 0.78);
}
.sticky-price-bar::-webkit-scrollbar { display: none; }
.price-bar-label {
    font-size: 0.74rem;
    font-weight: 800;
    color: var(--text-muted);
    flex-shrink: 0;
}
.price-chips-row {
    display: flex;
    align-items: center;
    gap: 6px;
}
.price-chip-btn {
    flex: 0 0 auto;
    padding: 4px 13px;
    border-radius: 999px;
    background: var(--surface-elevated);
    border: 1px solid var(--caramel-border);
    color: var(--caramel-text);
    font-family: 'Cairo', sans-serif;
    font-size: 0.72rem;
    font-weight: 700;
    cursor: pointer;
    transition: background-color 0.16s ease, border-color 0.16s ease, color 0.16s ease;
}
.price-chip-btn.active {
    background: var(--caramel-gold-grad);
    color: #16110d;
    font-weight: 900;
    border-color: transparent;
}

/* ============================================================================
   MAIN CONTAINER & SERVICE STRIP
   ============================================================================ */
.container {
    max-width: 1220px;
    margin: 0 auto;
    padding: 12px 14px 18px;
}

.payment-service-strip {
    display: flex;
    align-items: center;
    justify-content: space-between;
    flex-wrap: wrap;
    gap: 8px;
    background: linear-gradient(180deg, var(--surface-elevated) 0%, var(--surface-soft) 100%);
    border: 1px solid var(--border-gold);
    border-radius: var(--caramel-surface-radius);
    padding: 10px 14px;
    margin-bottom: 14px;
    box-shadow: var(--caramel-shadow);
}
.service-pills-group {
    display: flex;
    align-items: center;
    gap: 6px;
    flex-wrap: wrap;
}
.service-action-btn {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    padding: 6px 13px;
    border-radius: 999px;
    background: var(--surface-soft);
    border: 1px solid var(--caramel-border);
    color: var(--caramel-text);
    font-family: 'Cairo', sans-serif;
    font-size: 0.73rem;
    font-weight: 800;
    cursor: pointer;
    transition: transform 0.16s var(--ease-smooth), border-color 0.16s ease, background-color 0.16s ease;
}
.service-action-btn:hover {
    transform: translateY(-1px);
    border-color: var(--border-gold);
    background: var(--accent-tint);
}
.service-icon-badge {
    width: 15px;
    height: 15px;
    display: inline-flex;
    color: var(--accent-deep);
}
body.dark-theme .service-icon-badge { color: var(--caramel-light); }
.service-icon-badge svg {
    width: 100%;
    height: 100%;
    stroke: currentColor;
    fill: none;
    stroke-width: 2;
}
.promo-actions-pair {
    display: flex;
    align-items: center;
    gap: 6px;
}
.promo-cs-link, .promo-special-link {
    text-decoration: none;
    padding: 6px 12px;
    border-radius: 12px;
    font-size: 0.73rem;
    font-weight: 800;
    transition: transform 0.16s var(--ease-smooth);
}
.promo-cs-link:hover, .promo-special-link:hover {
    transform: translateY(-1px);
}
.promo-cs-link {
    background: rgba(22, 163, 74, 0.12);
    color: #15803d;
    border: 1px solid rgba(22, 163, 74, 0.25);
}
body.dark-theme .promo-cs-link { color: #4ade80; }
.promo-special-link {
    background: var(--accent-tint);
    color: var(--accent-deep);
    border: 1px solid var(--border-gold);
}
body.dark-theme .promo-special-link { color: var(--caramel-light); }

/* Append Order Banner */
.append-mode-banner {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    background: #fef3c7;
    border: 1px solid #f59e0b;
    color: #78350f;
    border-radius: 14px;
    padding: 8px 12px;
    margin-bottom: 12px;
    font-size: 0.78rem;
}
.append-mode-actions { display: flex; gap: 6px; }
.append-open-cart-btn, .append-cancel-btn {
    border: none;
    border-radius: 9px;
    padding: 4px 10px;
    font-family: 'Cairo', sans-serif;
    font-size: 0.72rem;
    font-weight: 800;
    cursor: pointer;
}
.append-open-cart-btn { background: #d97706; color: #fff; }
.append-cancel-btn { background: rgba(120, 53, 15, 0.12); color: #78350f; }

/* ============================================================================
   DUAL SPOTLIGHT ROW
   ============================================================================ */
.dual-spotlight-row {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 12px;
    margin-bottom: 16px;
}
.spotlight-box {
    background: var(--surface-elevated);
    border: 1px solid var(--border-gold);
    border-radius: var(--card-radius-lg);
    padding: 12px;
    box-shadow: var(--caramel-shadow);
}
.spotlight-box-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 8px;
}
.spotlight-box-title {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    font-size: 0.78rem;
    font-weight: 900;
}
.spotlight-title-dot {
    width: 7px;
    height: 7px;
    border-radius: 50%;
    background: var(--caramel-accent);
}
.visual-motion-card {
    position: relative;
    height: 152px;
    border-radius: 16px;
    overflow: hidden;
    background: var(--surface-soft);
    border: 1px solid var(--caramel-border);
    cursor: pointer;
    transition: transform 0.22s var(--ease-smooth), border-color 0.2s ease;
}
.visual-motion-card:hover {
    transform: translateY(-2px);
    border-color: var(--border-gold);
}
.visual-motion-card img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    display: block;
    transition: transform 0.35s var(--ease-smooth);
}
.visual-motion-card:hover img {
    transform: scale(1.03);
}
.spotlight-empty-card {
    height: 152px;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 0.78rem;
    color: var(--text-muted);
    background: var(--surface-soft);
    border-radius: 16px;
}
.visual-price-overlay {
    position: absolute;
    inset: auto 0 0 0;
    padding: 22px 9px 8px;
    background: linear-gradient(to top, rgba(17, 15, 13, 0.82), transparent);
    display: flex;
    align-items: center;
    justify-content: space-between;
}
.visual-price-pill {
    background: rgba(17, 15, 13, 0.88);
    backdrop-filter: blur(6px);
    border: 1px solid rgba(232, 195, 155, 0.35);
    color: #fff;
    padding: 3px 12px;
    border-radius: 999px;
    font-size: 0.74rem;
    font-weight: 800;
}
.visual-price-pill span { font-size: 0.62rem; margin-right: 2px; color: var(--caramel-light); }
.showcase-dots-row { display: flex; gap: 4px; }
.showcase-dot {
    width: 6px;
    height: 6px;
    border-radius: 50%;
    border: none;
    background: rgba(255, 255, 255, 0.45);
    cursor: pointer;
    transition: width 0.2s ease, background-color 0.2s ease;
}
.showcase-dot.active { background: #fff; width: 14px; border-radius: 999px; }

/* ============================================================================
   FEED CONTROLS & SECTION HEADINGS
   ============================================================================ */
.feed-controls-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    flex-wrap: wrap;
    margin-bottom: 12px;
}
.feed-filter-pills {
    display: flex;
    align-items: center;
    gap: 6px;
    overflow-x: auto;
    scrollbar-width: none;
}
.feed-filter-pills::-webkit-scrollbar { display: none; }
.feed-pill-btn {
    padding: 6px 14px;
    border-radius: 13px;
    background: var(--surface-elevated);
    border: 1px solid var(--caramel-border);
    color: var(--caramel-text);
    font-family: 'Cairo', sans-serif;
    font-size: 0.74rem;
    font-weight: 800;
    cursor: pointer;
    white-space: nowrap;
    transition: background-color 0.18s ease, border-color 0.18s ease, color 0.18s ease;
}
.feed-pill-btn:hover {
    border-color: var(--border-gold);
}
.feed-pill-btn.active {
    background: linear-gradient(135deg, #e5be96, #b8814a);
    color: #15110e;
    border-color: transparent;
}
.sort-select-control {
    background: var(--surface-elevated);
    border: 1px solid var(--caramel-border);
    color: var(--caramel-text);
    border-radius: 13px;
    padding: 6px 12px;
    font-family: 'Cairo', sans-serif;
    font-size: 0.73rem;
    font-weight: 800;
    cursor: pointer;
    outline: none;
}
.checkout-field-input:focus,
.cart-item-note-input:focus,
.option-note-input:focus,
.sort-select-control:focus {
    border-color: var(--caramel-accent);
    box-shadow: 0 0 0 3px var(--accent-tint);
}

/* Search Summary */
.search-results-summary-bar {
    display: none;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    background: var(--surface-elevated);
    border: 1px solid var(--caramel-border);
    border-radius: 13px;
    padding: 8px 12px;
    margin-bottom: 12px;
    font-size: 0.78rem;
}
.search-results-summary-bar.visible { display: flex; }
.search-clear-inline-btn {
    border: none;
    background: var(--accent-tint);
    color: var(--accent-deep);
    padding: 4px 10px;
    border-radius: 9px;
    font-family: 'Cairo', sans-serif;
    font-size: 0.72rem;
    font-weight: 800;
    cursor: pointer;
}

/* Section Heading */
.section-heading {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    margin-bottom: 12px;
}
.section-heading h2 {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    font-size: 1.04rem;
    font-weight: 900;
    letter-spacing: -0.2px;
}
.section-heading h2::before {
    content: "";
    width: 4px;
    height: 18px;
    border-radius: 999px;
    background: var(--caramel-gold-grad);
    display: inline-block;
}
.smart-tag {
    font-size: 0.7rem;
    font-weight: 800;
    padding: 3px 10px;
    border-radius: 999px;
    background: var(--accent-tint);
    color: var(--accent-deep);
    border: 1px solid var(--border-gold);
}
body.dark-theme .smart-tag { color: var(--caramel-light); }

/* ============================================================================
   PRODUCTS GRID & CARDS
   ============================================================================ */
.products-grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 12px;
}
@media (min-width: 680px) {
    .products-grid { grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 15px; }
}
@media (min-width: 980px) {
    .products-grid { grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 16px; }
}

.product-card {
    position: relative;
    background: var(--surface-elevated);
    border: 1px solid var(--caramel-border);
    border-radius: var(--card-radius-lg);
    overflow: hidden;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    box-shadow:
        inset 0 1px 0 rgba(255, 255, 255, 0.6),
        var(--caramel-shadow);
    transition: transform 0.26s var(--ease-smooth), box-shadow 0.26s var(--ease-smooth), border-color 0.22s ease;
}
body.dark-theme .product-card {
    box-shadow:
        inset 0 1px 0 rgba(255, 255, 255, 0.06),
        var(--caramel-shadow);
}
.product-card:hover {
    will-change: transform;
    transform: translateY(-4px);
    border-color: rgba(200, 150, 102, 0.45);
    box-shadow: 0 20px 36px -18px rgba(135, 85, 38, 0.28);
}
body.dark-theme .product-card:hover {
    box-shadow: 0 22px 40px -18px rgba(0, 0, 0, 0.75);
}
.product-card.card-style-gold {
    border-color: rgba(200, 150, 102, 0.42);
}
body.merchant-storefront-mode .product-card {
    border-color: rgba(200, 150, 102, 0.32);
}
body.merchant-storefront-mode .product-card .product-merchant-row {
    display: none;
}

.card-json-badge {
    position: absolute;
    top: 9px;
    right: 9px;
    z-index: 4;
    background: rgba(17, 15, 13, 0.8);
    backdrop-filter: blur(6px);
    border: 1px solid rgba(232, 195, 155, 0.22);
    color: #f8e4c8;
    font-size: 0.62rem;
    font-weight: 800;
    padding: 2px 8px;
    border-radius: 999px;
    pointer-events: none;
}
.fav-toggle-btn,
.share-icon-btn {
    position: absolute;
    top: 9px;
    z-index: 4;
    width: 31px;
    height: 31px;
    border-radius: 11px;
    border: 1px solid rgba(255, 255, 255, 0.22);
    background: rgba(17, 15, 13, 0.62);
    backdrop-filter: blur(6px);
    color: #ffffff;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    transition: transform 0.16s var(--ease-smooth), background-color 0.18s ease, color 0.18s ease;
}
.fav-toggle-btn { left: 9px; }
.share-icon-btn { left: 45px; }
.fav-toggle-btn:hover,
.share-icon-btn:hover {
    transform: scale(1.06);
    background: rgba(17, 15, 13, 0.84);
}
.fav-toggle-btn.active {
    background: #fff1f2;
    color: #e11d48;
    border-color: #fecdd3;
}
.fav-toggle-btn.active svg { fill: #e11d48; stroke: #e11d48; }

.product-img-box {
    position: relative;
    aspect-ratio: 4 / 4.2;
    background: var(--surface-soft);
    overflow: hidden;
    cursor: pointer;
}
.product-img-box::after {
    content: "";
    position: absolute;
    inset: auto 0 0 0;
    height: 36%;
    background: linear-gradient(to top, rgba(17, 15, 13, 0.22), transparent);
    pointer-events: none;
    opacity: 0;
    transition: opacity 0.25s ease;
}
.product-card:hover .product-img-box::after {
    opacity: 1;
}
.product-img-box img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    display: block;
    transition: transform 0.32s var(--ease-smooth), opacity 0.2s ease;
}
.product-card:hover .product-img-box img {
    transform: scale(1.03);
}
.card-img-nav-btn {
    position: absolute;
    top: 50%;
    transform: translateY(-50%);
    z-index: 3;
    width: 26px;
    height: 26px;
    border-radius: 9px;
    border: 1px solid rgba(255, 255, 255, 0.2);
    background: rgba(17, 15, 13, 0.66);
    color: #fff;
    font-size: 0.95rem;
    line-height: 1;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    transition: background-color 0.16s ease;
}
.card-img-nav-btn:hover { background: rgba(17, 15, 13, 0.88); }
.card-img-nav-btn.prev { right: 6px; }
.card-img-nav-btn.next { left: 6px; }
.card-img-counter {
    position: absolute;
    bottom: 7px;
    right: 7px;
    z-index: 3;
    background: rgba(17, 15, 13, 0.74);
    color: #fff;
    font-size: 0.6rem;
    font-weight: 800;
    padding: 1px 7px;
    border-radius: 999px;
}
.card-img-dots {
    position: absolute;
    bottom: 8px;
    left: 50%;
    transform: translateX(-50%);
    z-index: 3;
    display: flex;
    gap: 4px;
}
.card-img-dot {
    width: 5px;
    height: 5px;
    border-radius: 50%;
    border: none;
    background: rgba(255, 255, 255, 0.55);
    cursor: pointer;
    transition: width 0.2s ease, background-color 0.2s ease;
}
.card-img-dot.active { background: #fff; width: 12px; border-radius: 999px; }

.product-details {
    padding: 12px 13px 13px;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    gap: 9px;
    flex: 1;
}
.product-merchant-row {
    display: flex;
    align-items: center;
    margin-bottom: 3px;
}
.product-merchant-link {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    background: var(--accent-tint);
    border: 1px solid var(--border-gold);
    color: var(--accent-deep);
    border-radius: 999px;
    padding: 2px 8px 2px 3px;
    font-family: 'Cairo', sans-serif;
    font-size: 0.65rem;
    font-weight: 800;
    cursor: pointer;
    max-width: 100%;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
}
body.dark-theme .product-merchant-link { color: var(--caramel-light); }
.merchant-mini-avatar {
    width: 18px;
    height: 18px;
    border-radius: 50%;
    overflow: hidden;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
    background: var(--surface-elevated);
    border: 1px solid var(--border-gold);
}
.merchant-mini-avatar img,
.merchant-avatar-badge img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    display: block;
}
.merchant-logo-fallback-char {
    font-size: 0.65rem;
    font-weight: 900;
    line-height: 1;
}
.merchant-mini-name {
    overflow: hidden;
    text-overflow: ellipsis;
}
.product-title {
    font-size: 0.84rem;
    font-weight: 800;
    line-height: 1.42;
    color: var(--caramel-text);
    display: -webkit-box;
    -webkit-line-clamp: 2;
    line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
    min-height: 2.35em;
}
.product-price-row {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: 4px;
    margin-top: 4px;
}
.product-price {
    font-size: 1rem;
    font-weight: 900;
    letter-spacing: -0.01em;
    color: var(--accent-deep);
}
body.dark-theme .product-price { color: var(--caramel-light); }
.product-price span { font-size: 0.68rem; margin-right: 2px; font-weight: 700; }
.product-sub { font-size: 0.66rem; color: var(--text-muted); }
.product-desc {
    font-size: 0.7rem;
    color: var(--text-muted);
    display: -webkit-box;
    -webkit-line-clamp: 1;
    line-clamp: 1;
    -webkit-box-orient: vertical;
    overflow: hidden;
    margin-top: 2px;
}

.card-btns {
    display: flex;
    align-items: center;
    gap: 6px;
}
.add-cart-btn {
    position: relative;
    overflow: hidden;
    flex: 1;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 7px;
    background: linear-gradient(135deg, var(--caramel-accent), var(--accent-deep));
    color: #ffffff;
    border: none;
    border-radius: 13px;
    padding: 9px 12px;
    font-family: 'Cairo', sans-serif;
    font-size: 0.74rem;
    font-weight: 900;
    cursor: pointer;
    box-shadow: 0 5px 14px -5px var(--accent-glow);
    transition: transform 0.16s var(--ease-smooth), background-color 0.2s ease, box-shadow 0.2s ease;
}
body.dark-theme .add-cart-btn {
    background: var(--caramel-gold-grad);
    color: #16110d;
}
.add-cart-btn:hover {
    transform: translateY(-1px);
    box-shadow: 0 8px 18px -5px var(--accent-glow);
}
.add-cart-btn:active { transform: scale(0.96); }
.add-cart-btn.added {
    background: linear-gradient(135deg, #16a34a, #15803d);
    color: #ffffff;
}

/* Button Shine Effect */
.add-cart-btn::after,
.whatsapp-checkout-btn::after,
.preview-add-btn::after {
    content: "";
    position: absolute;
    top: 0;
    left: -120%;
    width: 65%;
    height: 100%;
    background: linear-gradient(
        110deg,
        transparent 0%,
        rgba(255, 255, 255, 0.32) 50%,
        transparent 100%
    );
    transform: skewX(-20deg);
    transition: left 0.55s var(--ease-smooth);
    pointer-events: none;
}
.add-cart-btn:hover::after,
.whatsapp-checkout-btn:hover::after,
.preview-add-btn:hover::after {
    left: 140%;
}

.add-cart-icon,
.card-img-nav-btn svg,
.fav-toggle-btn svg,
.share-icon-btn svg,
.search-suggest-chip .chip-icon svg,
.merchant-mini-store-icon svg {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
}
.add-cart-icon svg,
.card-img-nav-btn svg,
.fav-toggle-btn svg,
.share-icon-btn svg,
.search-suggest-chip .chip-icon svg,
.merchant-mini-store-icon svg {
    width: 15px;
    height: 15px;
    stroke: currentColor;
    fill: none;
    stroke-width: 2.1;
    stroke-linecap: round;
    stroke-linejoin: round;
}
.search-suggest-chip .chip-icon {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    color: var(--caramel-light);
}
.merchant-mini-store-icon { color: var(--accent-deep); }
body.dark-theme .merchant-mini-store-icon { color: var(--caramel-light); }

.direct-wa-link {
    text-decoration: none;
    background: rgba(22, 163, 74, 0.12);
    color: #15803d;
    border: 1px solid rgba(22, 163, 74, 0.26);
    border-radius: 13px;
    padding: 9px 11px;
    font-size: 0.7rem;
    font-weight: 800;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    transition: background-color 0.18s ease, transform 0.15s ease;
}
.direct-wa-link:hover {
    background: rgba(22, 163, 74, 0.2);
    transform: translateY(-1px);
}
body.dark-theme .direct-wa-link { color: #4ade80; }

/* Sold Out States */
.media-soldout-wrap {
    position: relative;
    display: block;
    width: 100%;
    height: 100%;
}
.media-soldout-wrap.is-soldout img {
    filter: grayscale(0.75) brightness(0.68);
}
.soldout-badge-overlay {
    position: absolute;
    top: 50%;
    left: 50%;
    transform: translate(-50%, -50%);
    z-index: 4;
    background: rgba(17, 15, 13, 0.88);
    backdrop-filter: blur(6px);
    color: #ffe4e6;
    border: 1px solid rgba(251, 113, 133, 0.45);
    border-radius: 999px;
    padding: 5px 12px;
    font-size: 0.7rem;
    font-weight: 900;
    text-align: center;
    white-space: nowrap;
    pointer-events: none;
}
.product-card.is-product-soldout { opacity: 0.84; }
.product-card.is-product-soldout .product-img-box img { filter: grayscale(0.5); }
.add-cart-btn.is-disabled,
.add-cart-btn:disabled {
    background: rgba(140, 130, 120, 0.2) !important;
    color: var(--text-muted, #8e857c) !important;
    border: 1px solid rgba(140, 130, 120, 0.3) !important;
    cursor: not-allowed !important;
    pointer-events: none;
    box-shadow: none !important;
    transform: none !important;
}

/* Skeletons */
.skeleton-card { pointer-events: none; }
.skeleton-shimmer {
    background: linear-gradient(90deg, rgba(128,128,128,0.09) 25%, rgba(128,128,128,0.2) 50%, rgba(128,128,128,0.09) 75%);
    background-size: 200% 100%;
    animation: shimmerMove 1.25s infinite;
}
@keyframes shimmerMove {
    0% { background-position: 200% 0; }
    100% { background-position: -200% 0; }
}
.skeleton-line { border-radius: 8px; }
.w-82 { width: 82%; } .w-45 { width: 45%; } .w-65 { width: 65%; } .w-100 { width: 100%; }
.h-14 { height: 14px; } .h-18 { height: 18px; } .h-12 { height: 12px; } .h-34 { height: 34px; }
.mt-6 { margin-top: 6px; } .mt-10 { margin-top: 10px; } .rounded-12 { border-radius: 12px; }

/* Empty State */
.empty-state-box {
    grid-column: 1 / -1;
    text-align: center;
    padding: 28px 14px;
    background: var(--surface-elevated);
    border: 1px dashed var(--border-gold);
    border-radius: 18px;
}
.empty-state-msg { font-size: 0.88rem; font-weight: 700; margin-bottom: 12px; }
.empty-state-actions { display: flex; flex-wrap: wrap; justify-content: center; gap: 8px; }

/* Continuation Section */
.continuation-after-section { margin-top: 22px; }
.continuation-after-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    margin-bottom: 10px;
}
.continuation-after-header h3 { font-size: 0.92rem; font-weight: 900; }
.continuation-after-grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 12px;
}
@media (min-width: 680px) { .continuation-after-grid { grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 15px; } }
@media (min-width: 980px) { .continuation-after-grid { grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 16px; } }
.continuation-load-more-wrap { text-align: center; margin-top: 14px; }
.continuation-load-more-btn {
    background: var(--surface-elevated);
    border: 1px solid var(--border-gold);
    color: var(--caramel-text);
    border-radius: 14px;
    padding: 8px 20px;
    font-family: 'Cairo', sans-serif;
    font-size: 0.78rem;
    font-weight: 800;
    cursor: pointer;
    box-shadow: var(--caramel-shadow);
    transition: transform 0.16s ease, border-color 0.16s ease;
}
.continuation-load-more-btn:hover {
    transform: translateY(-1px);
    border-color: var(--caramel-accent);
}

.feed-sentinel {
    text-align: center;
    font-size: 0.75rem;
    color: var(--text-muted);
    padding: 16px 8px;
}

/* ============================================================================
   FLOATING CONTROLS & BOTTOM NAVIGATION
   ============================================================================ */
.floating-notification-pill {
    position: fixed;
    left: 14px;
    bottom: calc(74px + env(safe-area-inset-bottom, 0px));
    z-index: 940;
    display: none;
    align-items: center;
    gap: 6px;
    background: var(--espresso);
    color: #fff;
    border: 1px solid rgba(232, 195, 155, 0.3);
    border-radius: 999px;
    padding: 7px 13px;
    font-family: 'Cairo', sans-serif;
    font-size: 0.72rem;
    font-weight: 800;
    cursor: pointer;
    box-shadow: 0 10px 22px rgba(0, 0, 0, 0.24);
    transition: opacity 0.22s ease, transform 0.22s ease, background-color 0.22s ease;
}
.floating-notification-pill.visible { display: inline-flex; }
.floating-notification-pill.circle-check-only {
    width: 34px;
    height: 34px;
    padding: 0;
    justify-content: center;
    background: #16a34a;
    border-color: #4ade80;
}
.floating-notification-pill.circle-check-only .push-pill-label { display: none; }
.floating-notification-pill.hiding-smooth { opacity: 0; pointer-events: none; transform: translateY(10px); }
.push-pill-icon svg { width: 15px; height: 15px; stroke: currentColor; fill: none; stroke-width: 2.2; display: block; }

.back-to-top-fab {
    position: fixed;
    right: 14px;
    bottom: calc(74px + env(safe-area-inset-bottom, 0px));
    z-index: 940;
    width: 38px;
    height: 38px;
    border-radius: 13px;
    background: var(--surface-elevated);
    color: var(--caramel-text);
    border: 1px solid var(--border-gold);
    box-shadow: 0 8px 20px rgba(0, 0, 0, 0.16);
    display: inline-flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    opacity: 0;
    pointer-events: none;
    transform: translateY(10px);
    transition: opacity 0.2s ease, transform 0.2s ease;
}
.back-to-top-fab.visible { opacity: 1; pointer-events: auto; transform: translateY(0); }
.back-to-top-fab svg { width: 18px; height: 18px; stroke: currentColor; fill: none; stroke-width: 2.2; }

.bottom-nav-bar {
    position: fixed;
    bottom: 0;
    left: 0;
    right: 0;
    z-index: 1000;
    min-height: 62px;
    padding-bottom: env(safe-area-inset-bottom, 0px);
    background: rgba(255, 255, 255, 0.9);
    backdrop-filter: blur(16px);
    -webkit-backdrop-filter: blur(16px);
    border-top: 1px solid var(--caramel-border);
    border-top-left-radius: 22px;
    border-top-right-radius: 22px;
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    align-items: center;
    box-shadow: 0 -10px 30px rgba(0, 0, 0, 0.14);
}
body.dark-theme .bottom-nav-bar {
    background: rgba(18, 15, 13, 0.92);
    border-top-color: rgba(200, 150, 102, 0.16);
}
@media (min-width: 520px) {
    .bottom-nav-bar {
        left: 50%;
        right: auto;
        bottom: calc(12px + env(safe-area-inset-bottom, 0px));
        transform: translateX(-50%);
        width: min(460px, 92vw);
        border-radius: 24px;
        border: 1px solid var(--border-gold);
        box-shadow:
            inset 0 1px 0 rgba(255, 255, 255, 0.5),
            0 18px 40px -10px rgba(0, 0, 0, 0.28);
    }
    body.dark-theme .bottom-nav-bar {
        box-shadow:
            inset 0 1px 0 rgba(232, 195, 155, 0.14),
            0 20px 44px -10px rgba(0, 0, 0, 0.75);
    }
}
.bottom-nav-btn {
    position: relative;
    background: transparent;
    border: none;
    color: var(--text-muted);
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 2px;
    font-family: 'Cairo', sans-serif;
    font-size: 0.68rem;
    font-weight: 800;
    cursor: pointer;
    padding: 5px 0;
    border-radius: 14px;
    margin: 3px 4px;
    transition: color 0.18s ease, transform 0.18s var(--ease-smooth), background-color 0.18s ease;
}
.bottom-nav-btn.active {
    color: var(--accent-deep);
    background: var(--accent-tint);
    font-weight: 900;
}
body.dark-theme .bottom-nav-btn.active { color: var(--caramel-light); }
.bottom-nav-btn svg { width: 20px; height: 20px; stroke: currentColor; fill: none; stroke-width: 1.95; }
.bottom-nav-btn.pop { animation: navPop 0.25s ease; }
@keyframes navPop {
    0% { transform: scale(1); }
    50% { transform: scale(1.12); }
    100% { transform: scale(1); }
}
.bottom-cart-badge {
    position: absolute;
    top: 3px;
    right: calc(50% - 22px);
    min-width: 17px;
    height: 17px;
    padding: 0 4px;
    border-radius: 999px;
    background: #e11d48;
    color: #fff;
    font-size: 0.64rem;
    font-weight: 900;
    display: none;
    align-items: center;
    justify-content: center;
}
.bottom-cart-badge.visible { display: inline-flex; }

/* ============================================================================
   DRAWERS & BENTO CATEGORIES
   ============================================================================ */
.drawer-backdrop {
    position: fixed;
    inset: 0;
    z-index: 1050;
    background: rgba(0, 0, 0, 0.58);
    backdrop-filter: blur(5px);
    opacity: 0;
    visibility: hidden;
    transition: opacity 0.24s ease, visibility 0.24s ease;
}
.drawer-backdrop.open { opacity: 1; visibility: visible; }
.cart-drawer {
    position: fixed;
    top: 0;
    bottom: 0;
    left: 0;
    width: min(440px, 94vw);
    z-index: 1060;
    background: var(--surface-elevated);
    border-right: 1px solid var(--caramel-border);
    display: flex;
    flex-direction: column;
    transform: translateX(-100%);
    transition: transform 0.3s var(--ease-smooth);
    box-shadow: 12px 0 34px rgba(0, 0, 0, 0.28);
}
.cart-drawer.open { transform: translateX(0); }

.cats-drawer {
    position: fixed;
    top: 0;
    bottom: 0;
    right: 0;
    width: min(400px, 93vw);
    z-index: 1060;
    background: var(--surface-elevated);
    border-left: 1px solid var(--caramel-border);
    display: flex;
    flex-direction: column;
    transform: translateX(100%);
    transition: transform 0.3s var(--ease-smooth);
    box-shadow: -14px 0 40px rgba(0, 0, 0, 0.4);
}
.cats-drawer.open { transform: translateX(0); }

.drawer-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 14px 16px;
    border-bottom: 1px solid var(--caramel-border);
}
.drawer-header h3 { font-size: 1.02rem; font-weight: 900; }
.drawer-header-actions { display: flex; align-items: center; gap: 6px; }
.my-data-top-btn {
    padding: 4px 10px;
    border-radius: 999px;
    border: 1px solid var(--border-gold);
    background: var(--accent-tint);
    color: var(--accent-deep);
    font-family: 'Cairo', sans-serif;
    font-size: 0.72rem;
    font-weight: 800;
    cursor: pointer;
}
body.dark-theme .my-data-top-btn { color: var(--caramel-light); }
.my-data-top-btn.has-data { background: rgba(22, 163, 74, 0.14); color: #15803d; border-color: rgba(22, 163, 74, 0.35); }
body.dark-theme .my-data-top-btn.has-data { color: #4ade80; }
.close-drawer-btn {
    width: 34px;
    height: 34px;
    border-radius: 11px;
    border: 1px solid var(--caramel-border);
    background: var(--surface-soft);
    color: var(--caramel-text);
    font-size: 0.9rem;
    font-weight: 800;
    cursor: pointer;
    transition: background-color 0.18s ease, color 0.18s ease;
}
.close-drawer-btn:hover {
    background: rgba(225, 29, 72, 0.14);
    color: #fb7185;
}

.cats-drawer-body {
    flex: 1;
    overflow-y: auto;
    padding: 16px 14px 24px;
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 12px;
    align-content: start;
}
.cats-drawer-body .clean-cat-tile,
.cats-drawer-body .side-cat-btn,
.cats-drawer-body .category-tile,
.cats-drawer-body > button {
    position: relative;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    text-align: center;
    gap: 8px;
    padding: 15px 11px;
    min-height: 118px;
    width: 100%;
    border-radius: 20px;
    border: 1px solid var(--caramel-border);
    background: var(--surface-soft);
    color: var(--caramel-text);
    font-family: 'Cairo', sans-serif;
    font-size: 0.82rem;
    font-weight: 800;
    line-height: 1.25;
    cursor: pointer;
    box-shadow:
        inset 0 1px 0 rgba(255, 255, 255, 0.45),
        0 8px 18px -12px rgba(0, 0, 0, 0.15);
    transition: transform 0.2s var(--ease-smooth), border-color 0.2s ease, background-color 0.2s ease, box-shadow 0.2s ease;
}
body.dark-theme .cats-drawer-body .clean-cat-tile,
body.dark-theme .cats-drawer-body .side-cat-btn,
body.dark-theme .cats-drawer-body .category-tile,
body.dark-theme .cats-drawer-body > button {
    background: var(--surface-elevated);
    box-shadow:
        inset 0 1px 0 rgba(255, 255, 255, 0.06),
        0 10px 22px -12px rgba(0, 0, 0, 0.6);
}
.cats-drawer-body .clean-cat-tile:hover,
.cats-drawer-body .side-cat-btn:hover,
.cats-drawer-body .category-tile:hover,
.cats-drawer-body > button:hover {
    transform: translateY(-2px);
    border-color: var(--border-gold);
}
.cats-drawer-body .clean-cat-tile.active,
.cats-drawer-body .side-cat-btn.active,
.cats-drawer-body .category-tile.active,
.cats-drawer-body > button.active,
.cats-drawer-body > button[aria-pressed="true"] {
    background: linear-gradient(145deg, #e8c39b 0%, #b8814a 100%);
    color: #14100d;
    border-color: transparent;
    box-shadow: 0 10px 22px -8px var(--accent-glow);
}
.cats-drawer-body .clean-cat-top-row {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 8px;
    width: 100%;
}
.cats-drawer-body .clean-cat-icon-badge,
.cats-drawer-body > button > svg:first-child {
    width: 44px;
    height: 44px;
    padding: 10px;
    border-radius: 15px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    background: var(--surface-elevated);
    color: var(--accent-deep);
    border: 1px solid var(--caramel-border);
    flex-shrink: 0;
}
body.dark-theme .cats-drawer-body .clean-cat-icon-badge,
body.dark-theme .cats-drawer-body > button > svg:first-child {
    background: var(--surface-soft);
    color: var(--caramel-light);
}
.cats-drawer-body .clean-cat-tile.active .clean-cat-icon-badge,
.cats-drawer-body > button.active .clean-cat-icon-badge,
.cats-drawer-body > button.active > svg:first-child {
    background: #16120f;
    color: #f3d4b1;
    border-color: transparent;
}
.cats-drawer-body .clean-cat-icon-badge svg,
.cats-drawer-body > button > svg:first-child {
    width: 21px;
    height: 21px;
    stroke: currentColor;
    fill: none;
    stroke-width: 2;
}
.cats-drawer-body .clean-cat-label {
    font-size: 0.82rem;
    font-weight: 800;
    line-height: 1.25;
}
.cats-drawer-body .clean-cat-desc {
    font-size: 0.65rem;
    color: var(--text-muted);
    line-height: 1.2;
    display: -webkit-box;
    -webkit-line-clamp: 1;
    line-clamp: 1;
    -webkit-box-orient: vertical;
    overflow: hidden;
}
.cats-drawer-body .clean-cat-tile.active .clean-cat-desc,
.cats-drawer-body > button.active .clean-cat-desc {
    color: rgba(20, 16, 13, 0.78);
    font-weight: 700;
}

/* ============================================================================
   CART & ORDERS DRAWER CONTENT
   ============================================================================ */
.cart-tabs-bar {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 6px;
    padding: 8px 12px;
    background: var(--surface-soft);
    border-bottom: 1px solid var(--caramel-border);
}
.cart-tab-btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 5px;
    padding: 6px 6px;
    border-radius: 11px;
    border: 1px solid var(--caramel-border);
    background: var(--surface-elevated);
    color: var(--text-muted);
    font-family: 'Cairo', sans-serif;
    font-size: 0.72rem;
    font-weight: 800;
    cursor: pointer;
}
.cart-tab-btn.active {
    background: linear-gradient(135deg, #e5be96, #b8814a);
    color: #14100d;
    border-color: transparent;
}
.cart-tab-badge {
    padding: 0 5px;
    border-radius: 999px;
    background: rgba(0, 0, 0, 0.14);
    font-size: 0.65rem;
}

.cart-drawer-body {
    flex: 1;
    overflow-y: auto;
    padding: 12px;
}
.my-data-editor-panel {
    background: var(--surface-soft);
    border: 1px solid var(--border-gold);
    border-radius: 14px;
    padding: 10px;
    margin-bottom: 12px;
}
.my-data-panel-title { font-size: 0.78rem; font-weight: 900; margin-bottom: 8px; }
.checkout-customer-fields { display: flex; flex-direction: column; gap: 7px; }
.checkout-field-input {
    width: 100%;
    padding: 7px 10px;
    border-radius: 11px;
    border: 1px solid var(--caramel-border);
    background: var(--surface-elevated);
    color: var(--caramel-text);
    font-family: 'Cairo', sans-serif;
    font-size: 0.78rem;
    outline: none;
}
.checkout-location-box {
    display: flex;
    align-items: center;
    gap: 6px;
    margin-top: 4px;
}
.cart-location-btn {
    flex: 1;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
    padding: 6px 10px;
    border-radius: 11px;
    border: 1px dashed var(--caramel-accent);
    background: var(--accent-tint);
    color: var(--accent-deep);
    font-family: 'Cairo', sans-serif;
    font-size: 0.74rem;
    font-weight: 800;
    cursor: pointer;
}
body.dark-theme .cart-location-btn { color: var(--caramel-light); }
.cart-location-btn.located { border-style: solid; background: rgba(22, 163, 74, 0.14); color: #15803d; border-color: #16a34a; }
.cart-location-clear-btn {
    display: none;
    width: 28px;
    height: 28px;
    border-radius: 9px;
    border: none;
    background: rgba(225, 29, 72, 0.14);
    color: #e11d48;
    font-weight: 800;
    cursor: pointer;
}
.cart-location-clear-btn.visible { display: inline-flex; align-items: center; justify-content: center; }
.cart-location-preview {
    margin-top: 6px;
    font-size: 0.7rem;
    color: var(--text-muted);
    word-break: break-word;
}
.save-profile-panel-btn {
    margin-top: 8px;
    width: 100%;
    padding: 7px;
    border-radius: 11px;
    border: none;
    background: linear-gradient(135deg, #e5be96, #b8814a);
    color: #14100d;
    font-family: 'Cairo', sans-serif;
    font-size: 0.78rem;
    font-weight: 900;
    cursor: pointer;
}

.cart-page-header-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 8px;
}
.cart-page-title { font-size: 0.86rem; font-weight: 900; }
.cart-page-chip {
    font-size: 0.7rem;
    font-weight: 800;
    padding: 2px 8px;
    border-radius: 999px;
    background: var(--accent-tint);
    color: var(--accent-deep);
}
.cart-empty, .active-orders-empty, .received-orders-empty {
    text-align: center;
    padding: 22px 12px;
    color: var(--text-muted);
    font-size: 0.8rem;
    background: var(--surface-soft);
    border-radius: 14px;
}

.cart-item, .active-order-item {
    background: var(--surface-soft);
    border: 1px solid var(--caramel-border);
    border-radius: 14px;
    padding: 9px;
    margin-bottom: 8px;
}
.cart-item-top, .active-order-item-row {
    display: flex;
    align-items: center;
    gap: 8px;
}
.cart-item img, .active-order-item-row img {
    width: 54px;
    height: 54px;
    border-radius: 11px;
    object-fit: cover;
    flex-shrink: 0;
}
.cart-item-info, .active-order-item-meta { flex: 1; min-width: 0; }
.cart-item-title { font-size: 0.78rem; font-weight: 800; }
.cart-item-sub, .cart-item-note { font-size: 0.68rem; color: var(--text-muted); }
.cart-item-price { font-size: 0.78rem; font-weight: 900; color: var(--accent-deep); }
body.dark-theme .cart-item-price { color: var(--caramel-light); }
.qty-controls { display: flex; align-items: center; gap: 4px; }
.qty-btn {
    width: 25px;
    height: 25px;
    border-radius: 8px;
    border: 1px solid var(--caramel-border);
    background: var(--surface-elevated);
    color: var(--caramel-text);
    font-weight: 800;
    cursor: pointer;
}
.qty-val { font-size: 0.78rem; font-weight: 800; min-width: 18px; text-align: center; }
.remove-item-btn {
    width: 25px;
    height: 25px;
    border-radius: 8px;
    border: none;
    background: rgba(225, 29, 72, 0.12);
    color: #e11d48;
    font-weight: 800;
    cursor: pointer;
}
.cart-item-options { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 7px; }
.cart-option-select {
    flex: 1;
    min-width: 110px;
    padding: 5px 8px;
    border-radius: 9px;
    border: 1px solid var(--caramel-border);
    background: var(--surface-elevated);
    color: var(--caramel-text);
    font-family: 'Cairo', sans-serif;
    font-size: 0.7rem;
    font-weight: 700;
}
.cart-item-note-input {
    width: 100%;
    margin-top: 6px;
    padding: 6px 9px;
    border-radius: 9px;
    border: 1px solid var(--caramel-border);
    background: var(--surface-elevated);
    color: var(--caramel-text);
    font-family: 'Cairo', sans-serif;
    font-size: 0.72rem;
}

/* Order Accordions */
.order-accordion-card {
    background: var(--surface-soft);
    border: 1px solid var(--caramel-border);
    border-radius: 14px;
    margin-bottom: 10px;
    overflow: hidden;
}
.order-accordion-card.appending-target { border-color: #f59e0b; }
.order-number-trigger {
    width: 100%;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    padding: 10px 12px;
    background: transparent;
    border: none;
    color: var(--caramel-text);
    font-family: 'Cairo', sans-serif;
    text-align: right;
    cursor: pointer;
}
.order-id-row { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
.order-id-badge-label { font-size: 0.68rem; color: var(--text-muted); font-weight: 700; }
.order-id-code { font-size: 0.82rem; font-weight: 900; color: var(--accent-deep); }
body.dark-theme .order-id-code { color: var(--caramel-light); }
.order-id-hint { font-size: 0.65rem; color: var(--text-muted); }
.order-trigger-sub { font-size: 0.7rem; color: var(--text-muted); margin-top: 2px; }
.order-trigger-right { display: flex; align-items: center; gap: 6px; }
.active-order-status-pill {
    font-size: 0.66rem;
    font-weight: 800;
    padding: 2px 8px;
    border-radius: 999px;
    background: rgba(217, 119, 6, 0.16);
    color: #b45309;
}
.received-order-status-pill {
    font-size: 0.66rem;
    font-weight: 800;
    padding: 2px 8px;
    border-radius: 999px;
    background: rgba(22, 163, 74, 0.15);
    color: #15803d;
}
.order-chevron-icon { font-size: 1rem; transition: transform 0.2s ease; }
.order-accordion-card.is-expanded .order-chevron-icon { transform: rotate(180deg); }
.order-accordion-panel {
    display: none;
    padding: 0 12px 12px;
    border-top: 1px dashed var(--caramel-border);
}
.order-accordion-card.is-expanded .order-accordion-panel { display: block; }

.order-stage-stepper {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 8px 0;
    font-size: 0.68rem;
    font-weight: 800;
    color: var(--text-muted);
}
.order-stage-step { display: inline-flex; align-items: center; gap: 4px; }
.order-stage-step.done { color: #15803d; }
.order-stage-dot { width: 7px; height: 7px; border-radius: 50%; background: currentColor; }

.active-order-head { display: flex; align-items: center; justify-content: space-between; margin-bottom: 6px; }
.active-order-date { font-size: 0.72rem; font-weight: 800; color: var(--text-muted); }
.active-order-items { display: flex; flex-direction: column; gap: 6px; }
.order-copy-id-btn {
    border: 1px solid var(--caramel-border);
    background: var(--surface-elevated);
    color: var(--caramel-text);
    border-radius: 8px;
    padding: 2px 8px;
    font-family: 'Cairo', sans-serif;
    font-size: 0.68rem;
    font-weight: 800;
    cursor: pointer;
}
.active-order-total-line {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 8px 0;
    font-size: 0.8rem;
}
.active-order-actions {
    display: grid;
    grid-template-columns: repeat(2, 1fr);
    gap: 6px;
}
.order-add-more-btn, .order-send-update-btn, .order-received-btn, .order-cancel-btn {
    padding: 6px 8px;
    border-radius: 10px;
    border: none;
    font-family: 'Cairo', sans-serif;
    font-size: 0.7rem;
    font-weight: 800;
    cursor: pointer;
}
.order-add-more-btn { background: var(--accent-tint); color: var(--accent-deep); border: 1px solid var(--border-gold); }
.order-send-update-btn { background: rgba(22, 163, 74, 0.14); color: #15803d; }
.order-received-btn { background: #16a34a; color: #fff; }
.order-cancel-btn { background: rgba(225, 29, 72, 0.12); color: #e11d48; }

.received-order-item-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    padding: 6px 0;
    border-bottom: 1px solid var(--caramel-border);
}
.received-order-item-title { font-size: 0.76rem; font-weight: 800; }
.received-order-item-sub { font-size: 0.68rem; color: var(--text-muted); }
.received-reorder-btn {
    border: 1px solid var(--border-gold);
    background: var(--accent-tint);
    color: var(--accent-deep);
    border-radius: 8px;
    padding: 3px 8px;
    font-family: 'Cairo', sans-serif;
    font-size: 0.68rem;
    font-weight: 800;
    cursor: pointer;
}
.received-clear-btn {
    width: 100%;
    margin-top: 8px;
    padding: 7px;
    border-radius: 11px;
    border: none;
    background: rgba(225, 29, 72, 0.12);
    color: #e11d48;
    font-family: 'Cairo', sans-serif;
    font-size: 0.74rem;
    font-weight: 800;
    cursor: pointer;
}

/* Cart Footer */
.cart-footer {
    padding: 10px 12px 12px;
    border-top: 1px solid var(--caramel-border);
    background: var(--surface-soft);
}
.cart-summary-meta {
    display: flex;
    align-items: center;
    justify-content: space-between;
    font-size: 0.72rem;
    color: var(--text-muted);
    margin-bottom: 6px;
}
.cart-total-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    font-size: 0.92rem;
    font-weight: 900;
    margin-bottom: 8px;
}
.cart-checkout-actions { display: flex; flex-direction: column; gap: 6px; }
.whatsapp-checkout-btn {
    position: relative;
    overflow: hidden;
    width: 100%;
    padding: 10px 12px;
    border-radius: var(--btn-radius-modern);
    border: none;
    background: linear-gradient(135deg, #16a34a, #15803d);
    color: #fff;
    font-family: 'Cairo', sans-serif;
    font-size: 0.82rem;
    font-weight: 900;
    cursor: pointer;
}
.copy-order-summary-btn {
    width: 100%;
    padding: 8px 12px;
    border-radius: 11px;
    border: 1px solid var(--border-gold);
    background: var(--accent-tint);
    color: var(--accent-deep);
    font-family: 'Cairo', sans-serif;
    font-size: 0.76rem;
    font-weight: 800;
    cursor: pointer;
}
body.dark-theme .copy-order-summary-btn { color: var(--caramel-light); }
.cart-secondary-actions { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; }
.clear-cart-btn, .cart-direct-wa-btn {
    padding: 7px 8px;
    border-radius: 11px;
    border: 1px solid var(--caramel-border);
    background: var(--surface-elevated);
    color: var(--caramel-text);
    font-family: 'Cairo', sans-serif;
    font-size: 0.72rem;
    font-weight: 800;
    cursor: pointer;
    text-align: center;
    text-decoration: none;
}
.orders-tab-quick-actions { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; }
.orders-tab-action-btn {
    padding: 8px;
    border-radius: 11px;
    border: 1px solid var(--caramel-border);
    background: var(--surface-elevated);
    color: var(--caramel-text);
    font-family: 'Cairo', sans-serif;
    font-size: 0.74rem;
    font-weight: 800;
    cursor: pointer;
}
.orders-tab-action-btn.primary {
    background: linear-gradient(135deg, #e5be96, #b8814a);
    color: #14100d;
    border-color: transparent;
}

/* ============================================================================
   PRODUCT PREVIEW MODAL & VISUAL RELATED GALLERY (CONSOLIDATED)
   ============================================================================ */
.image-modal {
    position: fixed;
    inset: 0;
    z-index: 1100;
    background: rgba(0, 0, 0, 0.7);
    backdrop-filter: blur(6px);
    display: none;
    align-items: center;
    justify-content: center;
    padding: 10px;
    overflow-y: auto;
}
.image-modal.open { display: flex; }

.product-preview-card {
    position: relative;
    width: min(460px, calc(100vw - 20px));
    max-width: 100%;
    max-height: 92vh;
    overflow-x: hidden;
    overflow-y: auto;
    background: var(--surface-elevated);
    color: var(--caramel-text);
    border-radius: 24px;
    border: 1px solid var(--border-gold);
    box-shadow: 0 24px 54px -14px rgba(0, 0, 0, 0.5);
    animation: modalPopIn 0.22s var(--ease-smooth);
}
.close-modal-btn {
    position: absolute;
    top: 10px;
    left: 10px;
    z-index: 10;
    width: 32px;
    height: 32px;
    border-radius: 11px;
    border: 1px solid rgba(255, 255, 255, 0.18);
    background: rgba(17, 15, 13, 0.78);
    backdrop-filter: blur(8px);
    -webkit-backdrop-filter: blur(8px);
    color: #fff;
    font-size: 0.92rem;
    font-weight: 800;
    cursor: pointer;
    transition: transform 0.16s ease, background-color 0.16s ease;
}
.close-modal-btn:hover {
    transform: scale(1.06);
    background: rgba(225, 29, 72, 0.85);
}

.preview-top-media {
    position: relative;
    width: 100%;
    max-width: 100%;
    background: var(--surface-soft);
    display: flex;
    align-items: center;
    justify-content: center;
    min-height: 240px;
    max-height: 320px;
    overflow: hidden;
}
.preview-top-media img {
    width: 100%;
    max-width: 100%;
    height: auto;
    max-height: 300px;
    object-fit: contain;
    display: block;
}
.preview-nav-btn {
    position: absolute;
    top: 50%;
    transform: translateY(-50%);
    width: 30px;
    height: 30px;
    border-radius: 10px;
    border: none;
    background: rgba(17, 15, 13, 0.68);
    color: #fff;
    font-size: 1.1rem;
    cursor: pointer;
}
.preview-nav-btn.prev { right: 8px; }
.preview-nav-btn.next { left: 8px; }
.preview-thumbs-row {
    display: flex;
    gap: 6px;
    padding: 8px 12px 0;
    overflow-x: auto;
}
.preview-thumb-btn {
    width: 44px;
    height: 44px;
    border-radius: 10px;
    border: 2px solid transparent;
    overflow: hidden;
    padding: 0;
    background: var(--surface-soft);
    cursor: pointer;
    flex-shrink: 0;
}
.preview-thumb-btn.active { border-color: var(--caramel-accent); }
.preview-thumb-btn img { width: 100%; height: 100%; object-fit: cover; display: block; }

.preview-body {
    width: 100%;
    max-width: 100%;
    overflow-x: hidden;
    padding: 12px 14px 16px;
}
.preview-meta-chips {
    display: flex;
    align-items: center;
    justify-content: space-between;
    flex-wrap: wrap;
    gap: 6px;
    margin-bottom: 8px;
}
.preview-chips-left {
    display: flex;
    gap: 6px;
    align-items: center;
    flex-wrap: wrap;
}
.preview-chip {
    font-size: 0.7rem;
    font-weight: 800;
    padding: 3px 9px;
    border-radius: 999px;
    background: var(--accent-tint);
    color: var(--accent-deep);
}
body.dark-theme .preview-chip { color: var(--caramel-light); }
.preview-merchant-btn {
    font-family: 'Cairo', sans-serif;
    font-size: 0.7rem;
    font-weight: 800;
    padding: 3px 10px;
    border-radius: 999px;
    border: 1px solid var(--border-gold);
    background: var(--espresso);
    color: #f8e4c8;
    cursor: pointer;
}
.preview-merchant-rating {
    margin-right: 4px;
    color: #fbbf24;
    font-weight: 900;
}
.preview-copy-link-btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 5px;
    height: 26px;
    padding: 0 10px;
    border-radius: 999px;
    border: 1px solid var(--border-gold);
    background: var(--surface-soft);
    color: var(--caramel-text);
    font-family: 'Cairo', sans-serif;
    font-size: 0.7rem;
    font-weight: 800;
    line-height: 1;
    white-space: nowrap;
    cursor: pointer;
    flex-shrink: 0;
    transition: transform 0.16s var(--ease-smooth), background-color 0.18s ease, border-color 0.18s ease, color 0.18s ease;
}
.preview-copy-link-btn:hover {
    transform: translateY(-1px);
    background: var(--accent-tint);
    border-color: var(--caramel-accent);
    color: var(--accent-deep);
}
body.dark-theme .preview-copy-link-btn:hover { color: var(--caramel-light); }
.preview-copy-link-btn:active { transform: scale(0.96); }
.preview-copy-link-btn svg,
.preview-copy-link-btn img {
    width: 13px;
    height: 13px;
    flex-shrink: 0;
    stroke: currentColor;
    fill: none;
    stroke-width: 2.15;
    stroke-linecap: round;
    stroke-linejoin: round;
    background: transparent;
}
.preview-copy-link-btn.copied {
    background: rgba(22, 163, 74, 0.14);
    border-color: rgba(22, 163, 74, 0.45);
    color: #15803d;
}
body.dark-theme .preview-copy-link-btn.copied { color: #4ade80; }

.preview-title {
    font-size: 1rem;
    font-weight: 900;
    margin-bottom: 4px;
    overflow-wrap: anywhere;
    word-break: break-word;
}
.preview-price-line { display: flex; align-items: baseline; gap: 8px; margin-bottom: 8px; }
.preview-main-price { font-size: 1.05rem; font-weight: 900; color: var(--accent-deep); }
body.dark-theme .preview-main-price { color: var(--caramel-light); }
.preview-main-price span { font-size: 0.72rem; }
.preview-sub-price { font-size: 0.74rem; color: var(--text-muted); }
.preview-story-text {
    font-size: 0.8rem;
    color: var(--caramel-text);
    margin-bottom: 6px;
    overflow-wrap: anywhere;
    word-break: break-word;
}
.preview-hook-note {
    font-size: 0.74rem;
    color: var(--text-muted);
    margin-bottom: 10px;
    overflow-wrap: anywhere;
    word-break: break-word;
}

/* Visual-Only Related Products Gallery */
.preview-related-section {
    width: 100%;
    max-width: 100%;
    overflow: hidden;
    margin: 12px 0 14px;
    padding-top: 10px;
    border-top: 1px dashed var(--caramel-border);
}
.preview-related-title-heading {
    font-size: 0.76rem;
    font-weight: 800;
    color: var(--text-muted);
    margin-bottom: 8px;
}
.preview-related-list {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 8px;
    width: 100%;
}
.preview-related-chip {
    position: relative;
    display: block;
    width: 100%;
    min-width: 0;
    max-width: 100%;
    aspect-ratio: 1 / 1;
    padding: 0;
    border-radius: 14px;
    border: 1px solid var(--caramel-border);
    background: var(--surface-soft);
    overflow: hidden;
    cursor: pointer;
    box-shadow: 0 4px 12px -6px rgba(0, 0, 0, 0.16);
    transition: transform 0.2s var(--ease-smooth), border-color 0.2s ease, box-shadow 0.2s ease;
}
.preview-related-chip:hover {
    transform: translateY(-2px);
    border-color: var(--caramel-accent);
    box-shadow: 0 8px 18px -6px var(--accent-glow);
}
.preview-related-chip:active {
    transform: scale(0.96);
}
.preview-related-chip img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    display: block;
    transition: transform 0.3s var(--ease-smooth);
}
.preview-related-chip:hover img {
    transform: scale(1.06);
}
.preview-related-price-badge {
    position: absolute;
    bottom: 5px;
    right: 5px;
    left: auto;
    max-width: calc(100% - 10px);
    padding: 2px 7px;
    border-radius: 999px;
    background: rgba(17, 15, 13, 0.84);
    backdrop-filter: blur(6px);
    -webkit-backdrop-filter: blur(6px);
    border: 1px solid rgba(232, 195, 155, 0.35);
    color: #fff6ea;
    font-family: 'Cairo', sans-serif;
    font-size: 0.66rem;
    font-weight: 900;
    line-height: 1.25;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    pointer-events: none;
}
.preview-related-meta,
.preview-related-title {
    display: none;
}

/* Preview Action Buttons */
.preview-actions-row {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 10px;
    width: 100%;
    margin-top: 6px;
    align-items: stretch;
}
.preview-actions-row .preview-add-btn,
.preview-actions-row .preview-wa-btn {
    position: relative;
    height: 46px;
    min-height: 46px;
    max-height: 48px;
    padding: 0 14px;
    border-radius: var(--btn-radius-modern);
    font-family: 'Cairo', sans-serif;
    font-size: 0.8rem;
    font-weight: 900;
    line-height: 1.2;
    letter-spacing: 0.1px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 7px;
    white-space: nowrap;
    overflow: hidden;
    cursor: pointer;
    border: none;
    transition: transform 0.18s var(--ease-smooth), box-shadow 0.2s ease, filter 0.18s ease;
}
.preview-actions-row .preview-add-btn {
    background: linear-gradient(135deg, #ebd0b0 0%, #c89666 55%, #a8713e 100%);
    color: #16110d;
    border: 1px solid rgba(135, 85, 38, 0.28);
    box-shadow: 0 8px 18px -6px rgba(184, 129, 74, 0.45);
}
body.dark-theme .preview-actions-row .preview-add-btn {
    background: linear-gradient(135deg, #ecc9a2 0%, #c89666 60%, #9e6d40 100%);
    color: #14100d;
    border-color: rgba(232, 195, 155, 0.35);
    box-shadow: 0 10px 22px -8px rgba(0, 0, 0, 0.55);
}
.preview-actions-row .preview-add-btn:hover {
    transform: translateY(-1.5px);
    filter: brightness(1.03);
    box-shadow: 0 12px 22px -6px rgba(184, 129, 74, 0.55);
}
.preview-actions-row .preview-wa-btn {
    background: linear-gradient(135deg, #22c55e 0%, #16a34a 60%, #15803d 100%);
    color: #ffffff;
    border: 1px solid rgba(255, 255, 255, 0.18);
    box-shadow: 0 8px 18px -6px rgba(22, 163, 74, 0.48);
    text-decoration: none;
}
.preview-actions-row .preview-wa-btn:hover {
    transform: translateY(-1.5px);
    filter: brightness(1.04);
    box-shadow: 0 12px 22px -6px rgba(22, 163, 74, 0.58);
}
.preview-actions-row .preview-add-btn:active,
.preview-actions-row .preview-wa-btn:active {
    transform: scale(0.97);
}
.preview-actions-row .preview-add-btn svg,
.preview-actions-row .preview-add-btn img,
.preview-actions-row .preview-wa-btn svg,
.preview-actions-row .preview-wa-btn img {
    width: 17px;
    height: 17px;
    flex-shrink: 0;
    object-fit: contain;
    display: inline-block;
    background: transparent;
    color: currentColor;
}

@media (max-width: 420px) {
    .preview-related-list { gap: 6px; }
    .preview-actions-row { gap: 8px; }
    .preview-actions-row .preview-add-btn,
    .preview-actions-row .preview-wa-btn {
        font-size: 0.74rem;
        padding: 0 8px;
        gap: 5px;
    }
}
@media (max-width: 380px) {
    .preview-actions-row {
        grid-template-columns: 1fr;
    }
    .preview-actions-row .preview-add-btn,
    .preview-actions-row .preview-wa-btn {
        height: 44px;
        min-height: 44px;
    }
}

/* ============================================================================
   OPTION, SERVICE & CONFIRM MODALS
   ============================================================================ */
.option-modal-card {
    position: relative;
    width: min(420px, 100%);
    max-height: 90vh;
    overflow-y: auto;
    background: var(--surface-elevated);
    color: var(--caramel-text);
    border-radius: 24px;
    padding: 16px;
    border: 1px solid var(--border-gold);
    box-shadow: 0 24px 54px -14px rgba(0, 0, 0, 0.5);
    animation: modalPopIn 0.22s var(--ease-smooth);
}
.option-modal-header { display: flex; align-items: center; gap: 10px; margin-bottom: 10px; }
.option-modal-img { width: 58px; height: 58px; border-radius: 12px; object-fit: cover; }
.option-modal-title { font-size: 0.92rem; font-weight: 900; }
.option-modal-price { font-size: 0.88rem; font-weight: 900; color: var(--accent-deep); }
body.dark-theme .option-modal-price { color: var(--caramel-light); }
.option-modal-price span { font-size: 0.7rem; }
.option-group { margin-top: 10px; }
.option-group-label { display: block; font-size: 0.78rem; font-weight: 800; margin-bottom: 6px; }
.option-pills-row { display: flex; flex-wrap: wrap; gap: 6px; }
.option-pill-btn {
    padding: 5px 12px;
    border-radius: 11px;
    border: 1px solid var(--caramel-border);
    background: var(--surface-soft);
    color: var(--caramel-text);
    font-family: 'Cairo', sans-serif;
    font-size: 0.74rem;
    font-weight: 800;
    cursor: pointer;
}
.option-pill-btn.selected {
    background: linear-gradient(135deg, #e5be96, #b8814a);
    color: #14100d;
    border-color: transparent;
}
.option-qty-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-top: 12px;
    padding: 8px 10px;
    border-radius: 12px;
    background: var(--surface-soft);
}
.option-qty-controls { display: flex; align-items: center; gap: 10px; }
.option-qty-btn {
    width: 28px;
    height: 28px;
    border-radius: 9px;
    border: 1px solid var(--caramel-border);
    background: var(--surface-elevated);
    color: var(--caramel-text);
    font-size: 1rem;
    font-weight: 800;
    cursor: pointer;
}
.option-qty-val { font-size: 0.9rem; font-weight: 900; min-width: 20px; text-align: center; }
.option-note-input {
    width: 100%;
    padding: 8px 10px;
    border-radius: 11px;
    border: 1px solid var(--caramel-border);
    background: var(--surface-soft);
    color: var(--caramel-text);
    font-family: 'Cairo', sans-serif;
    font-size: 0.78rem;
}
.option-confirm-btn {
    width: 100%;
    margin-top: 14px;
    padding: 10px;
    border-radius: var(--btn-radius-modern);
    border: none;
    background: linear-gradient(135deg, #e5be96, #b8814a);
    color: #14100d;
    font-family: 'Cairo', sans-serif;
    font-size: 0.86rem;
    font-weight: 900;
    cursor: pointer;
}

.service-info-modal-card, .confirm-modal-card {
    position: relative;
    width: min(380px, 100%);
    background: var(--surface-elevated);
    color: var(--caramel-text);
    border-radius: 24px;
    padding: 16px;
    border: 1px solid var(--border-gold);
    box-shadow: 0 24px 54px -14px rgba(0, 0, 0, 0.5);
    animation: modalPopIn 0.22s var(--ease-smooth);
}
.service-info-modal-title, .confirm-modal-title { font-size: 0.94rem; font-weight: 900; margin-bottom: 10px; }
.service-info-item {
    padding: 8px 10px;
    border-radius: 11px;
    background: var(--surface-soft);
    font-size: 0.8rem;
    margin-bottom: 6px;
}
.confirm-modal-message { font-size: 0.82rem; color: var(--text-muted); margin-bottom: 14px; }
.confirm-modal-actions { display: flex; gap: 8px; justify-content: flex-end; }
.confirm-cancel-btn {
    padding: 7px 14px;
    border-radius: 11px;
    border: 1px solid var(--caramel-border);
    background: var(--surface-soft);
    color: var(--caramel-text);
    font-family: 'Cairo', sans-serif;
    font-size: 0.78rem;
    font-weight: 800;
    cursor: pointer;
}
.confirm-ok-btn {
    padding: 7px 16px;
    border-radius: 11px;
    border: none;
    background: linear-gradient(135deg, #e5be96, #b8814a);
    color: #14100d;
    font-family: 'Cairo', sans-serif;
    font-size: 0.78rem;
    font-weight: 900;
    cursor: pointer;
}

/* Toast */
.caramel-toast {
    position: fixed;
    left: 50%;
    bottom: calc(72px + env(safe-area-inset-bottom, 0px));
    transform: translateX(-50%) translateY(14px);
    z-index: 1300;
    background: rgba(17, 15, 13, 0.94);
    backdrop-filter: blur(8px);
    border: 1px solid rgba(232, 195, 155, 0.26);
    color: #fff;
    padding: 8px 16px;
    border-radius: 999px;
    font-size: 0.78rem;
    font-weight: 800;
    opacity: 0;
    pointer-events: none;
    transition: opacity 0.2s ease, transform 0.2s ease;
    max-width: 90vw;
    text-align: center;
}
.caramel-toast.show { opacity: 1; transform: translateX(-50%) translateY(0); }

/* ============================================================================
   MERCHANT HUB & BECOME A MERCHANT MODAL
   ============================================================================ */
@keyframes merchantPulseBeat {
    0% {
        transform: scale(1);
        box-shadow: 0 0 0 0 rgba(200, 150, 102, 0.45);
    }
    50% {
        transform: scale(1.03);
        box-shadow: 0 0 0 6px rgba(200, 150, 102, 0);
    }
    100% {
        transform: scale(1);
        box-shadow: 0 0 0 0 rgba(200, 150, 102, 0);
    }
}

.merchant-pulse-btn {
    font-family: 'Cairo', sans-serif;
    cursor: pointer;
    background: linear-gradient(135deg, #f0cfa8, #c89666);
    color: #16120f !important;
    border: 1px solid var(--caramel-dark) !important;
    font-weight: 900;
    animation: merchantPulseBeat 2.2s ease-in-out infinite;
    transition: transform 0.16s ease;
}
.merchant-pulse-btn:hover,
.merchant-pulse-btn:active {
    animation-play-state: paused;
    transform: scale(0.97);
}

.merchant-signup-card { width: min(410px, 100%); }
.merchant-signup-subtitle { font-size: 0.76rem; color: var(--text-muted); margin-bottom: 6px; }
.merchant-signup-form .option-group { margin-top: 10px; }
.merchant-wa-submit-btn {
    background: linear-gradient(135deg, #16a34a, #15803d);
    color: #ffffff;
}

.merchant-hub-card { width: min(500px, 100%); padding: 16px; }
.merchant-hub-header { padding-left: 34px; margin-bottom: 10px; }
.merchant-hub-tabs {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 6px;
    background: var(--surface-soft);
    padding: 5px;
    border-radius: 13px;
    border: 1px solid var(--caramel-border);
    margin-bottom: 12px;
}
.merchant-hub-tab {
    padding: 7px 6px;
    border-radius: 10px;
    border: none;
    background: transparent;
    color: var(--text-muted);
    font-family: 'Cairo', sans-serif;
    font-size: 0.74rem;
    font-weight: 800;
    cursor: pointer;
    transition: background-color 0.18s ease, color 0.18s ease;
}
.merchant-hub-tab.active {
    background: var(--surface-elevated);
    color: var(--accent-deep);
    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.06);
}
body.dark-theme .merchant-hub-tab.active { color: var(--caramel-light); }
.merchant-cat-filter-row {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    margin-bottom: 10px;
}
.merchant-cat-pill {
    padding: 5px 10px;
    border-radius: 10px;
    border: 1px solid var(--caramel-border);
    background: var(--surface-soft);
    color: var(--caramel-text);
    font-family: 'Cairo', sans-serif;
    font-size: 0.69rem;
    font-weight: 800;
    cursor: pointer;
}
.merchant-cat-pill.active {
    background: linear-gradient(135deg, #e5be96, #b8814a);
    color: #14100d;
    border-color: transparent;
}
.merchant-policy-box {
    background: var(--surface-soft);
    border: 1px solid var(--caramel-border);
    border-radius: 14px;
    padding: 12px;
    font-size: 0.78rem;
}
.merchant-policy-heading {
    font-size: 0.88rem;
    font-weight: 900;
    color: var(--accent-deep);
    margin-bottom: 8px;
}
body.dark-theme .merchant-policy-heading { color: var(--caramel-light); }
.merchant-policy-list {
    list-style: none;
    display: flex;
    flex-direction: column;
    gap: 7px;
}
.merchant-policy-list li {
    background: var(--surface-elevated);
    border: 1px solid var(--caramel-border);
    border-radius: 11px;
    padding: 8px 10px;
    line-height: 1.45;
}
.merchant-policy-note {
    margin-top: 8px;
    padding: 8px 10px;
    border-radius: 11px;
    background: var(--accent-tint);
    border: 1px dashed var(--border-gold);
    font-size: 0.73rem;
    font-weight: 700;
    color: var(--caramel-text);
}
.merchant-calc-grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 8px;
}
@media (max-width: 420px) {
    .merchant-calc-grid { grid-template-columns: 1fr; }
}
.merchant-calc-summary {
    margin-top: 12px;
    background: var(--surface-soft);
    border: 1px solid var(--caramel-border);
    border-radius: 14px;
    padding: 10px 12px;
    display: flex;
    flex-direction: column;
    gap: 7px;
    font-size: 0.78rem;
}
.merchant-calc-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
}
.merchant-calc-row.net-profit-row {
    padding-top: 7px;
    border-top: 1px dashed var(--border-gold);
    font-size: 0.88rem;
    font-weight: 900;
    color: #15803d;
}
body.dark-theme .merchant-calc-row.net-profit-row { color: #4ade80; }
.merchant-calc-actions {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    margin-top: 10px;
}
.merchant-preset-btn {
    flex: 1;
    min-width: 140px;
    padding: 8px 10px;
    border-radius: 11px;
    border: 1px solid var(--border-gold);
    background: var(--accent-tint);
    color: var(--accent-deep);
    font-family: 'Cairo', sans-serif;
    font-size: 0.74rem;
    font-weight: 800;
    cursor: pointer;
}
body.dark-theme .merchant-preset-btn { color: var(--caramel-light); }
.merchant-preset-btn.secondary {
    background: var(--surface-soft);
    border-color: var(--caramel-border);
    color: var(--caramel-text);
}
.merchant-steps-card {
    background: var(--surface-soft);
    border: 1px solid var(--caramel-border);
    border-radius: 13px;
    padding: 10px 12px;
    margin-bottom: 10px;
    font-size: 0.76rem;
}
.merchant-steps-title {
    font-weight: 900;
    margin-bottom: 6px;
    color: var(--accent-deep);
}
body.dark-theme .merchant-steps-title { color: var(--caramel-light); }
.merchant-steps-list {
    padding-right: 16px;
    display: flex;
    flex-direction: column;
    gap: 4px;
}
.merchant-contact-note {
    margin-top: 8px;
    padding-top: 6px;
    border-top: 1px dashed var(--caramel-border);
    font-size: 0.74rem;
    font-weight: 800;
}

/* ============================================================================
   MERCHANT STOREFRONT BANNER
   ============================================================================ */
#activeMerchantBanner {
    --merchant-accent: #c89666;
    position: relative;
    overflow: hidden;
    display: none;
    margin: 10px 0 14px;
    padding: 18px;
    border-radius: var(--card-radius-lg);
    background: linear-gradient(145deg, var(--surface-elevated) 0%, var(--surface-soft) 100%);
    border: 1px solid var(--border-gold);
    box-shadow: var(--caramel-shadow);
    transition: transform 0.2s ease, border-color 0.2s ease;
}
#activeMerchantBanner.visible {
    display: block;
    animation: bannerReveal 0.22s ease;
}
@keyframes bannerReveal {
    from { opacity: 0; transform: translateY(-4px); }
    to { opacity: 1; transform: translateY(0); }
}
#activeMerchantBanner::after {
    content: "";
    position: absolute;
    inset: 0;
    background-image: var(--merchant-logo, none);
    background-position: left center;
    background-repeat: no-repeat;
    background-size: 165px auto;
    opacity: 0.07;
    pointer-events: none;
    z-index: 0;
}
#activeMerchantBanner > * {
    position: relative;
    z-index: 1;
}

.merchant-banner-top {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 14px;
    flex-wrap: wrap;
}
.merchant-banner-identity {
    display: flex;
    align-items: flex-start;
    gap: 12px;
    flex: 1 1 260px;
    min-width: 0;
}
.merchant-banner-eyebrow {
    font-size: 0.72rem;
    font-weight: 800;
    color: var(--accent-deep);
    margin-bottom: 2px;
}
body.dark-theme .merchant-banner-eyebrow { color: var(--caramel-light); }

#merchantAvatarInitial,
.merchant-avatar,
.merchant-avatar-badge {
    width: 56px;
    height: 56px;
    min-width: 56px;
    border-radius: 16px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    overflow: hidden;
    background: linear-gradient(145deg, var(--merchant-accent), #8b5a2b);
    color: #fff;
    font-weight: 800;
    font-size: 1.3rem;
    border: 2px solid var(--surface-elevated);
    box-shadow: 0 6px 14px rgba(0, 0, 0, 0.16);
    flex-shrink: 0;
}
#merchantAvatarInitial img,
.merchant-avatar img,
.merchant-avatar-badge img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    display: block;
}
.merchant-avatar-badge .merchant-logo-fallback-char { font-size: 1.2rem; }

#merchantBannerName {
    margin: 0;
    font-size: 1.15rem;
    font-weight: 800;
    line-height: 1.3;
    color: var(--caramel-text);
}
#merchantBannerCount {
    font-size: 0.8rem;
    font-weight: 600;
    color: var(--text-muted);
    margin-top: 2px;
}
.merchant-title-row {
    display: flex;
    align-items: center;
    gap: 8px;
    flex-wrap: wrap;
}
.merchant-store-badge {
    display: inline-flex;
    align-items: center;
    padding: 2px 10px;
    border-radius: 999px;
    font-size: 0.68rem;
    font-weight: 800;
    background: var(--accent-tint);
    color: var(--accent-deep);
    border: 1px solid var(--border-gold);
}
body.dark-theme .merchant-store-badge { color: var(--caramel-light); }
.merchant-rating-badge {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    padding: 2px 9px;
    border-radius: 999px;
    font-size: 0.7rem;
    font-weight: 800;
    background: rgba(245, 158, 11, 0.14);
    color: #b45309;
    border: 1px solid rgba(245, 158, 11, 0.35);
    line-height: 1.3;
    white-space: nowrap;
}
body.dark-theme .merchant-rating-badge {
    background: rgba(251, 191, 36, 0.14);
    color: #fbbf24;
    border-color: rgba(251, 191, 36, 0.32);
}
.merchant-rating-star {
    color: #f59e0b;
    font-size: 0.78rem;
    line-height: 1;
}
.merchant-rating-count {
    opacity: 0.85;
    font-size: 0.66rem;
    font-weight: 700;
}
.merchant-store-bio {
    font-size: 0.78rem;
    color: var(--text-muted);
    margin-top: 4px;
    line-height: 1.45;
}
.merchant-store-stats {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 7px;
    margin-top: 11px;
}
.merchant-stat-chip {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    padding: 4px 10px;
    border-radius: 999px;
    font-size: 0.71rem;
    font-weight: 700;
    background: var(--surface-elevated);
    border: 1px solid var(--caramel-border);
    color: var(--caramel-text);
}

.merchant-banner-actions,
.merchant-actions {
    display: flex;
    align-items: center;
    gap: 8px;
    flex-wrap: wrap;
}
.merchant-share-btn,
.merchant-back-btn {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 8px 13px;
    border-radius: 12px;
    font-family: 'Cairo', sans-serif;
    font-size: 0.8rem;
    font-weight: 700;
    cursor: pointer;
    text-decoration: none;
    transition: transform 0.16s ease, background-color 0.18s ease;
    border: 1px solid var(--caramel-border);
}
.merchant-share-btn {
    background: var(--surface-soft);
    color: var(--caramel-text);
}
.merchant-share-btn:hover,
.merchant-back-btn:hover { transform: translateY(-1px); }
.merchant-back-btn {
    background: var(--espresso);
    color: #fff8f0;
    border-color: transparent;
}

#merchantInnerCatsWrap {
    display: flex;
    align-items: center;
    gap: 8px;
    margin-top: 12px;
    padding-top: 10px;
    padding-bottom: 2px;
    border-top: 1px dashed var(--caramel-border);
    overflow-x: auto;
    scrollbar-width: none;
    -webkit-overflow-scrolling: touch;
}
#merchantInnerCatsWrap::-webkit-scrollbar { display: none; }
.merchant-inner-cat-btn {
    flex: 0 0 auto;
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 6px 12px;
    border-radius: 999px;
    border: 1px solid var(--caramel-border);
    background: var(--surface-soft);
    color: var(--caramel-text);
    font-family: 'Cairo', sans-serif;
    font-size: 0.78rem;
    font-weight: 700;
    cursor: pointer;
    white-space: nowrap;
}
.merchant-inner-cat-btn.active {
    background: var(--merchant-accent);
    color: #15110e;
    border-color: var(--merchant-accent);
}
.merchant-inner-cat-count {
    font-size: 0.7rem;
    padding: 1px 6px;
    border-radius: 999px;
    background: rgba(0, 0, 0, 0.08);
}

@media (max-width: 600px) {
    #activeMerchantBanner {
        padding: 13px;
        border-radius: 16px;
    }
    #merchantAvatarInitial,
    .merchant-avatar,
    .merchant-avatar-badge {
        width: 48px;
        height: 48px;
        min-width: 48px;
        border-radius: 14px;
        font-size: 1.15rem;
    }
    .merchant-banner-actions,
    .merchant-actions {
        width: 100%;
    }
    .merchant-share-btn,
    .merchant-back-btn {
        flex: 1 1 auto;
        justify-content: center;
        padding: 8px 10px;
        font-size: 0.78rem;
    }
}

/* ============================================================================
   ACCESSIBILITY & REDUCED MOTION SAFEGUARDS
   ============================================================================ */
@media (prefers-reduced-motion: reduce) {
    *, *::before, *::after {
        animation-duration: 0.01ms !important;
        animation-iteration-count: 1 !important;
        transition-duration: 0.01ms !important;
        scroll-behavior: auto !important;
    }
}

@keyframes modalPopIn {
    from {
        opacity: 0;
        transform: translateY(10px) scale(0.98);
    }
    to {
        opacity: 1;
        transform: translateY(0) scale(1);
    }
}

button:active:not(:disabled),
.icon-circle-btn:active,
.quick-tab-item:active,
.price-chip-btn:active,
.service-action-btn:active,
.feed-pill-btn:active,
.whatsapp-checkout-btn:active,
.preview-add-btn:active,
.preview-wa-btn:active,
.option-confirm-btn:active {
    transform: scale(0.96);
}
```[span_10](start_span)[span_10](end_span)

---

لو حبيت ننتقل للخطوة التالية ونضيف زر **تقييم الطلب بعد الاستلام** داخل تبويب **«المستلمة»** في السلة (والذي يحدّث تقييم التاجر محليًا ويرسل التقييم عبر الـ Apps Script / Sheets أو واتساب)، فقط قولي وأنا أعملها لك كاملة على ملفاتك (`03b-pricing-cart-orders.js` و`04-modals-merchant-init.js` و`style.css`).
