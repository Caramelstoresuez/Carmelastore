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
        #headerInstallBtn.caramel-install-ready {
            display: inline-flex !important;
            visibility: visible !important;
            opacity: 1 !important;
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
    try {
        if (typeof window !== "undefined" && typeof window[fnName] === "function") {
            return window[fnName](...args);
        }
    } catch (_) {}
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
const CARAMEL_ACTIVE_BUILD_VER = (typeof CARAMEL_BRAND_CONFIG !== "undefined" && CARAMEL_BRAND_CONFIG.versionTag)
    ? CARAMEL_BRAND_CONFIG.versionTag
    : "v20261208-01";
const CARAMEL_APPLIED_VER_KEY = "caramel_applied_build_version_v1";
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

function hasPendingAppUpdate() {
    if (typeof pendingUpdateAvailable !== "undefined" && pendingUpdateAvailable) return true;
    if (typeof window !== "undefined" && window.pendingUpdateAvailable) return true;
    try {
        const savedVer = localStorage.getItem(CARAMEL_APPLIED_VER_KEY) || "";
        if (isCaramelStandaloneApp() && savedVer && savedVer !== CARAMEL_ACTIVE_BUILD_VER) {
            return true;
        }
    } catch (_) {}
    return false;
}

function notifyCaramelInstallMessage(msg) {
    if (typeof window !== "undefined" && typeof window.showCaramelToast === "function") {
        window.showCaramelToast(msg);
        return;
    }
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
    injectMerchantHubStyles();
    const btn = document.getElementById("headerInstallBtn");
    if (!btn) return;

    const standalone = isCaramelStandaloneApp();
    const installedFlag = hasCaramelInstallFlag();
    const needsUpdate = hasPendingAppUpdate();

    if (needsUpdate) {
        btn.textContent = "تحديث";
        btn.classList.remove("is-app-installed");
        btn.classList.add("visible", "caramel-install-ready");
        btn.style.display = "inline-flex";
        btn.removeAttribute("hidden");
        btn.removeAttribute("aria-hidden");
        btn.setAttribute("aria-label", "تحديث التطبيق");
        return;
    }

    if (standalone || installedFlag) {
        if (standalone) setCaramelInstallFlag(true);
        try {
            if (!localStorage.getItem(CARAMEL_APPLIED_VER_KEY)) {
                localStorage.setItem(CARAMEL_APPLIED_VER_KEY, CARAMEL_ACTIVE_BUILD_VER);
            }
        } catch (_) {}
        __caramelDeferredInstallPrompt = null;
        if (typeof window !== "undefined") window.deferredInstallPrompt = null;
        btn.classList.add("is-app-installed");
        btn.classList.remove("visible", "caramel-install-ready");
        btn.style.display = "none";
        btn.setAttribute("hidden", "");
        btn.setAttribute("aria-hidden", "true");
        return;
    }

    btn.textContent = "تثبيت";
    btn.classList.remove("is-app-installed");
    btn.classList.add("visible", "caramel-install-ready");
    btn.style.display = "inline-flex";
    btn.removeAttribute("hidden");
    btn.removeAttribute("aria-hidden");
    btn.setAttribute("aria-label", "تثبيت التطبيق");
}

