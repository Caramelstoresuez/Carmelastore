// ============================================================================
// MODULE 1: CONFIG, BRANDING, THEME, ICONS & WHATSAPP DEEP-LINKS
// ============================================================================

const DEFAULT_WHATSAPP_FALLBACK_NUMBER = "201055436305";
const GOOGLE_SHEETS_ORDER_WEBHOOK_URL = "https://script.google.com/macros/s/AKfycbzdRbUQoo2arDZswKlgaByznjFuP51WfOr5rrTz3fDs-Y7o8fnu93VgB1C7wBDyFHY/exec";

const CARAMEL_BRAND_CONFIG = Object.freeze({
    brandName: "كارامل ستور",
    brandEnName: "Caramel Store",
    city: "السويس",
    country: "مصر",
    defaultCurrency: "جنيه",
    defaultLocale: "ar-EG",
    storagePrefix: "caramel_",
    versionTag: "v20261207-02",
    defaultDeepLinkTimeoutMs: 1400,
    maxMessageLength: 3800,
    orderWebhookUrl: GOOGLE_SHEETS_ORDER_WEBHOOK_URL,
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

// ============================================================================
// MODERN CATEGORY ICONS, NAMES & METADATA (FOR BENTO CATEGORIES DRAWER)
// ============================================================================

const DEFAULT_CARAMEL_CATEGORY_NAMES = Object.freeze({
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
});

const DEFAULT_CARAMEL_CATEGORY_SUBTITLES = Object.freeze({
    all: "تصفح جميع منتجات المتجر",
    trends: "الأكثر طلباً ورواجاً الآن",
    home: "ديكور وأدوات المطبخ والبيت",
    appliances: "أجهزة منزلية وكهربائية عملية",
    phones: "كفرات، شواحن وسماعات",
    jewelry: "خواتم، سلاسل، خلاخيل وتوك شعر",
    perfume: "عطور، سبلاش وعناية يومية",
    school: "كشاكيل، أقلام وأدوات مكتبية",
    gifts: "بوكسات وهدايا لكل المناسبات",
    tafse: "قطع يدوية وتفصيل مميز",
    women: "أزياء وإكسسوارات حريمي",
    men: "مستلزمات وأناقة رجالي",
    kids: "مستلزمات وهدايا للأطفال"
});

const DEFAULT_CARAMEL_CATEGORY_THEME_META = Object.freeze({
    all:        { bg: "rgba(212, 161, 110, 0.16)", stroke: "#d4a16e" },
    trends:     { bg: "rgba(245, 158, 11, 0.16)",  stroke: "#f59e0b" },
    home:       { bg: "rgba(200, 150, 102, 0.16)", stroke: "#d99b66" },
    appliances: { bg: "rgba(56, 189, 248, 0.15)",  stroke: "#38bdf8" },
    phones:     { bg: "rgba(129, 140, 248, 0.16)", stroke: "#818cf8" },
    jewelry:    { bg: "rgba(251, 113, 133, 0.16)", stroke: "#fb7185" },
    perfume:    { bg: "rgba(96, 165, 250, 0.16)",  stroke: "#60a5fa" },
    school:     { bg: "rgba(45, 212, 191, 0.15)",  stroke: "#2dd4bf" },
    gifts:      { bg: "rgba(244, 114, 182, 0.16)", stroke: "#f472b6" },
    tafse:      { bg: "rgba(163, 230, 53, 0.15)",  stroke: "#a3e635" },
    women:      { bg: "rgba(251, 191, 36, 0.16)",  stroke: "#fbbf24" },
    men:        { bg: "rgba(148, 163, 184, 0.16)", stroke: "#94a3b8" },
    kids:       { bg: "rgba(34, 211, 238, 0.15)",  stroke: "#22d3ee" }
});

const CARAMEL_CATEGORY_SVG_PATHS = Object.freeze({
    all: `<rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/>`,
    trends: `<path d="M12 2c.6 3.2-1.2 5.3-3 7.2-1.6 1.7-3 3.4-3 6.1a6 6 0 0 0 12 0c0-2.8-1.5-4.8-3.2-6.7-.5 1.5-1.6 2.4-2.8 2.4.7-2.4.8-5.3 0-9Z"/>`,
    home: `<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V20a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V9.5"/><path d="M9.5 21v-6h5v6"/>`,
    appliances: `<path d="M13 2 4 14h7l-1 8 9-12h-7l1-8Z"/>`,
    phones: `<rect x="6" y="2" width="12" height="20" rx="2.8"/><path d="M10 5h4"/><circle cx="12" cy="18" r="0.8" fill="currentColor"/>`,
    jewelry: `<path d="M6 3h12l4 6-10 12L2 9l4-6Z"/><path d="M2 9h20"/><path d="M12 21 8.5 9 12 3l3.5 6L12 21Z"/>`,
    perfume: `<rect x="9.5" y="2" width="5" height="3" rx="1"/><path d="M12 5v3"/><rect x="5.5" y="8" width="13" height="13" rx="3.5"/><path d="M9 14.5h6"/>`,
    school: `<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2Z"/><path d="M8.5 7h7"/><path d="M8.5 11h4.5"/>`,
    gifts: `<rect x="3" y="8" width="18" height="4" rx="1.2"/><rect x="5" y="12" width="14" height="9" rx="1.5"/><path d="M12 8v13"/><path d="M12 8c-1.6-2.8-5.2-2.8-5.2 0S10.4 8 12 8Zm0 0c1.6-2.8 5.2-2.8 5.2 0S13.6 8 12 8Z"/>`,
    tafse: `<path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5Z"/><path d="m14 6 4 4"/>`,
    women: `<path d="M9 3h6l1.5 5.5L19 20H5L7.5 8.5 9 3Z"/><path d="M8 9.5h8"/>`,
    men: `<path d="M20.38 3.46 16 2a4 4 0 0 1-8 0L3.62 3.46a2 2 0 0 0-1.34 2.23l.58 3.47a1 1 0 0 0 .99.84H6v10c0 1.1.9 2 2 2h8a2 2 0 0 0 2-2V10h2.15a1 1 0 0 0 .99-.84l.58-3.47a2 2 0 0 0-1.34-2.23Z"/>`,
    kids: `<circle cx="12" cy="12" r="9"/><circle cx="9" cy="10" r="1" fill="currentColor"/><circle cx="15" cy="10" r="1" fill="currentColor"/><path d="M8.5 14.5c1 1.5 2.2 2 3.5 2s2.5-.5 3.5-2"/>`
});

function buildCategoryGraphicSvg(catKey, strokeColor = "currentColor") {
    const key = String(catKey || "all").trim();
    const innerPaths = CARAMEL_CATEGORY_SVG_PATHS[key] || CARAMEL_CATEGORY_SVG_PATHS.all;
    return `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="${strokeColor}" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${innerPaths}</svg>`;
}

function ensureCaramelCategoryMetadata() {
    if (typeof window === "undefined") return;
    if (!window.CATEGORY_NAMES || typeof window.CATEGORY_NAMES !== "object" || Object.keys(window.CATEGORY_NAMES).length === 0) {
        window.CATEGORY_NAMES = { ...DEFAULT_CARAMEL_CATEGORY_NAMES };
    } else {
        window.CATEGORY_NAMES = { ...DEFAULT_CARAMEL_CATEGORY_NAMES, ...window.CATEGORY_NAMES };
    }
    if (!window.CATEGORY_SUBTITLES || typeof window.CATEGORY_SUBTITLES !== "object") {
        window.CATEGORY_SUBTITLES = { ...DEFAULT_CARAMEL_CATEGORY_SUBTITLES };
    } else {
        window.CATEGORY_SUBTITLES = { ...DEFAULT_CARAMEL_CATEGORY_SUBTITLES, ...window.CATEGORY_SUBTITLES };
    }
    if (!window.CATEGORY_THEME_META || typeof window.CATEGORY_THEME_META !== "object") {
        window.CATEGORY_THEME_META = { ...DEFAULT_CARAMEL_CATEGORY_THEME_META };
    } else {
        window.CATEGORY_THEME_META = { ...DEFAULT_CARAMEL_CATEGORY_THEME_META, ...window.CATEGORY_THEME_META };
    }
}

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

function resolveOrderWebhookUrl() {
    if (typeof window !== "undefined") {
        if (typeof window.GOOGLE_SHEETS_ORDER_WEBHOOK_URL === "string" && window.GOOGLE_SHEETS_ORDER_WEBHOOK_URL.trim()) {
            return window.GOOGLE_SHEETS_ORDER_WEBHOOK_URL.trim();
        }
        if (window.CARAMEL_CONFIG && typeof window.CARAMEL_CONFIG.orderWebhookUrl === "string" && window.CARAMEL_CONFIG.orderWebhookUrl.trim()) {
            return window.CARAMEL_CONFIG.orderWebhookUrl.trim();
        }
    }
    return CARAMEL_BRAND_CONFIG.orderWebhookUrl || GOOGLE_SHEETS_ORDER_WEBHOOK_URL;
}

function getCaramelBrandInfo() {
    const activeNumber = sanitizePhoneNumber(resolveDefaultWhatsAppNumber()) || DEFAULT_WHATSAPP_FALLBACK_NUMBER;
    return {
        ...CARAMEL_BRAND_CONFIG,
        whatsappNumber: activeNumber,
        whatsappDisplay: `+${activeNumber}`,
        orderWebhookUrl: resolveOrderWebhookUrl()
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

ensureCaramelCategoryMetadata();

if (typeof window !== "undefined") {
    window.DEFAULT_WHATSAPP_FALLBACK_NUMBER = DEFAULT_WHATSAPP_FALLBACK_NUMBER;
    window.GOOGLE_SHEETS_ORDER_WEBHOOK_URL = GOOGLE_SHEETS_ORDER_WEBHOOK_URL;
    window.CARAMEL_BRAND_CONFIG = CARAMEL_BRAND_CONFIG;
    window.CARAMEL_LIGHT_TOKENS = CARAMEL_LIGHT_TOKENS;
    window.CARAMEL_DARK_TOKENS = CARAMEL_DARK_TOKENS;
    window.CARAMEL_THEME_TOKENS = CARAMEL_THEME_TOKENS;
    window.CARAMEL_MODERN_ICONS = CARAMEL_MODERN_ICONS;
    window.DEFAULT_CARAMEL_CATEGORY_NAMES = DEFAULT_CARAMEL_CATEGORY_NAMES;
    window.DEFAULT_CARAMEL_CATEGORY_SUBTITLES = DEFAULT_CARAMEL_CATEGORY_SUBTITLES;
    window.DEFAULT_CARAMEL_CATEGORY_THEME_META = DEFAULT_CARAMEL_CATEGORY_THEME_META;
    window.buildCategoryGraphicSvg = buildCategoryGraphicSvg;
    window.ensureCaramelCategoryMetadata = ensureCaramelCategoryMetadata;
    window.applyCaramelThemeTokens = applyCaramelThemeTokens;
    window.getCaramelBrandInfo = getCaramelBrandInfo;
    window.resolveDefaultWhatsAppNumber = resolveDefaultWhatsAppNumber;
    window.resolveOrderWebhookUrl = resolveOrderWebhookUrl;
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
        ensureCaramelCategoryMetadata();
        setCaramelColorMode(getSavedCaramelColorMode(), false);
        hydrateCaramelIcons();
        if (typeof hydrateQuickTopTabsIcons === "function") {
            hydrateQuickTopTabsIcons();
        }
        if (typeof renderSideCategoriesList === "function") {
            renderSideCategoriesList();
        }
    };
    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", bootThemeAndIcons, { once: true });
    } else {
        bootThemeAndIcons();
    }
    document.addEventListener("click", (ev) => {
        const btn = ev.target && ev.target.closest ? ev.target.closest("[data-caramel-theme-toggle]") : null;
        if (btn) {
            ev.preventDefault();
            toggleCaramelColorMode();
        }
    });
}
