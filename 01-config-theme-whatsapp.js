// ============================================================================
// MODULE 1: CONFIG, BRANDING, THEME, ICONS & WHATSAPP DEEP-LINKS
// ============================================================================

const DEFAULT_WHATSAPP_FALLBACK_NUMBER = "201055436305";
const EMAILJS_PUBLIC_KEY = "";
const EMAILJS_SERVICE_ID = "";
const EMAILJS_TEMPLATE_ID = "template_fv6rhjk";

const CARAMEL_BRAND_CONFIG = Object.freeze({
    brandName: "كارامل ستور",
    brandEnName: "Caramel Store",
    city: "السويس",
    country: "مصر",
    defaultCurrency: "جنيه",
    defaultLocale: "ar-EG",
    storagePrefix: "caramel_",
    versionTag: "v20261203-01",
    defaultDeepLinkTimeoutMs: 1400,
    maxMessageLength: 3800,
    emailjsPublicKey: EMAILJS_PUBLIC_KEY,
    emailjsServiceId: EMAILJS_SERVICE_ID,
    emailjsTemplateId: EMAILJS_TEMPLATE_ID,
    autoOpenWhatsAppOnCheckout: false
});

const CARAMEL_LIGHT_TOKENS = Object.freeze({
    "--caramel-bg": "#faf8f5",
    "--caramel-surface": "#ffffff",
    "--caramel-surface-elevated": "#fffdf9",
    "--caramel-surface-soft": "#f4efe8",
    "--caramel-text": "#1c1917",
    "--caramel-text-muted": "#57534e",
    "--caramel-border": "rgba(28, 25, 23, 0.10)",
    "--caramel-shadow": "0 10px 26px rgba(28, 25, 23, 0.06)",
    "--caramel-glass-bg": "rgba(255, 253, 249, 0.86)"
});

const CARAMEL_DARK_TOKENS = Object.freeze({
    "--caramel-bg": "#121110",
    "--caramel-surface": "#1c1917",
    "--caramel-surface-elevated": "#26221f",
    "--caramel-surface-soft": "#2e2925",
    "--caramel-text": "#fafaf9",
    "--caramel-text-muted": "#a8a29e",
    "--caramel-border": "rgba(250, 250, 249, 0.11)",
    "--caramel-shadow": "0 14px 32px rgba(0, 0, 0, 0.45)",
    "--caramel-glass-bg": "rgba(24, 21, 19, 0.86)"
});

const CARAMEL_THEME_TOKENS = Object.freeze({
    "--caramel-accent": "#d97706",
    "--caramel-accent-soft": "rgba(217, 119, 6, 0.15)",
    "--caramel-accent-strong": "#b45309",
    "--caramel-whatsapp-green": "#25d366",
    "--caramel-whatsapp-dark": "#128c7e",
    "--caramel-surface-radius": "18px",
    ...CARAMEL_DARK_TOKENS
});