async function handleInstallOrUpdateAction() {
    const btn = typeof document !== "undefined" ? document.getElementById("headerInstallBtn") : null;

    if (hasPendingAppUpdate()) {
        if (typeof applyStoreUpdateAndHideButton === "function") {
            applyStoreUpdateAndHideButton();
            return;
        }
        try {
            if ("serviceWorker" in navigator) {
                const regs = await navigator.serviceWorker.getRegistrations();
                for (const reg of regs) {
                    await reg.update().catch(() => {});
                    if (reg.waiting) reg.waiting.postMessage({ type: "SKIP_WAITING" });
                }
            }
            if ("caches" in window) {
                const keys = await caches.keys();
                await Promise.all(keys.map(k => caches.delete(k)));
            }
            localStorage.setItem(CARAMEL_APPLIED_VER_KEY, CARAMEL_ACTIVE_BUILD_VER);
        } catch (_) {}
        window.location.reload();
        return;
    }

    if (isCaramelStandaloneApp()) {
        syncHeaderInstallOrUpdateButton();
        return;
    }

    const promptEvent = __caramelDeferredInstallPrompt
        || (typeof window !== "undefined" && window.deferredInstallPrompt)
        || (typeof deferredInstallPrompt !== "undefined" && deferredInstallPrompt);

    if (promptEvent) {
        try {
            if (btn) btn.disabled = true;
            promptEvent.prompt();
            const choice = await promptEvent.userChoice;
            if (choice && choice.outcome === "accepted") {
                setCaramelInstallFlag(true);
                try { localStorage.setItem(CARAMEL_APPLIED_VER_KEY, CARAMEL_ACTIVE_BUILD_VER); } catch (_) {}
                __caramelDeferredInstallPrompt = null;
                if (typeof window !== "undefined") window.deferredInstallPrompt = null;
                notifyCaramelInstallMessage("تم تثبيت متجر كارامل بنجاح");
            } else {
                __caramelDeferredInstallPrompt = null;
                if (typeof window !== "undefined") window.deferredInstallPrompt = null;
            }
        } catch (_) {
            __caramelDeferredInstallPrompt = null;
            if (typeof window !== "undefined") window.deferredInstallPrompt = null;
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
        if (isCaramelStandaloneApp()) {
            syncHeaderInstallOrUpdateButton();
            return;
        }
        event.preventDefault();
        __caramelDeferredInstallPrompt = event;
        window.deferredInstallPrompt = event;
        syncHeaderInstallOrUpdateButton();
    });

    window.addEventListener("appinstalled", () => {
        setCaramelInstallFlag(true);
        try { localStorage.setItem(CARAMEL_APPLIED_VER_KEY, CARAMEL_ACTIVE_BUILD_VER); } catch (_) {}
        __caramelDeferredInstallPrompt = null;
        window.deferredInstallPrompt = null;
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

    splash.style.display = "flex";
    splash.style.alignItems = "center";
    splash.style.justifyContent = "center";
    splash.style.position = "fixed";
    splash.style.inset = "0";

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
        const delay = prefersReducedMotion ? 100 : 650;
        removeTimer = setTimeout(() => {
            if (splash && splash.parentNode) splash.parentNode.removeChild(splash);
        }, delay);
    };

    if (prefersReducedMotion) {
        dismissTimer = setTimeout(finishSplash, 450);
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
    } else if (!videoEl.src) {
        videoEl.src = SPLASH_VIDEO_URL;
    }

    videoEl.style.margin = "auto";
    videoEl.style.maxWidth = "min(320px, 84vw)";
    videoEl.style.maxHeight = "62vh";
    videoEl.style.objectFit = "contain";
    videoEl.style.display = "block";

    videoEl.addEventListener("ended", () => {
        dismissTimer = setTimeout(finishSplash, 450);
    }, { once: true });

    videoEl.addEventListener("error", () => {
        dismissTimer = setTimeout(finishSplash, 800);
    }, { once: true });

    const playPromise = videoEl.play?.();
    if (playPromise && typeof playPromise.catch === "function") {
        playPromise.catch(() => {
            dismissTimer = setTimeout(finishSplash, 900);
        });
    }

    ceilingTimer = setTimeout(finishSplash, 4500);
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

function parseMerchantRatingNumber(rawVal) {
    if (rawVal === undefined || rawVal === null || rawVal === "") return 0;
    const num = Number(String(rawVal).replace(/[^\d.]/g, ""));
    if (!Number.isFinite(num) || num <= 0) return 0;
    return Math.min(5, Math.max(0, Number(num.toFixed(1))));
}

function parseMerchantRatingCount(rawVal) {
    if (rawVal === undefined || rawVal === null || rawVal === "") return 0;
    const num = parseInt(String(rawVal).replace(/\D/g, ""), 10);
    return Number.isFinite(num) && num > 0 ? num : 0;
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

    const parsedRating = parseMerchantRatingNumber(
        rawProfile.rating ??
        rawProfile.merchantRating ??
        rawProfile.avgRating ??
        rawProfile.stars ??
        rawProfile.score
    );
    const rating = parsedRating > 0 ? parsedRating : (existing.rating || 0);

    const parsedRatingCount = parseMerchantRatingCount(
        rawProfile.ratingCount ??
        rawProfile.reviewsCount ??
        rawProfile.reviewCount ??
        rawProfile.ratingsCount ??
        rawProfile.ordersCount
    );
    const ratingCount = parsedRatingCount > 0 ? parsedRatingCount : (existing.ratingCount || 0);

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
    if (!profile || !profile.rating || profile.rating <= 0) {
        return { hasRating: false, rating: 0, ratingCount: 0, formatted: "" };
    }
    const formatted = Number.isInteger(profile.rating)
        ? profile.rating.toFixed(1)
        : String(profile.rating);
    return {
        hasRating: true,
        rating: profile.rating,
        ratingCount: profile.ratingCount || 0,
        formatted
    };
}

function buildMerchantRatingHtml(merchantName, compact = false) {
    const info = getMerchantRatingInfo(merchantName);
    if (!info.hasRating) return "";
    const countHtml = (!compact && info.ratingCount > 0)
        ? `<span class="merchant-rating-count">(${escapeHubText(info.ratingCount)})</span>`
        : "";
    return `<span class="merchant-rating-star" aria-hidden="true">★</span><span>${escapeHubText(info.formatted)}</span>${countHtml}`;
}

if (typeof window !== "undefined") {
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
        ratingEl.className = "merchant-rating-badge is-hidden";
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
            const ratingHtml = buildMerchantRatingHtml(activeMerchant, false);
            if (ratingHtml) {
                extras.ratingEl.innerHTML = ratingHtml;
                extras.ratingEl.classList.remove("is-hidden");
            } else {
                extras.ratingEl.innerHTML = "";
                extras.ratingEl.classList.add("is-hidden");
            }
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

if (typeof window !== "undefined") {
    window.syncSupportWhatsAppLinks = function() {
        const phone = resolveWhatsAppNumberSafe();
        if (!phone) return;
        document.querySelectorAll("[data-support-wa]").forEach(el => {
            if (el.tagName === "A") {
                el.href = `https://wa.me/${phone}`;
            }
        });
        document.querySelectorAll("a.promo-cs-link").forEach(a => {
            if (!a.getAttribute("href")) {
                a.href = `https://wa.me/${phone}?text=${encodeURIComponent("مرحباً دعم متجر كارامل")}`;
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
        syncHeaderInstallOrUpdateButton();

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
