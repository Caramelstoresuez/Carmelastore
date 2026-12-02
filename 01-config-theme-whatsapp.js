// ============================================================================
// MODULE 1: CONFIG, BRANDING, THEME & WHATSAPP DEEP-LINKS (UPDATED: 2026-12-02)
// ============================================================================

const DEFAULT_WHATSAPP_FALLBACK_NUMBER = "201000000000";

const CARAMEL_BRAND_CONFIG = Object.freeze({
    brandName: "كارامل ستور",
    brandEnName: "Caramel Store",
    city: "السويس",
    country: "مصر",
    defaultCurrency: "جنيه",
    defaultLocale: "ar-EG",
    storagePrefix: "caramel_",
    versionTag: "v20261202-03",
    defaultDeepLinkTimeoutMs: 1400,
    maxMessageLength: 3800
});

const CARAMEL_THEME_TOKENS = Object.freeze({
    "--caramel-accent": "#d97706",
    "--caramel-accent-soft": "rgba(217, 119, 6, 0.12)",
    "--caramel-accent-strong": "#b45309",
    "--caramel-whatsapp-green": "#25d366",
    "--caramel-whatsapp-dark": "#128c7e",
    "--caramel-surface-radius": "14px"
});

function isValidThemeTokenKey(key) {
    return typeof key === "string" && /^--[a-zA-Z0-9_-]{1,80}$/.test(key);
}