const CARAMEL_MODERN_ICONS = Object.freeze({
    sun: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/></svg>`,
    moon: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/></svg>`,
    cart: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="8" cy="21" r="1.2"/><circle cx="19" cy="21" r="1.2"/><path d="M2.05 2.05h2l2.66 12.42a2 2 0 0 0 2 1.58h9.78a2 2 0 0 0 1.95-1.57l1.65-7.43H5.12"/><path d="M12 7v4"/><path d="M10 9h4"/></svg>`,
    search: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>`,
    grid: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect width="7" height="7" x="3" y="3" rx="2"/><rect width="7" height="7" x="14" y="3" rx="2"/><rect width="7" height="7" x="14" y="14" rx="2"/><rect width="7" height="7" x="3" y="14" rx="2"/></svg>`,
    whatsapp: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 21l1.65-3.8a9 9 0 1 1 3.4 2.9L3 21"/><path d="M9 10a.5.5 0 0 0 1 0V9a.5.5 0 0 0-1 0v1a5 5 0 0 0 5 5h1a.5.5 0 0 0 0-1h-1a.5.5 0 0 0 0 1"/></svg>`,
    heart: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>`,
    share: `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><line x1="8.59" y1="13.51" x2="15.42" y2="17.49"/><line x1="15.41" y1="6.51" x2="8.59" y2="10.49"/></svg>`,
    chevronRight: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg>`,
    chevronLeft: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m15 18-6-6 6-6"/></svg>`,
    clock: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.95" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>`,
    store: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m2 7 4.41-4.41A2 2 0 0 1 7.83 2h8.34a2 2 0 0 1 1.42.59L22 7"/><path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"/><path d="M15 22v-4a2 2 0 0 0-2-2h-2a2 2 0 0 0-2 2v4"/><path d="M2 7h20"/></svg>`,
    spark: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.95" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m12 3-1.9 5.8a2 2 0 0 1-1.3 1.3L3 12l5.8 1.9a2 2 0 0 1 1.3 1.3L12 21l1.9-5.8a2 2 0 0 1 1.3-1.3L21 12l-5.8-1.9a2 2 0 0 1-1.3-1.3Z"/></svg>`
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

function getCaramelColorModeKey() {
    const legacyKey = typeof THEME_STORAGE_KEY === "string" && THEME_STORAGE_KEY.trim()
        ? THEME_STORAGE_KEY.trim()
        : "";
    return legacyKey || `${CARAMEL_BRAND_CONFIG.storagePrefix}color_mode`;
}

function getSavedCaramelColorMode() {
    const modeKey = getCaramelColorModeKey();
    const legacyKey = `${CARAMEL_BRAND_CONFIG.storagePrefix}color_mode`;
    try {
        const primary = window.localStorage.getItem(modeKey);
        if (primary === "light" || primary === "dark") return primary;
        const secondary = window.localStorage.getItem(legacyKey);
        if (secondary === "light" || secondary === "dark") return secondary;
    } catch (_) {}
    if (typeof window !== "undefined" && window.matchMedia) {
        return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
    }
    return "dark";
}

function hydrateCaramelIcons(rootEl = null) {
    if (typeof document === "undefined") return;
    const scope = rootEl && typeof rootEl.querySelectorAll === "function" ? rootEl : document;
    scope.querySelectorAll("[data-caramel-icon]").forEach((el) => {
        const iconName = el.getAttribute("data-caramel-icon");
        if (iconName && CARAMEL_MODERN_ICONS[iconName]) {
            el.innerHTML = CARAMEL_MODERN_ICONS[iconName];
        }
    });
}

function syncCaramelThemeToggleButtons(mode) {
    if (typeof document === "undefined") return;
    const isDark = mode === "dark";
    document.querySelectorAll("[data-caramel-theme-toggle]").forEach((btn) => {
        btn.setAttribute("aria-label", isDark ? "تفعيل المظهر الفاتح" : "تفعيل المظهر الليلي");
        btn.setAttribute("title", isDark ? "المظهر الفاتح" : "المظهر الليلي");
        btn.innerHTML = isDark ? CARAMEL_MODERN_ICONS.sun : CARAMEL_MODERN_ICONS.moon;
    });
    const iconSvg = document.getElementById("themeIconSvg");
    if (iconSvg) {
        iconSvg.innerHTML = isDark
            ? `<circle cx="12" cy="12" r="4"></circle><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l1.41 1.41M19.07 4.93l1.41 1.41"></path>`
            : `<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"></path>`;
    }
}

function setCaramelColorMode(mode, persist = true) {
    const normalized = mode === "light" ? "light" : "dark";
    const isDark = normalized === "dark";
    if (typeof document !== "undefined") {
        if (document.documentElement) {
            document.documentElement.setAttribute("data-caramel-theme", normalized);
            document.documentElement.classList.toggle("boot-dark-root", isDark);
        }
        if (document.body) {
            document.body.classList.toggle("dark-theme", isDark);
            document.body.classList.toggle("light-theme", !isDark);
        }
        applyCaramelThemeTokens(isDark ? CARAMEL_DARK_TOKENS : CARAMEL_LIGHT_TOKENS);
    }
    if (persist) {
        const modeKey = getCaramelColorModeKey();
        const legacyKey = `${CARAMEL_BRAND_CONFIG.storagePrefix}color_mode`;
        try {
            window.localStorage.setItem(modeKey, normalized);
            if (modeKey !== legacyKey) {
                window.localStorage.setItem(legacyKey, normalized);
            }
        } catch (_) {}
    }
    syncCaramelThemeToggleButtons(normalized);
    return normalized;
}

function toggleCaramelColorMode() {
    const current = (typeof document !== "undefined" && document.documentElement && document.documentElement.getAttribute("data-caramel-theme"))
        || getSavedCaramelColorMode();
    return setCaramelColorMode(current === "dark" ? "light" : "dark", true);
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

function resolveDefaultWhatsAppNumber() {
    const fallbackClean = sanitizePhoneNumber(DEFAULT_WHATSAPP_FALLBACK_NUMBER) || "201055436305";
    if (typeof WHATSAPP_NUMBER === "string" && WHATSAPP_NUMBER.trim()) {
        const cleaned = sanitizePhoneNumber(WHATSAPP_NUMBER);
        if (cleaned) return cleaned;
    }
    if (typeof window !== "undefined") {
        if (typeof window.WHATSAPP_NUMBER === "string" && window.WHATSAPP_NUMBER.trim()) {
            const cleaned = sanitizePhoneNumber(window.WHATSAPP_NUMBER);
            if (cleaned) return cleaned;
        }
        if (window.CARAMEL_CONFIG && typeof window.CARAMEL_CONFIG.whatsappNumber === "string" && window.CARAMEL_CONFIG.whatsappNumber.trim()) {
            const cleaned = sanitizePhoneNumber(window.CARAMEL_CONFIG.whatsappNumber);
            if (cleaned) return cleaned;
        }
    }
    return fallbackClean;
}

function resolveEmailJsConfig() {
    let publicKey = CARAMEL_BRAND_CONFIG.emailjsPublicKey || EMAILJS_PUBLIC_KEY;
    let serviceId = CARAMEL_BRAND_CONFIG.emailjsServiceId || EMAILJS_SERVICE_ID;
    let templateId = CARAMEL_BRAND_CONFIG.emailjsTemplateId || EMAILJS_TEMPLATE_ID;

    if (typeof window !== "undefined") {
        if (typeof window.EMAILJS_PUBLIC_KEY === "string" && window.EMAILJS_PUBLIC_KEY.trim()) {
            publicKey = window.EMAILJS_PUBLIC_KEY.trim();
        }
        if (typeof window.EMAILJS_SERVICE_ID === "string" && window.EMAILJS_SERVICE_ID.trim()) {
            serviceId = window.EMAILJS_SERVICE_ID.trim();
        }
        if (typeof window.EMAILJS_TEMPLATE_ID === "string" && window.EMAILJS_TEMPLATE_ID.trim()) {
            templateId = window.EMAILJS_TEMPLATE_ID.trim();
        }
        if (window.CARAMEL_CONFIG && typeof window.CARAMEL_CONFIG === "object") {
            if (typeof window.CARAMEL_CONFIG.emailjsPublicKey === "string" && window.CARAMEL_CONFIG.emailjsPublicKey.trim()) {
                publicKey = window.CARAMEL_CONFIG.emailjsPublicKey.trim();
            }
            if (typeof window.CARAMEL_CONFIG.emailjsServiceId === "string" && window.CARAMEL_CONFIG.emailjsServiceId.trim()) {
                serviceId = window.CARAMEL_CONFIG.emailjsServiceId.trim();
            }
            if (typeof window.CARAMEL_CONFIG.emailjsTemplateId === "string" && window.CARAMEL_CONFIG.emailjsTemplateId.trim()) {
                templateId = window.CARAMEL_CONFIG.emailjsTemplateId.trim();
            }
        }
    }

    return {
        publicKey: String(publicKey || "").trim(),
        serviceId: String(serviceId || "").trim(),
        templateId: String(templateId || "").trim()
    };
}

function getCaramelBrandInfo() {
    const activeNumber = sanitizePhoneNumber(resolveDefaultWhatsAppNumber()) || DEFAULT_WHATSAPP_FALLBACK_NUMBER;
    const emailjs = resolveEmailJsConfig();
    return {
        ...CARAMEL_BRAND_CONFIG,
        whatsappNumber: activeNumber,
        whatsappDisplay: `+${activeNumber}`,
        emailjsPublicKey: emailjs.publicKey,
        emailjsServiceId: emailjs.serviceId,
        emailjsTemplateId: emailjs.templateId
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
        const rawText = typeof input.text === "string" ? input.text : (typeof input.message === "string" ? input.message : (typeof input.body === "string" ? input.body : ""));
        return { phone, text: clampWhatsAppTextLength(rawText), rawUrl: typeof input.url === "string" ? input.url : "" };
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
        document.removeEventListener("visibilitychange", onVisChange);
        window.removeEventListener("pagehide", onPageHide);
        window.removeEventListener("blur", onWindowBlur);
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

if (typeof window !== "undefined") {
    window.DEFAULT_WHATSAPP_FALLBACK_NUMBER = DEFAULT_WHATSAPP_FALLBACK_NUMBER;
    window.EMAILJS_PUBLIC_KEY = EMAILJS_PUBLIC_KEY;
    window.EMAILJS_SERVICE_ID = EMAILJS_SERVICE_ID;
    window.EMAILJS_TEMPLATE_ID = EMAILJS_TEMPLATE_ID;
    window.CARAMEL_BRAND_CONFIG = CARAMEL_BRAND_CONFIG;
    window.CARAMEL_LIGHT_TOKENS = CARAMEL_LIGHT_TOKENS;
    window.CARAMEL_DARK_TOKENS = CARAMEL_DARK_TOKENS;
    window.CARAMEL_THEME_TOKENS = CARAMEL_THEME_TOKENS;
    window.CARAMEL_MODERN_ICONS = CARAMEL_MODERN_ICONS;
    window.applyCaramelThemeTokens = applyCaramelThemeTokens;
    window.getCaramelBrandInfo = getCaramelBrandInfo;
    window.resolveDefaultWhatsAppNumber = resolveDefaultWhatsAppNumber;
    window.resolveEmailJsConfig = resolveEmailJsConfig;
    window.sanitizePhoneNumber = sanitizePhoneNumber;
    window.buildWhatsAppDeepLink = buildWhatsAppDeepLink;
    window.launchWhatsAppTarget = launchWhatsAppTarget;
    window.getSavedCaramelColorMode = getSavedCaramelColorMode;
    window.setCaramelColorMode = setCaramelColorMode;
    window.toggleCaramelColorMode = toggleCaramelColorMode;
    window.hydrateCaramelIcons = hydrateCaramelIcons;
}

if (typeof document !== "undefined") {
    const bootThemeAndIcons = () => {
        setCaramelColorMode(getSavedCaramelColorMode(), false);
        hydrateCaramelIcons();
    };
    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", bootThemeAndIcons, { once: true });
    } else {
        bootThemeAndIcons();
    }
}

if (typeof normalizeArabicDigits !== "function") {
    window.normalizeArabicDigits = function (str) {
        const arabicMap = { "٠": "0", "١": "1", "٢": "2", "٣": "3", "٤": "4", "٥": "5", "٦": "6", "٧": "7", "٨": "8", "٩": "9" };
        return String(str || "").replace(/[٠-٩]/g, d => arabicMap[d] ?? d);
    };
}

if (typeof normalizeText !== "function") {
    window.normalizeText = function (str) {
        return window.normalizeArabicDigits(str)
            .toLowerCase()
            .replace(/[\u064B-\u065F\u0670]/g, "")
            .replace(/[إأآا]/g, "ا")
            .replace(/ى/g, "ي")
            .replace(/ة/g, "ه")
            .replace(/\s+/g, " ")
            .trim();
    };
}