function isSafeThemeTokenValue(val) {
    if (typeof val === "number") return Number.isFinite(val);
    if (typeof val !== "string") return false;
    const trimmed = val.trim();
    if (!trimmed || trimmed.length > 160) return false;
    return !/[;{}]|expression\s*\(|javascript:|@import/i.test(trimmed);
}

function applyCaramelThemeTokens(customTokens = {}) {
    if (typeof document === "undefined" || !document.documentElement) return;
    const rootStyle = document.documentElement.style;
    const safeCustom = {};
    if (customTokens && typeof customTokens === "object" && !Array.isArray(customTokens)) {
        Object.entries(customTokens).forEach(([prop, val]) => {
            if (isValidThemeTokenKey(prop) && isSafeThemeTokenValue(val)) {
                safeCustom[prop] = String(val).trim();
            }
        });
    }
    const merged = { ...CARAMEL_THEME_TOKENS, ...safeCustom };
    Object.entries(merged).forEach(([prop, val]) => {
        if (isValidThemeTokenKey(prop) && isSafeThemeTokenValue(val)) {
            rootStyle.setProperty(prop, String(val));
        }
    });
}

function resolveDefaultWhatsAppNumber() {
    if (typeof WHATSAPP_NUMBER === "string" && WHATSAPP_NUMBER.trim()) {
        const cleaned = WHATSAPP_NUMBER.replace(/\D/g, "");
        if (cleaned) return cleaned;
    }
    if (typeof window !== "undefined") {
        if (typeof window.WHATSAPP_NUMBER === "string" && window.WHATSAPP_NUMBER.trim()) {
            const cleaned = window.WHATSAPP_NUMBER.replace(/\D/g, "");
            if (cleaned) return cleaned;
        }
        if (window.CARAMEL_CONFIG && typeof window.CARAMEL_CONFIG.whatsappNumber === "string" && window.CARAMEL_CONFIG.whatsappNumber.trim()) {
            const cleaned = window.CARAMEL_CONFIG.whatsappNumber.replace(/\D/g, "");
            if (cleaned) return cleaned;
        }
    }
    return DEFAULT_WHATSAPP_FALLBACK_NUMBER;
}

function sanitizePhoneNumber(rawPhone) {
    const digits = String(rawPhone || "").replace(/\D/g, "");
    if (!digits) return "";
    const normalized = digits.startsWith("00") && digits.length > 10 ? digits.slice(2) : digits;
    if (normalized.length === 11 && normalized.startsWith("01")) {
        return `2${normalized}`;
    }
    return normalized;
}

function getCaramelBrandInfo() {
    const activeNumber = sanitizePhoneNumber(resolveDefaultWhatsAppNumber()) || DEFAULT_WHATSAPP_FALLBACK_NUMBER;
    return {
        ...CARAMEL_BRAND_CONFIG,
        whatsappNumber: activeNumber,
        whatsappDisplay: `+${activeNumber}`
    };
}

function clampWhatsAppTextLength(text, maxLen = CARAMEL_BRAND_CONFIG.maxMessageLength) {
    const str = String(text || "");
    if (!maxLen || str.length <= maxLen) return str;
    const suffix = "\n...\n(تم اختصار النص لتوافق حدود الإرسال)";
    return `${str.slice(0, Math.max(0, maxLen - suffix.length))}${suffix}`;
}

function parseWhatsAppInput(input) {
    const fallbackPhone = sanitizePhoneNumber(resolveDefaultWhatsAppNumber());

    if (!input) {
        return { phone: fallbackPhone, text: "", rawUrl: "" };
    }

    if (typeof input === "object") {
        const phone = sanitizePhoneNumber(input.phone || input.number || input.waNumber) || fallbackPhone;
        const rawText = typeof input.text === "string"
            ? input.text
            : (typeof input.message === "string" ? input.message : (typeof input.body === "string" ? input.body : ""));
        return {
            phone,
            text: clampWhatsAppTextLength(rawText),
            rawUrl: typeof input.url === "string" ? input.url : ""
        };
    }

    const rawStr = String(input).trim();
    if (!rawStr) {
        return { phone: fallbackPhone, text: "", rawUrl: "" };
    }

    const digitsOnly = rawStr.replace(/\D/g, "");
    if (/^\+?\d[\d\s\-().]{6,}$/.test(rawStr) && digitsOnly.length >= 8) {
        return { phone: sanitizePhoneNumber(digitsOnly) || fallbackPhone, text: "", rawUrl: "" };
    }

    try {
        let parsableUrl = rawStr;
        if (/^whatsapp:\/\//i.test(parsableUrl)) {
            parsableUrl = parsableUrl.replace(/^whatsapp:\/\//i, "https://whatsapp.com/");
        } else if (/^intent:\/\//i.test(parsableUrl)) {
            const intentMatch = parsableUrl.match(/^intent:([^#]+)/i);
            parsableUrl = intentMatch ? `https://whatsapp.com${intentMatch[1]}` : "https://api.whatsapp.com/send";
        } else if (!/^[a-zA-Z][a-zA-Z0-9+.-]*:\/\//.test(parsableUrl)) {
            parsableUrl = `https://${parsableUrl}`;
        }

        const parsed = new URL(parsableUrl);
        const host = (parsed.hostname || "").toLowerCase();
        const pathSegments = parsed.pathname.replace(/^\/+|\/+$/g, "").split("/").filter(Boolean);

        let candidatePhone = "";
        if (host === "wa.me" && pathSegments.length > 0) {
            candidatePhone = pathSegments[0];
        } else if (pathSegments.length > 0 && /^\d{7,}$/.test(pathSegments[0].replace(/\D/g, ""))) {
            candidatePhone = pathSegments[0];
        }

        const queryPhone = (parsed.searchParams.get("phone") || "").trim();
        const phone = sanitizePhoneNumber(queryPhone || candidatePhone) || fallbackPhone;
        const rawText = parsed.searchParams.get("text") || parsed.searchParams.get("body") || "";

        return { phone, text: clampWhatsAppTextLength(rawText), rawUrl: rawStr };
    } catch (e) {
        const queryTextMatch = rawStr.match(/[?&](?:text|body)=([^&]+)/i);
        let recoveredText = "";
        if (queryTextMatch && queryTextMatch[1]) {
            try {
                recoveredText = decodeURIComponent(queryTextMatch[1].replace(/\+/g, " "));
            } catch (_) {
                recoveredText = queryTextMatch[1];
            }
        }
        return { phone: fallbackPhone, text: clampWhatsAppTextLength(recoveredText), rawUrl: rawStr };
    }
}

function buildWhatsAppDeepLink(urlOrConfig) {
    const { phone, text, rawUrl } = parseWhatsAppInput(urlOrConfig);

    const params = new URLSearchParams();
    if (phone) params.set("phone", phone);
    if (text) params.set("text", text);
    const queryString = params.toString();

    const apiUrl = queryString
        ? `https://api.whatsapp.com/send?${queryString}`
        : "https://api.whatsapp.com/send";

    const webUrl = phone
        ? `https://wa.me/${phone}${text ? `?text=${encodeURIComponent(text)}` : ""}`
        : apiUrl;

    const schemeUrl = queryString
        ? `whatsapp://send?${queryString}`
        : "whatsapp://send";

    const intentQuery = queryString ? `?${queryString}` : "";
    const intentUrl = `intent://send${intentQuery}#Intent;scheme=whatsapp;package=com.whatsapp;S.browser_fallback_url=${encodeURIComponent(apiUrl)};end`;

    return {
        phone,
        text,
        rawUrl,
        apiUrl,
        webUrl,
        schemeUrl,
        intentUrl
    };
}

function launchWhatsAppTarget(urlOrConfig, options = {}) {
    const timeoutMs = typeof options.timeoutMs === "number" && options.timeoutMs > 0
        ? options.timeoutMs
        : CARAMEL_BRAND_CONFIG.defaultDeepLinkTimeoutMs;
    const { schemeUrl, intentUrl, apiUrl } = buildWhatsAppDeepLink(urlOrConfig);

    const nav = typeof navigator !== "undefined" ? navigator : null;
    const ua = (nav && nav.userAgent) || "";
    const platform = (nav && nav.platform) || "";
    const maxTouchPoints = (nav && nav.maxTouchPoints) || 0;

    const isAndroid = /Android/i.test(ua);
    const isIOS = /iPhone|iPad|iPod/i.test(ua) || (platform === "MacIntel" && maxTouchPoints > 1);

    if (typeof document === "undefined" || typeof window === "undefined") {
        return { launched: true, target: apiUrl };
    }

    const triggerDirectScheme = (targetScheme) => {
        try {
            const anchor = document.createElement("a");
            anchor.href = targetScheme;
            anchor.style.display = "none";
            anchor.rel = "noopener noreferrer";
            (document.body || document.documentElement).appendChild(anchor);
            anchor.click();
            setTimeout(() => {
                if (anchor.parentNode) {
                    anchor.parentNode.removeChild(anchor);
                }
            }, 250);
        } catch (_) {
            try {
                window.location.href = targetScheme;
            } catch (__) {}
        }
    };

    let switchedAway = false;
    let fallbackTriggered = false;
    let fallbackTimer = null;

    const cleanup = () => {
        if (typeof document !== "undefined") {
            document.removeEventListener("visibilitychange", onVisChange);
        }
        if (typeof window !== "undefined") {
            window.removeEventListener("pagehide", onPageHide);
            window.removeEventListener("blur", onWindowBlur);
        }
        if (fallbackTimer !== null) {
            clearTimeout(fallbackTimer);
            fallbackTimer = null;
        }
    };

    const markSwitchedAway = () => {
        switchedAway = true;
        cleanup();
    };

    const onVisChange = () => {
        if (document.hidden || document.visibilityState === "hidden") {
            markSwitchedAway();
        }
    };

    const onPageHide = () => {
        markSwitchedAway();
    };

    const onWindowBlur = () => {
        setTimeout(() => {
            if (document.hidden || document.hasFocus === false) {
                markSwitchedAway();
            }
        }, 120);
    };

    document.addEventListener("visibilitychange", onVisChange);
    window.addEventListener("pagehide", onPageHide, { once: true });
    window.addEventListener("blur", onWindowBlur);

    const runSingleFallback = () => {
        if (fallbackTriggered || switchedAway) return;
        if (typeof document.visibilityState !== "undefined" && document.visibilityState !== "visible") return;
        fallbackTriggered = true;
        cleanup();

        if (isAndroid && intentUrl) {
            try {
                window.location.href = intentUrl;
                return;
            } catch (_) {}
        }

        if (isIOS && schemeUrl) {
            try {
                window.location.href = schemeUrl;
                return;
            } catch (_) {}
        }

        try {
            const win = window.open(apiUrl, "_blank", "noopener,noreferrer");
            if (!win) {
                window.location.href = apiUrl;
            }
        } catch (_) {
            window.location.href = apiUrl;
        }
    };

    try {
        if (isAndroid && intentUrl) {
            window.location.href = intentUrl;
        } else {
            triggerDirectScheme(schemeUrl);
        }
    } catch (_) {
        try {
            window.location.href = schemeUrl;
        } catch (__) {
            runSingleFallback();
            return { launched: true, target: apiUrl };
        }
    }

    fallbackTimer = setTimeout(() => {
        runSingleFallback();
    }, timeoutMs);

    return { launched: true, schemeUrl, intentUrl, apiUrl };
}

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

function writeGlobalState(name, value) {
    try {
        if (typeof window !== "undefined") {
            window[name] = value;
        }
    } catch (e) {}
}

function isProductImageSoldOut(product, imgSrc) {
    if (!product || !Array.isArray(product.soldOutImages) || !imgSrc) return false;
    const normSrc = typeof normalizeProductImageUrl === "function"
        ? normalizeProductImageUrl(imgSrc)
        : String(imgSrc).trim();
    return product.soldOutImages.some(u => {
        const normU = typeof normalizeProductImageUrl === "function"
            ? normalizeProductImageUrl(u)
            : String(u || "").trim();
        return normU && normU === normSrc;
    });
}

function syncSoldOutOverlayOnElement(imgEl, isSoldOut) {
    if (!imgEl) return;
    const wrap = imgEl.closest(".media-soldout-wrap");
    if (!wrap) return;
    wrap.classList.toggle("is-soldout", Boolean(isSoldOut));
    let badge = wrap.querySelector(".soldout-badge-overlay");
    if (isSoldOut && !badge) {
        badge = document.createElement("span");
        badge.className = "soldout-badge-overlay";
        badge.textContent = "نفدت الكمية";
        wrap.appendChild(badge);
    } else if (!isSoldOut && badge) {
        badge.remove();
    }
}

if (typeof window !== "undefined") {
    window.CARAMEL_BRAND_CONFIG = CARAMEL_BRAND_CONFIG;
    window.CARAMEL_THEME_TOKENS = CARAMEL_THEME_TOKENS;
    window.applyCaramelThemeTokens = applyCaramelThemeTokens;
    window.getCaramelBrandInfo = getCaramelBrandInfo;
    window.sanitizePhoneNumber = sanitizePhoneNumber;
    window.buildWhatsAppDeepLink = buildWhatsAppDeepLink;
    window.launchWhatsAppTarget = launchWhatsAppTarget;
    window.readGlobalState = readGlobalState;
    window.writeGlobalState = writeGlobalState;
    window.isProductImageSoldOut = isProductImageSoldOut;
    window.syncSoldOutOverlayOnElement = syncSoldOutOverlayOnElement;
}

if (typeof document !== "undefined") {
    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", () => applyCaramelThemeTokens(), { once: true });
    } else {
        applyCaramelThemeTokens();
    }
}
