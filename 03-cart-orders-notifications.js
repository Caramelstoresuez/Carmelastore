// ============================================================================
// MODULE 3: CART, ORDERS, CHECKOUT & NOTIFICATIONS (UPDATED: 2026-12-01 - PUSH & PWA FIX)
// ============================================================================

const ORDERS_WEBAPP_URL = "https://script.google.com/macros/s/AKfycbyBcvFkOZWWeebWQJ9jCE9tZpycAVPa3LbwpK9grmLU5VY0OYi1zUseq9otMCdRtZ1j3g/exec";

const CART_STORAGE_KEY_SAFE = typeof CART_STORAGE_KEY === "string" && CART_STORAGE_KEY.trim()
    ? CART_STORAGE_KEY
    : "caramel_cart_v1";
const ACTIVE_ORDERS_STORAGE_KEY_SAFE = typeof ACTIVE_ORDERS_STORAGE_KEY === "string" && ACTIVE_ORDERS_STORAGE_KEY.trim()
    ? ACTIVE_ORDERS_STORAGE_KEY
    : "caramel_active_orders_v1";
const RECEIVED_ORDERS_STORAGE_KEY_SAFE = typeof RECEIVED_ORDERS_STORAGE_KEY === "string" && RECEIVED_ORDERS_STORAGE_KEY.trim()
    ? RECEIVED_ORDERS_STORAGE_KEY
    : "caramel_received_orders_v1";
const INTEREST_STORAGE_KEY_SAFE = typeof INTEREST_STORAGE_KEY === "string" && INTEREST_STORAGE_KEY.trim()
    ? INTEREST_STORAGE_KEY
    : "caramel_interest_v1";
const CUSTOMER_PROFILE_KEY_SAFE = typeof CUSTOMER_PROFILE_KEY === "string" && CUSTOMER_PROFILE_KEY.trim()
    ? CUSTOMER_PROFILE_KEY
    : "caramel_customer_profile_v1";
const BATCH_SIZE_SAFE = typeof BATCH_SIZE === "number" && BATCH_SIZE > 0 ? BATCH_SIZE : 12;
const FULL_MODE_INITIAL_BATCH_SAFE = typeof FULL_MODE_INITIAL_BATCH === "number" && FULL_MODE_INITIAL_BATCH > 0
    ? FULL_MODE_INITIAL_BATCH
    : 24;
const CONTINUATION_STEP_SAFE = typeof CONTINUATION_STEP === "number" && CONTINUATION_STEP > 0
    ? CONTINUATION_STEP
    : 12;

let currentFeedItems = [];
let renderedCount = 0;
let feedCycle = 0;
let continuationItems = [];
let continuationBatchIndex = 0;
let continuationCursor = 0;
let cart = [];
let activeOrders = [];
let receivedOrders = [];
let overlayStack = [];
let interestData = { categories: {}, keywords: {}, seenIds: [], sessionRoll: Math.random() };

// Safe helper to read global state variables cleanly without eval or ReferenceError
function readGlobalState(name, fallback) {
    try {
        if (typeof window !== "undefined" && Object.prototype.hasOwnProperty.call(window, name) && window[name] !== undefined) {
            return window[name];
        }
        if (typeof globalThis !== "undefined" && Object.prototype.hasOwnProperty.call(globalThis, name) && globalThis[name] !== undefined) {
            return globalThis[name];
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

function getSafeWhatsAppNumber() {
    if (typeof resolveDefaultWhatsAppNumber === "function") {
        const resolved = resolveDefaultWhatsAppNumber();
        if (resolved) return resolved;
    }
    if (typeof WHATSAPP_NUMBER === "string" && WHATSAPP_NUMBER.trim()) {
        return WHATSAPP_NUMBER.replace(/\D/g, "");
    }
    return "201000000000";
}

function safeLaunchWhatsApp(url) {
    if (typeof launchWhatsAppTarget === "function") {
        launchWhatsAppTarget(url);
        return;
    }
    window.open(url, "_blank", "noopener,noreferrer");
}

function safeEscapeCssId(val) {
    const str = String(val || "");
    if (typeof CSS !== "undefined" && typeof CSS.escape === "function") {
        return CSS.escape(str);
    }
    return str.replace(/([!"#$%&'()*+,./:;<=>?@[\\\]^`{|}~])/g, "\\$1");
}

function safeIsProductImageSoldOut(product, imgSrc) {
    if (typeof isProductImageSoldOut === "function") {
        return isProductImageSoldOut(product, imgSrc);
    }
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

function safeSyncSoldOutOverlay(imgEl, isSoldOut) {
    if (typeof syncSoldOutOverlayOnElement === "function") {
        syncSoldOutOverlayOnElement(imgEl, isSoldOut);
        return;
    }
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

function isFullSelectionMode() {
    const curMerchant = readGlobalState("currentMerchant", "");
    const curCategory = readGlobalState("currentCategory", "all");
    return Boolean(curMerchant) || Boolean(curCategory && curCategory !== "all");
}

function handleProductImageError(imgEl, productId) {
    if (!imgEl) return;
    const currentSrc = imgEl.getAttribute("src") || "";
    const retryStep = Number(imgEl.getAttribute("data-retry-step") || "0");

    if (retryStep === 0 && currentSrc && !/^https?:\/\//i.test(currentSrc)) {
        imgEl.setAttribute("data-retry-step", "1");
        const altSrc = currentSrc.startsWith("./") ? currentSrc.slice(2) : `./${currentSrc}`;
        if (altSrc !== currentSrc) {
            imgEl.src = altSrc;
            return;
        }
    }

    if (retryStep <= 1 && currentSrc && !/^https?:\/\//i.test(currentSrc) && typeof GITHUB_MERCHANTS_CONFIG === "object" && GITHUB_MERCHANTS_CONFIG) {
        imgEl.setAttribute("data-retry-step", "2");
        const cleanPath = currentSrc.replace(/^\.\?\//, "");
        const owner = GITHUB_MERCHANTS_CONFIG.owner || "Caramelstoresuez";
        const repo = GITHUB_MERCHANTS_CONFIG.repo || "Carmelastore";
        const branch = GITHUB_MERCHANTS_CONFIG.branch || "main";
        imgEl.src = `https://raw.githubusercontent.com/${owner}/${repo}/${branch}/${cleanPath}`;
        return;
    }

    imgEl.style.opacity = "0.18";
    imgEl.setAttribute("data-broken", "1");
}

function loadCartFromStorage() {
    try {
        const savedCart = localStorage.getItem(CART_STORAGE_KEY_SAFE);
        if (!savedCart) return [];
        const parsed = JSON.parse(savedCart);
        return Array.isArray(parsed) ? parsed.filter(item => item && item.id) : [];
    } catch (e) { return []; }
}

function loadActiveOrdersFromStorage() {
    try {
        const raw = localStorage.getItem(ACTIVE_ORDERS_STORAGE_KEY_SAFE);
        if (!raw) return [];
        const parsed = JSON.parse(raw);
        return Array.isArray(parsed) ? parsed.filter(o => o && o.orderId) : [];
    } catch (e) { return []; }
}

function saveActiveOrders() {
    try {
        localStorage.setItem(ACTIVE_ORDERS_STORAGE_KEY_SAFE, JSON.stringify(activeOrders));
    } catch (e) {}
}

function loadReceivedOrdersFromStorage() {
    try {
        const raw = localStorage.getItem(RECEIVED_ORDERS_STORAGE_KEY_SAFE);
        if (!raw) return [];
        const parsed = JSON.parse(raw);
        return Array.isArray(parsed) ? parsed.filter(o => o && o.orderId) : [];
    } catch (e) { return []; }
}

function saveReceivedOrders() {
    try {
        localStorage.setItem(RECEIVED_ORDERS_STORAGE_KEY_SAFE, JSON.stringify(receivedOrders));
    } catch (e) {}
}

cart = loadCartFromStorage();
activeOrders = loadActiveOrdersFromStorage();
receivedOrders = loadReceivedOrdersFromStorage();

try {
    const savedInterest = localStorage.getItem(INTEREST_STORAGE_KEY_SAFE);
    if (savedInterest) {
        const parsed = JSON.parse(savedInterest);
        interestData = {
            categories: parsed.categories || {},
            keywords: parsed.keywords || {},
            seenIds: Array.isArray(parsed.seenIds) ? parsed.seenIds : [],
            sessionRoll: Math.random()
        };
    }
} catch (e) {}

function syncMyDataButtonBadge() {
    const btn = document.getElementById("myDataTopBtn");
    if (!btn) return;
    try {
        const raw = localStorage.getItem(CUSTOMER_PROFILE_KEY_SAFE);
        const prof = raw ? JSON.parse(raw) : null;
        const hasSaved = Boolean(prof && (prof.name || prof.phone));
        btn.classList.toggle("has-data", hasSaved);
    } catch (e) {}
}

function toggleProfileEditorPanel(forceOpen = null) {
    const panel = document.getElementById("myDataEditorPanel");
    const btn = document.getElementById("myDataTopBtn");
    if (!panel) return;
    const shouldOpen = typeof forceOpen === "boolean" ? forceOpen : panel.classList.contains("is-hidden");
    panel.classList.toggle("is-hidden", !shouldOpen);
    if (btn) btn.classList.toggle("active", shouldOpen);
}

function saveCustomerProfileFromPanel() {
    const nameInput = document.getElementById("checkoutCustomerName");
    const phoneInput = document.getElementById("checkoutCustomerPhone");
    const addrInput = document.getElementById("checkoutCustomerAddress");
    const nameVal = (nameInput?.value || "").trim();
    const phoneVal = (phoneInput?.value || "").trim();
    const addrVal = (addrInput?.value || "").trim();

    if (!nameVal && !phoneVal) {
        showCaramelToast("اكتب الاسم أو رقم التواصل أولاً");
        return;
    }

    saveCustomerProfileInputs(nameVal, phoneVal, addrVal);
    syncMyDataButtonBadge();
    toggleProfileEditorPanel(false);
    showCaramelToast("تم حفظ بياناتك بنجاح");
}

function syncCartTabFooterVisibility() {
    const curTab = readGlobalState("activeCartOrdersTab", "cart");
    const isCartTab = curTab === "cart";
    const totalRow = document.getElementById("currentCartTotalRow");
    const checkoutActions = document.getElementById("currentCartCheckoutActions");
    const quickOrdersActions = document.getElementById("ordersTabQuickActions");
    const cartBody = document.getElementById("cartDrawerPagesContainer");

    if (totalRow) totalRow.classList.toggle("is-hidden", !isCartTab);
    if (checkoutActions) checkoutActions.classList.toggle("is-hidden", !isCartTab);
    if (quickOrdersActions) quickOrdersActions.classList.toggle("is-hidden", isCartTab);
    if (cartBody) cartBody.scrollTop = 0;
}

function switchCartOrdersTab(tabName) {
    let nextTab = "cart";
    if (tabName === "received") nextTab = "received";
    else if (tabName === "pending") nextTab = "pending";
    writeGlobalState("activeCartOrdersTab", nextTab);

    const cartBtn = document.getElementById("tabBtnCurrentCart");
    const pendingBtn = document.getElementById("tabBtnPendingOrders");
    const receivedBtn = document.getElementById("tabBtnReceivedOrders");
    const currentCartSec = document.getElementById("currentCartSection");
    const pendingSec = document.getElementById("activeOrdersSection");
    const receivedSec = document.getElementById("receivedOrdersSection");

    if (cartBtn) cartBtn.classList.toggle("active", nextTab === "cart");
    if (pendingBtn) pendingBtn.classList.toggle("active", nextTab === "pending");
    if (receivedBtn) receivedBtn.classList.toggle("active", nextTab === "received");

    if (currentCartSec) currentCartSec.classList.toggle("is-hidden", nextTab !== "cart");
    if (pendingSec) pendingSec.classList.toggle("is-hidden", nextTab !== "pending");
    if (receivedSec) receivedSec.classList.toggle("is-hidden", nextTab !== "received");

    syncCartTabFooterVisibility();
}

function loadCustomerProfileToInputs() {
    try {
        const raw = localStorage.getItem(CUSTOMER_PROFILE_KEY_SAFE);
        if (!raw) {
            syncMyDataButtonBadge();
            return;
        }
        const prof = JSON.parse(raw);
        const nameEl = document.getElementById("checkoutCustomerName");
        const phoneEl = document.getElementById("checkoutCustomerPhone");
        const addrEl = document.getElementById("checkoutCustomerAddress");
        if (nameEl && prof.name && !nameEl.value) nameEl.value = prof.name;
        if (phoneEl && prof.phone && !phoneEl.value) phoneEl.value = prof.phone;
        if (addrEl && prof.address && !addrEl.value) addrEl.value = prof.address;
    } catch (e) {}
    syncMyDataButtonBadge();
}

function saveCustomerProfileInputs(name, phone, address = "") {
    try {
        localStorage.setItem(CUSTOMER_PROFILE_KEY_SAFE, JSON.stringify({
            name: String(name || "").trim(),
            phone: String(phone || "").trim(),
            address: String(address || "").trim()
        }));
    } catch (e) {}
    syncMyDataButtonBadge();
}

function saveCart() {
    try { localStorage.setItem(CART_STORAGE_KEY_SAFE, JSON.stringify(cart)); } catch (e) {}
    if (typeof bumpCatalogStateVersion === "function") bumpCatalogStateVersion();
}

function saveInterest() {
    try {
        localStorage.setItem(INTEREST_STORAGE_KEY_SAFE, JSON.stringify({
            categories: interestData.categories,
            keywords: interestData.keywords,
            seenIds: interestData.seenIds
        }));
    } catch (e) {}
}

function shuffleArray(list) {
    const arr = [...list];
    for (let i = arr.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
}

function interleaveMerchantsSmartly(list) {
    if (!Array.isArray(list) || list.length <= 2) return [...(list || [])];
    const remaining = [...list];
    const result = [];
    let lastMerchant = "";

    while (remaining.length > 0) {
        let candidateIdx = remaining.findIndex(item => (item.merchant || "") !== lastMerchant);
        if (candidateIdx === -1) candidateIdx = 0;
        const [picked] = remaining.splice(candidateIdx, 1);
        result.push(picked);
        lastMerchant = picked.merchant || "";
    }

    return result;
}

const SEARCH_SYNONYMS = {
    "كهرباء": ["كهربائيه", "كهربائية", "خلاط", "مكواه", "مكواة", "كاتل", "غلايه", "مروحه", "اجهزه"],
    "خلاط": ["كهربائيه", "مطبخ", "هاند بلندر", "كبه"],
    "موبايل": ["هاتف", "هواتف", "تليفون", "شاحن", "سماعه", "كفر", "باور بنك", "ايربودز"],
    "هاتف": ["موبايل", "هواتف", "تليفون", "شاحن", "سماعه", "كفر"],
    "شاحن": ["موبايل", "هواتف", "وصله", "كابل", "باور بنك"],
    "سماعه": ["سماعات", "ايربودز", "بلوتوث", "موبايل", "هواتف"],
    "مجوهرات": ["اكسسوارات", "سلسله", "خاتم", "اسوره", "انسيال", "حلق", "فضه", "ذهب"],
    "اكسسوارات": ["مجوهرات", "سلسله", "خاتم", "اسوره", "انسيال", "حلق", "موبايل"],
    "سلسله": ["مجوهرات", "اكسسوارات", "تعليقه", "عقد"],
    "خاتم": ["مجوهرات", "اكسسوارات", "دبله"],
    "اسوره": ["مجوهرات", "اكسسوارات", "انسيال", "حظاظه"],
    "جمال": ["صحه", "تجميل", "عنايه", "عطور", "برفان", "كريم", "ماسك", "مكياج"],
    "صحه": ["جمال", "عنايه", "طبي", "عطور", "كريم"],
    "مكتبيه": ["مدرسه", "لوازم مكتبيه", "كشكول", "قلم", "دفتر", "ملف", "مسطره"],
    "قلم": ["اقلام", "كشكول", "دفتر", "مدرسه", "مكتبيه"],
    "دفتر": ["كشكول", "نوت بوك", "كراسه", "مدرسه", "مكتبيه"],
    "كوبايات": ["كوب", "اكواب", "كاس", "كاسات", "مج", "مجات"],
    "كوب": ["كوبايات", "اكواب", "كاس", "كاسات", "مج", "مجات"],
    "اكواب": ["كوب", "كوبايات", "كاس", "كاسات", "مج", "مجات"],
    "كاسات": ["كاس", "كوب", "كوبايات", "اكواب", "مج"],
    "مجات": ["مج", "كوب", "كوبايات", "اكواب"],
    "برفان": ["عطر", "عطور", "اسبلش", "سبلاش", "معطر", "مخمرية", "بادي"],
    "عطر": ["برفان", "عطور", "اسبلش", "سبلاش", "مخمرية"],
    "عطور": ["برفان", "عطر", "اسبلش", "سبلاش", "مخمرية"],
    "سبلاش": ["اسبلش", "برفان", "عطر", "معطر"],
    "اسبلش": ["سبلاش", "برفان", "عطر", "معطر"],
    "كشكول": ["كشاكيل", "نوت بوك", "دفتر", "كراسة", "ورق"],
    "كشاكيل": ["كشكول", "نوت بوك", "دفتر", "كراسة"],
    "نوت": ["نوت بوك", "كشكول", "دفتر", "كراسة"],
    "هاند": ["هاند ميد", "يدوي", "مكرمية", "خرز", "لولي"],
    "لولي": ["خرز", "هاند ميد", "شنطة"],
    "شنطة": ["لولي", "خرز", "هاند ميد"],
    "مكرميه": ["مكرمية", "هاند ميد", "يدوي"],
    "صينيه": ["صواني", "صينية", "فرن", "خبز", "تقديم"],
    "صواني": ["صينية", "صينيه", "فرن", "خبز", "تقديم"],
    "حراري": ["حرارية", "حفظ", "ثرموس", "زمزمية", "مج حراري"],
    "شماعه": ["شماعة", "شماعات", "تعليقة", "دولاب"],
    "منشر": ["نشير", "غسيل", "فولاذ", "استانلس"],
    "هديه": ["هدية", "هدايا", "مفاجاة", "صورة", "طباعة"],
    "هدايا": ["هدية", "هديه", "مفاجاة", "صورة", "طباعة"],
    "مرايه": ["مرايا", "مراية", "مرآة", "سحرية"],
    "مرايا": ["مراية", "مرايه", "مرآة", "سحرية"]
};

function normalizeArabicDigits(str) {
    const arabicMap = { "٠": "0", "١": "1", "٢": "2", "٣": "3", "٤": "4", "٥": "5", "٦": "6", "٧": "7", "٨": "8", "٩": "9", "۰": "0", "۱": "1", "۲": "2", "۳": "3", "۴": "4", "۵": "5", "۶": "6", "۷": "7", "۸": "8", "۹": "9" };
    return String(str || "").replace(/[٠-٩۰-۹]/g, ch => arabicMap[ch] || ch);
}

function normalizeText(str) {
    return normalizeArabicDigits(str || "")
        .toLowerCase()
        .replace(/[ً-ٰٟ]/g, "")
        .replace(/[إأآاٱ]/g, "ا")
        .replace(/ة/g, "ه")
        .replace(/ى/g, "ي")
        .replace(/ؤ/g, "و")
        .replace(/ئ/g, "ي")
        .replace(/[-_×*\/\()\[\]{}.,،:؛!؟+]+/g, " ")
        .replace(/\s+/g, " ")
        .trim();
}

function boundedLevenshtein(a, b, maxDist = 2) {
    if (a === b) return 0;
    const lenA = a.length;
    const lenB = b.length;
    if (Math.abs(lenA - lenB) > maxDist) return maxDist + 1;
    const prev = new Array(lenB + 1);
    const curr = new Array(lenB + 1);
    for (let j = 0; j <= lenB; j++) prev[j] = j;

    for (let i = 1; i <= lenA; i++) {
        curr[0] = i;
        let rowMin = curr[0];
        for (let j = 1; j <= lenB; j++) {
            const cost = a[i - 1] === b[j - 1] ? 0 : 1;
            curr[j] = Math.min(
                prev[j] + 1,
                curr[j - 1] + 1,
                prev[j - 1] + cost
            );
            if (curr[j] < rowMin) rowMin = curr[j];
        }
        if (rowMin > maxDist) return maxDist + 1;
        for (let j = 0; j <= lenB; j++) prev[j] = curr[j];
    }
    return prev[lenB];
}

function termMatchesWord(term, word) {
    if (!term || !word) return false;
    if (word.includes(term) || term.includes(word)) return true;
    if (term.length >= 4 && word.length >= 4) {
        const maxAllowed = term.length >= 6 ? 2 : 1;
        if (boundedLevenshtein(term, word, maxAllowed) <= maxAllowed) return true;
    }
    return false;
}

function expandTermVariants(term) {
    const set = new Set([term]);
    const synList = SEARCH_SYNONYMS[term] || [];
    synList.forEach(s => {
        const ns = normalizeText(s);
        if (ns) set.add(ns);
    });
    return Array.from(set);
}

function buildDynamicSearchTextForProduct(product) {
    if (product._extraSearchText) return product._extraSearchText;
    const skipKeys = new Set(["id", "code", "sku", "img", "image", "photo", "imgUrl", "imageUrl", "thumbnail", "thumb", "picture", "pic", "images", "photos", "imgs", "gallery", "_extraSearchText", "merchant", "seller", "vendor", "store", "owner"]);
    const parts = [];
    Object.entries(product).forEach(([k, v]) => {
        if (skipKeys.has(k) || v === null || v === undefined) return;
        if (typeof v === "string" || typeof v === "number") parts.push(String(v));
        else if (Array.isArray(v)) {
            parts.push(v.map(item => typeof item === "object" && item !== null ? Object.values(item).join(" ") : String(item)).join(" "));
        } else if (typeof v === "object") {
            parts.push(Object.values(v).join(" "));
        }
    });
    return parts.join(" ");
}

let SEARCH_INDEX_MAP = new Map();

function rebuildSearchIndex() {
    const prods = readGlobalState("PRODUCTS", []);
    const catNamesMap = readGlobalState("CATEGORY_NAMES", {});
    const nextMap = new Map();
    prods.forEach(p => {
        if (!p || !p.id) return;
        const allCats = [p.category, ...(Array.isArray(p.categories) ? p.categories : [])];
        const catNames = allCats.map(c => catNamesMap[c] || c || "").join(" ");
        const normTitle = normalizeText(p.title || "");
        const normDesc = normalizeText(p.desc || "");
        const normMerchant = normalizeText(p.merchant || "");
        const normCats = normalizeText(catNames);
        const normPrice = normalizeText(`${p.price || ""} ${p.priceLabel || ""} ${p.subPrice || ""}`);
        const normExtra = normalizeText(buildDynamicSearchTextForProduct(p));
        const fullHaystack = `${normTitle} ${normMerchant} ${normDesc} ${normCats} ${normPrice} ${normExtra}`;
        nextMap.set(p.id, {
            normTitle,
            normDesc,
            normMerchant,
            normCats,
            fullHaystack,
            words: fullHaystack.split(" ").filter(Boolean),
            titleWords: normTitle.split(" ").filter(Boolean),
            catSet: new Set(allCats.filter(Boolean))
        });
    });
    SEARCH_INDEX_MAP = nextMap;
}

function getProductSearchScore(product, rawQuery) {
    const normalizedQuery = normalizeText(rawQuery);
    if (!normalizedQuery) return 1;

    const idxEntry = SEARCH_INDEX_MAP.get(product.id);
    const normTitle = idxEntry ? idxEntry.normTitle : normalizeText(product.title || "");
    const normMerchant = idxEntry ? idxEntry.normMerchant : normalizeText(product.merchant || "");
    const fullHaystack = idxEntry ? idxEntry.fullHaystack : normalizeText(`${product.title || ""} ${product.merchant || ""} ${product.desc || ""} ${buildDynamicSearchTextForProduct(product)}`);
    const words = idxEntry ? idxEntry.words : fullHaystack.split(" ").filter(Boolean);
    const titleWords = idxEntry ? idxEntry.titleWords : normTitle.split(" ").filter(Boolean);

    const queryTerms = normalizedQuery.split(" ").filter(Boolean);
    let totalScore = 0;

    for (const term of queryTerms) {
        const variants = expandTermVariants(term);
        let termBestScore = 0;

        if (normTitle.includes(term)) {
            termBestScore = Math.max(termBestScore, normTitle.startsWith(term) ? 100 : 80);
        }
        if (normMerchant.includes(term)) {
            termBestScore = Math.max(termBestScore, 70);
        }

        for (const v of variants) {
            if (titleWords.some(tw => tw === v)) {
                termBestScore = Math.max(termBestScore, 75);
            } else if (titleWords.some(tw => tw.startsWith(v) || v.startsWith(tw))) {
                termBestScore = Math.max(termBestScore, 60);
            } else if (words.some(w => termMatchesWord(v, w))) {
                termBestScore = Math.max(termBestScore, 42);
            } else if (fullHaystack.includes(v)) {
                termBestScore = Math.max(termBestScore, 35);
            }
        }

        if (termBestScore === 0) return 0;
        totalScore += termBestScore;
    }

    return totalScore;
}

function getSmartQuerySuggestion(rawQuery) {
    const prods = readGlobalState("PRODUCTS", []);
    const normQ = normalizeText(rawQuery);
    if (!normQ || normQ.length < 2 || !prods.length) return "";
    const qTokens = normQ.split(" ").filter(Boolean);
    let bestCandidate = "";
    let bestScore = 0;

    for (const p of prods) {
        const title = String(p.title || "").trim();
        const normT = normalizeText(title);
        if (!normT) continue;
        const tWords = normT.split(" ").filter(Boolean);
        let score = 0;
        let matchedWord = "";

        for (const qt of qTokens) {
            const variants = expandTermVariants(qt);
            for (const v of variants) {
                const prefixMatch = tWords.find(w => w.startsWith(v) || v.startsWith(w));
                if (prefixMatch) {
                    score += 3;
                    if (!matchedWord) matchedWord = prefixMatch;
                    break;
                }
                const fuzzyMatch = tWords.find(w => w.length >= 3 && v.length >= 3 && boundedLevenshtein(v, w, 2) <= 2);
                if (fuzzyMatch) {
                    score += 2;
                    if (!matchedWord) matchedWord = fuzzyMatch;
                    break;
                }
            }
        }

        if (score > bestScore) {
            bestScore = score;
            bestCandidate = matchedWord || tWords[0] || title;
        }
    }
    return bestScore >= 2 ? bestCandidate : "";
}

function matchesSearchQuery(product, rawQuery) {
    return getProductSearchScore(product, rawQuery) > 0;
}

function extractTokens(text) {
    return normalizeText(text).split(/\s+/).map(t => t.trim()).filter(t => t.length >= 1);
}

function updateSearchCancelButton() {
    const input = document.getElementById("homeSearchInput");
    const btn = document.getElementById("searchCancelBtn");
    if (!input || !btn) return;
    btn.style.display = input.value.length > 0 ? "inline-flex" : "none";
}

function performSearchRender() {
    updateSearchCancelButton();
    const curCategory = readGlobalState("currentCategory", "all");
    const val = document.getElementById("homeSearchInput")?.value || "";
    const tokens = extractTokens(val).filter(t => t.length >= 2);
    if (tokens.length > 0) {
        tokens.forEach(token => { interestData.keywords[token] = (interestData.keywords[token] || 0) + 0.5; });
        saveInterest();
    }
    renderProducts(curCategory);
}

const debouncedSearchRender = typeof createDebounced === "function"
    ? createDebounced(performSearchRender, 170)
    : performSearchRender;

function handleSearchInput() {
    updateSearchCancelButton();
    debouncedSearchRender();
}

function handleSearchKeyDown(event) {
    if (event.key === "Enter") {
        event.preventDefault();
        const val = (document.getElementById("homeSearchInput")?.value || "").trim();
        if (val.length >= 2) {
            if (typeof saveSearchTermToHistory === "function") saveSearchTermToHistory(val);
            if (typeof renderSmartSearchSuggestions === "function") renderSmartSearchSuggestions();
        }
        performSearchRender();
        scrollToProductsTop();
    } else if (event.key === "Escape") {
        event.preventDefault();
        cancelSearchMode();
    }
}

function cancelSearchMode(event) {
    if (event) { event.preventDefault(); event.stopPropagation(); }
    const curCategory = readGlobalState("currentCategory", "all");
    const input = document.getElementById("homeSearchInput");
    if (input) { input.value = ""; input.blur(); }
    updateSearchCancelButton();
    if (typeof toggleHeaderSearchBar === "function") toggleHeaderSearchBar(false);
    renderProducts(curCategory);
    scrollToProductsTop({ behavior: "smooth" });
}

function trackProductInterest(product, weight = 1, markSeen = true) {
    if (!product) return;
    const cats = [product.category, ...(Array.isArray(product.categories) ? product.categories : [])];
    cats.forEach(c => {
        if (c) interestData.categories[c] = (interestData.categories[c] || 0) + weight;
    });
    extractTokens(product.title).filter(t => t.length >= 2).forEach(token => {
        interestData.keywords[token] = (interestData.keywords[token] || 0) + weight;
    });
    if (markSeen && !interestData.seenIds.includes(product.id)) {
        interestData.seenIds.push(product.id);
        if (interestData.seenIds.length > 140) interestData.seenIds.shift();
    }
    saveInterest();
    if (typeof bumpCatalogStateVersion === "function") bumpCatalogStateVersion();
}

let catalogStateVersion = 1;
let userScoreCache = new Map();
let userScoreCacheVersion = -1;
let searchScoreCache = new Map();
let searchScoreCacheVersion = -1;

function bumpCatalogStateVersion() {
    catalogStateVersion += 1;
    userScoreCache.clear();
    searchScoreCache.clear();
}

function getCartCategorySet() {
    const prods = readGlobalState("PRODUCTS", []);
    const set = new Set();
    cart.forEach(ci => {
        const match = prods.find(p => p.id === ci.id);
        if (match && match.category) set.add(match.category);
    });
    return set;
}

function getCachedSearchScore(product, rawQuery) {
    const normQ = normalizeText(rawQuery);
    if (!normQ) return 1;
    if (searchScoreCacheVersion !== catalogStateVersion) {
        searchScoreCache.clear();
        searchScoreCacheVersion = catalogStateVersion;
    }
    const cacheKey = `${normQ}::${product.id}`;
    if (searchScoreCache.has(cacheKey)) {
        return searchScoreCache.get(cacheKey);
    }
    const val = getProductSearchScore(product, normQ);
    if (searchScoreCache.size > 4000) searchScoreCache.clear();
    searchScoreCache.set(cacheKey, val);
    return val;
}

function scoreProductForUser(product, seedOffset = 0) {
    if (userScoreCacheVersion !== catalogStateVersion) {
        userScoreCache.clear();
        userScoreCacheVersion = catalogStateVersion;
    }
    const cacheKey = `${product.id}::${seedOffset}`;
    if (userScoreCache.has(cacheKey)) {
        return userScoreCache.get(cacheKey);
    }

    const wlIds = readGlobalState("wishlistIds", []);
    const cats = [product.category, ...(Array.isArray(product.categories) ? product.categories : [])];
    let catScore = 0;
    cats.forEach(c => {
        catScore = Math.max(catScore, (interestData.categories[c] || 0) * 12);
    });

    const cartCats = getCartCategorySet();
    const inCartCat = cats.some(c => c && cartCats.has(c));
    if (inCartCat) catScore += 14;

    if (Array.isArray(wlIds) && wlIds.includes(String(product.id))) catScore += 16;

    const tokens = extractTokens(product.title).filter(t => t.length >= 2);
    let kwScore = 0;
    tokens.forEach(t => { kwScore += (interestData.keywords[t] || 0) * 5; });

    const isSeen = interestData.seenIds.includes(product.id);
    const freshnessBonus = isSeen ? -5 : 10;
    const dynamicJitter = ((product.id.charCodeAt(product.id.length - 1) * 13 + seedOffset * 17 + Math.floor(interestData.sessionRoll * 100)) % 9) * 0.8;
    const total = catScore + kwScore + freshnessBonus + dynamicJitter;
    userScoreCache.set(cacheKey, total);
    return total;
}

function buildEngagingHookForProduct(product) {
    if (!product) return "اختيار عملي ومناسب ليك من متجر كارامل.";
    if (product.category === "gifts") return "هدية بتفاصيل تلمس القلب وتفضل ذكرى مميزة مع صاحبها.";
    if (product.category === "perfume") return "لمسة حضور وراحة تدوم معاك في يومك بسعر مميز من كارامل.";
    if (product.category === "tafse") return "شغل وتفاصيل بتدي شكل مختلف ومميز — جاهزة للطلب فوراً.";
    if (product.category === "school") return "عملية وسهلة الاستخدام وتخدمك يومياً بأفضل قيمة مقابل السعر.";
    if (product.category === "women") return "راحة وأناقة تناسب يومك بسهولة من متجر كارامل.";
    return "قطعة عملية ومفيدة تسهل يومك وتضيف لمسة مرتبة من كارامل.";
}

function setMotionPaused(kind, paused) {
    const pausedMap = readGlobalState("pausedMotionKind", { trends: false, deals: false });
    pausedMap[kind] = Boolean(paused);
    writeGlobalState("pausedMotionKind", pausedMap);
}

function paintSpotlightSlide(kind) {
    const tList = readGlobalState("trendSlideList", []);
    const dList = readGlobalState("dealSlideList", []);
    const tIdx = readGlobalState("trendSlideIdx", 0);
    const dIdx = readGlobalState("dealSlideIdx", 0);
    const loadingJson = readGlobalState("isLoadingJsonProducts", false);

    const list = kind === "trends" ? tList : dList;
    const otherList = kind === "trends" ? dList : tList;
    const otherIdx = kind === "trends" ? dIdx : tIdx;
    const containerId = kind === "trends" ? "trendsSpotlightGrid" : "dealsSpotlightGrid";
    const container = document.getElementById(containerId);
    if (!container) return;

    if (!list.length) {
        container.innerHTML = `<div class="visual-motion-card spotlight-empty-card">${loadingJson ? "جاري التحميل..." : "لا توجد منتجات"}</div>`;
        return;
    }

    const forbiddenImg = (otherList && otherList.length) ? otherList[otherIdx % otherList.length].img : "";
    let idx = (kind === "trends" ? tIdx : dIdx) % list.length;

    if (list.length > 1 && list[idx].img === forbiddenImg) {
        const altIndex = list.findIndex((item, i) => i !== idx && item.img !== forbiddenImg);
        if (altIndex !== -1) {
            idx = altIndex;
            if (kind === "trends") writeGlobalState("trendSlideIdx", idx);
            else writeGlobalState("dealSlideIdx", idx);
        }
    }

    const p = list[idx];
    const displayPrice = formatPriceNumber(p.priceLabel || p.price);
    const imgSrc = normalizeProductImageUrl(p.img);

    const dotsHTML = list.map((_, i) =>
        `<button type="button" class="showcase-dot ${i === idx ? "active" : ""}" onclick="event.stopPropagation(); jumpSpotlightSlide('${kind}', ${i})" aria-label="صورة ${i + 1}"></button>`
    ).join("");

    container.innerHTML = `
        <div class="visual-motion-card" onclick="openImageModal('${escapeHtmlAttr(imgSrc)}', '${escapeHtmlAttr(p.id)}')">
            <img key="${escapeHtmlAttr(p.id)}-${idx}" src="${escapeHtmlAttr(imgSrc)}" alt="${escapeHtmlAttr(p.title)}" onerror="handleProductImageError(this, '${escapeHtmlAttr(p.id)}')">
            <div class="visual-price-overlay">
                <div class="visual-price-pill">${displayPrice}<span>جنيه</span></div>
                <div class="showcase-dots-row" onclick="event.stopPropagation()">${dotsHTML}</div>
            </div>
        </div>
    `;
}

function jumpSpotlightSlide(kind, idx) {
    if (kind === "trends") writeGlobalState("trendSlideIdx", idx);
    else writeGlobalState("dealSlideIdx", idx);
    paintSpotlightSlide("trends");
    paintSpotlightSlide("deals");
}

function renderSpotlightBoxes() {
    const prods = readGlobalState("PRODUCTS", []);
    const wlIds = readGlobalState("wishlistIds", []);

    if (!prods.length) {
        writeGlobalState("trendSlideList", []);
        writeGlobalState("dealSlideList", []);
        paintSpotlightSlide("trends");
        paintSpotlightSlide("deals");
        return;
    }
    const hasTaste = Object.keys(interestData.categories).length > 0 || Object.keys(interestData.keywords).length > 0 || cart.length > 0 || (Array.isArray(wlIds) && wlIds.length > 0);

    const lowStockCandidates = interleaveMerchantsSmartly([...prods].sort((a, b) => {
        const scoreA = scoreProductForUser(a, 3) + (a.badge ? 8 : 0);
        const scoreB = scoreProductForUser(b, 3) + (b.badge ? 8 : 0);
        return scoreB - scoreA;
    }));

    const pickedLowStock = [];
    for (const p of lowStockCandidates) {
        if (!pickedLowStock.some(x => x.img === p.img)) pickedLowStock.push(p);
        if (pickedLowStock.length === 5) break;
    }
    const nextTrendList = pickedLowStock.length ? pickedLowStock : lowStockCandidates.slice(0, 5);
    const curTrendIdx = readGlobalState("trendSlideIdx", 0) % Math.max(1, nextTrendList.length);
    writeGlobalState("trendSlideList", nextTrendList);
    writeGlobalState("trendSlideIdx", curTrendIdx);

    const usedLowStockImgs = new Set(nextTrendList.map(x => x.img));
    const dealRanked = interleaveMerchantsSmartly([...prods]
        .filter(p => Number(p.price) > 0)
        .sort((a, b) => {
            const tasteA = scoreProductForUser(a, 5);
            const tasteB = scoreProductForUser(b, 5);
            const priceFactorA = 1000 / (Number(a.price) + 15);
            const priceFactorB = 1000 / (Number(b.price) + 15);
            const totalA = hasTaste ? (tasteA * 1.15 + priceFactorA * 2.2) : (priceFactorA * 3 + (interestData.sessionRoll * 5));
            const totalB = hasTaste ? (tasteB * 1.15 + priceFactorB * 2.2) : (priceFactorB * 3 + (interestData.sessionRoll * 5));
            return totalB - totalA;
        }));

    const pickedDeals = [];
    for (const p of dealRanked) {
        if (!usedLowStockImgs.has(p.img) && !pickedDeals.some(x => x.img === p.img)) {
            pickedDeals.push(p);
        }
        if (pickedDeals.length === 5) break;
    }
    const nextDealList = pickedDeals.length ? pickedDeals : dealRanked.slice(0, 5);
    const curDealIdx = readGlobalState("dealSlideIdx", 0) % Math.max(1, nextDealList.length);
    writeGlobalState("dealSlideList", nextDealList);
    writeGlobalState("dealSlideIdx", curDealIdx);

    paintSpotlightSlide("trends");
    paintSpotlightSlide("deals");
}

const spotlightIntervalId = setInterval(() => {
    if (document.visibilityState !== "visible" || isAnyOverlayOpen()) return;
    const pausedMap = readGlobalState("pausedMotionKind", { trends: false, deals: false });
    const tList = readGlobalState("trendSlideList", []);
    const dList = readGlobalState("dealSlideList", []);
    if (!pausedMap.trends && tList.length > 1) {
        const nextIdx = (readGlobalState("trendSlideIdx", 0) + 1) % tList.length;
        writeGlobalState("trendSlideIdx", nextIdx);
        paintSpotlightSlide("trends");
    }
    if (!pausedMap.deals && dList.length > 1) {
        const nextIdx = (readGlobalState("dealSlideIdx", 0) + 1) % dList.length;
        writeGlobalState("dealSlideIdx", nextIdx);
        paintSpotlightSlide("deals");
    }
}, 3200);

window.addEventListener("pagehide", () => {
    clearInterval(spotlightIntervalId);
    if (typeof stopCardAutoSlide === "function") stopCardAutoSlide();
    const tTimer = readGlobalState("toastTimer", null);
    if (tTimer) clearTimeout(tTimer);
    if (pushPillHideTimer) clearTimeout(pushPillHideTimer);
}, { once: true });

function setFeedMode(mode, btnEl) {
    const curCategory = readGlobalState("currentCategory", "all");
    writeGlobalState("currentFeedMode", mode || "for-you");
    document.querySelectorAll("#feedFilterPills .feed-pill-btn").forEach(b => b.classList.remove("active"));
    if (btnEl) btnEl.classList.add("active");
    renderProducts(curCategory);
}

function jumpToFeedMode(mode) {
    const targetBtn = document.querySelector(`#feedFilterPills .feed-pill-btn[data-mode="${mode}"]`);
    setFeedMode(mode, targetBtn);
    scrollToProductsTop();
}

function renderSideCategoriesList() {
    const container = document.getElementById("sideCategoriesList");
    if (!container) return;
    const catNamesMap = readGlobalState("CATEGORY_NAMES", {});
    const catThemeMeta = readGlobalState("CATEGORY_THEME_META", {});
    const catSubtitles = readGlobalState("CATEGORY_SUBTITLES", {});
    const curMerchant = readGlobalState("currentMerchant", "");
    const curCategory = readGlobalState("currentCategory", "all");

    const keys = Object.keys(catNamesMap);
    container.innerHTML = keys.map(catKey => {
        const isActive = !curMerchant && curCategory === catKey;
        const theme = catThemeMeta[catKey] || catThemeMeta.all || { bg: "#fff4ec", stroke: "#c86d2d" };
        const iconSvg = typeof buildCategoryGraphicSvg === "function" ? buildCategoryGraphicSvg(catKey, theme.stroke) : "";
        const descText = catSubtitles[catKey] || "";

        return `
            <button type="button"
                class="clean-cat-tile ${isActive ? "active" : ""}"
                onclick="selectCategoryFromDrawer('${catKey}')">
                <span class="clean-cat-top-row">
                    <span class="clean-cat-icon-badge" style="background:${theme.bg};" aria-hidden="true">${iconSvg}</span>
                    <span class="clean-cat-label">${escapeHtmlAttr(catNamesMap[catKey])}</span>
                </span>
                ${descText ? `<span class="clean-cat-desc">${escapeHtmlAttr(descText)}</span>` : ""}
            </button>
        `;
    }).join("");
}

function selectCategoryFromDrawer(catKey) {
    closeCategoriesDrawer();
    const topTab = document.querySelector(`.quick-top-tabs .quick-tab-item[data-quick="${catKey}"]`);
    document.querySelectorAll(".quick-top-tabs .quick-tab-item").forEach(el => el.classList.remove("active"));
    if (topTab) topTab.classList.add("active");
    filterByCategory(catKey, topTab || null, true);
}

function selectTopQuickTab(catKey, tabEl) {
    document.querySelectorAll(".quick-top-tabs .quick-tab-item").forEach(el => el.classList.remove("active"));
    if (tabEl) tabEl.classList.add("active");
    filterByCategory(catKey, tabEl, true);
}

function hydrateQuickTopTabsIcons() {
    if (typeof buildCategoryGraphicSvg !== "function") return;
    document.querySelectorAll(".quick-top-tabs .quick-tab-item").forEach(btn => {
        const catKey = btn.getAttribute("data-quick") || "all";
        if (btn.querySelector(".quick-tab-icon")) return;
        const span = document.createElement("span");
        span.className = "quick-tab-icon";
        span.innerHTML = buildCategoryGraphicSvg(catKey, "currentColor");
        btn.prepend(span);
    });
}

function updateActiveMerchantBanner() {
    const banner = document.getElementById("activeMerchantBanner");
    const nameEl = document.getElementById("merchantBannerName");
    const countEl = document.getElementById("merchantBannerCount");
    const avatarEl = document.getElementById("merchantAvatarInitial");
    if (!banner || !nameEl || !countEl) return;

    const prods = readGlobalState("PRODUCTS", []);
    const curMerchant = readGlobalState("currentMerchant", "");

    if (curMerchant) {
        document.body.classList.add("merchant-storefront-mode");
        const allMerchantProds = prods.filter(p => p.merchant === curMerchant);
        const visibleCount = currentFeedItems.length;
        nameEl.textContent = curMerchant;
        if (avatarEl) {
            const firstChar = Array.from(curMerchant.trim())[0] || "ت";
            const logoUrl = typeof getMerchantLogoUrl === "function" ? getMerchantLogoUrl(curMerchant) : "";
            if (logoUrl) {
                avatarEl.innerHTML = `<img src="${escapeHtmlAttr(logoUrl)}" alt="${escapeHtmlAttr(curMerchant)}" data-logo-step="0" onload="this.style.opacity='1'" onerror="handleMerchantLogoError(this, '${escapeHtmlAttr(firstChar)}')">`;
            } else {
                avatarEl.innerHTML = `<span class="merchant-logo-fallback-char">${escapeHtmlAttr(firstChar)}</span>`;
            }
        }
        countEl.textContent = `إجمالي منتجات التاجر: ${allMerchantProds.length} منتج${visibleCount !== allMerchantProds.length ? ` (المعروض حالياً: ${visibleCount})` : ""}`;
        banner.classList.add("visible");
        if (typeof renderMerchantInnerCategories === "function") renderMerchantInnerCategories(curMerchant);
    } else {
        document.body.classList.remove("merchant-storefront-mode");
        banner.classList.remove("visible");
        if (typeof renderMerchantInnerCategories === "function") renderMerchantInnerCategories("");
    }
}

function scrollToMerchantBannerNow(behavior = "smooth") {
    const banner =
        document.getElementById("activeMerchantBanner") ||
        document.getElementById("productsSectionHeading") ||
        document.getElementById("activeCategoryTitle") ||
        document.getElementById("productsGrid");
    if (!banner) return;

    const headerHeight = document.querySelector(".top-app-bar")?.getBoundingClientRect().height || 50;
    const quickTabs = document.querySelector(".quick-top-tabs");
    const quickTabsHeight = (quickTabs && quickTabs.offsetParent !== null)
        ? quickTabs.getBoundingClientRect().height
        : 0;
    const offset = headerHeight + quickTabsHeight + 12;

    const scrollRoot = document.scrollingElement || document.documentElement || document.body;
    const currentScroll = window.scrollY || (scrollRoot ? scrollRoot.scrollTop : 0) || 0;
    const rect = banner.getBoundingClientRect();
    const maxScroll = scrollRoot ? Math.max(0, scrollRoot.scrollHeight - window.innerHeight) : 0;
    const targetY = Math.max(0, Math.min(maxScroll, Math.round(rect.top + currentScroll - offset)));

    try {
        window.scrollTo({
            top: targetY,
            left: 0,
            behavior: behavior
        });
    } catch (e) {
        window.scrollTo(0, targetY);
    }

    let parent = banner.parentElement;
    while (parent && parent !== document.body && parent !== document.documentElement) {
        if (parent.scrollHeight > parent.clientHeight) {
            const style = window.getComputedStyle(parent);
            if (style.overflowY === "auto" || style.overflowY === "scroll" || style.overflowY === "overlay") {
                const pRect = parent.getBoundingClientRect();
                const bRect = banner.getBoundingClientRect();
                const innerTarget = Math.max(0, parent.scrollTop + (bRect.top - pRect.top) - offset);
                parent.scrollTo({ top: innerTarget, behavior: behavior });
            }
        }
        parent = parent.parentElement;
    }
}

function filterByMerchant(merchantName, shouldScroll = true) {
    if (!merchantName) return;
    writeGlobalState("currentMerchant", merchantName);
    writeGlobalState("currentCategory", "all");
    document.querySelectorAll(".quick-top-tabs .quick-tab-item").forEach(el => {
        el.classList.toggle("active", el.getAttribute("data-quick") === "all");
    });
    if (typeof renderMerchantsQuickStrip === "function") renderMerchantsQuickStrip();
    renderProducts("all");
    if (shouldScroll) {
        requestAnimationFrame(() => {
            scrollToMerchantBannerNow("smooth");
            setTimeout(() => scrollToMerchantBannerNow("smooth"), 90);
        });
    }
}

function clearMerchantFilter(shouldScroll = true) {
    const curCategory = readGlobalState("currentCategory", "all");
    writeGlobalState("currentMerchant", "");
    if (typeof renderMerchantsQuickStrip === "function") renderMerchantsQuickStrip();
    renderProducts(curCategory);
    if (shouldScroll) {
        requestAnimationFrame(() => scrollToProductsTop({ behavior: "smooth" }));
    }
}

function buildSkeletonCardHTML() {
    return `
        <div class="product-card skeleton-card" aria-hidden="true">
            <div class="product-img-box skeleton-shimmer"></div>
            <div class="product-details">
                <div>
                    <div class="skeleton-line skeleton-shimmer w-82 h-14"></div>
                    <div class="skeleton-line skeleton-shimmer w-45 h-18 mt-6"></div>
                    <div class="skeleton-line skeleton-shimmer w-65 h-12 mt-6"></div>
                </div>
                <div class="skeleton-line skeleton-shimmer w-100 h-34 mt-10 rounded-12"></div>
            </div>
        </div>
    `;
}

function showSkeletonGrid(count = 8) {
    const grid = document.getElementById("productsGrid");
    if (!grid) return;
    grid.innerHTML = Array.from({ length: count }, () => buildSkeletonCardHTML()).join("");
}

function buildProductCardHTML(product, isContinuation = false) {
    const catNamesMap = readGlobalState("CATEGORY_NAMES", {});
    const curMerchant = readGlobalState("currentMerchant", "");
    const wlIds = readGlobalState("wishlistIds", []);

    const imgs = typeof getProductImagesList === "function" ? getProductImagesList(product) : [normalizeProductImageUrl(product.img)].filter(Boolean);
    const primaryImg = imgs[0] || "";
    const hasMultipleImgs = imgs.length > 1;
    const displayPrice = formatPriceNumber(product.priceLabel || product.price);
    const hookText = product.desc || buildEngagingHookForProduct(product);
    const merchantName = product.merchant || "متجر كارامل";
    const cardId = isContinuation ? `cont-${product.id}-${feedCycle}` : `prod-${product.id}`;
    const btnId = isContinuation ? `cont-btn-${product.id}-${feedCycle}` : `btn-${product.id}`;
    const styleCls = product.cardStyle === "gold" ? " card-style-gold" : "";
    const isFav = Array.isArray(wlIds) && wlIds.includes(String(product.id));
    const badgeLabel = product.badge || (curMerchant ? merchantName : (catNamesMap[product.category] || ""));

    const multiImgControls = hasMultipleImgs ? `
        <button type="button" class="card-img-nav-btn prev" onclick="cycleCardImage(this, '${escapeHtmlAttr(product.id)}', -1, event)" aria-label="الصورة السابقة">›</button>
        <button type="button" class="card-img-nav-btn next" onclick="cycleCardImage(this, '${escapeHtmlAttr(product.id)}', 1, event)" aria-label="الصورة التالية">‹</button>
        <span class="card-img-counter" aria-hidden="true">1/${imgs.length}</span>
        <div class="card-img-dots" aria-hidden="true">
            ${imgs.map((_, i) => `<button type="button" class="card-img-dot ${i === 0 ? "active" : ""}" onclick="jumpCardImage(this, '${escapeHtmlAttr(product.id)}', ${i}, event)"></button>`).join("")}
        </div>
    ` : "";

    const isPrimarySoldOut = safeIsProductImageSoldOut(product, primaryImg);
    const imgTag = primaryImg
        ? `<span class="media-soldout-wrap ${isPrimarySoldOut ? "is-soldout" : ""}">
            <img src="${escapeHtmlAttr(primaryImg)}" alt="${escapeHtmlAttr(product.title)}" data-img-idx="0" data-retry-step="0" loading="lazy" decoding="async" onload="this.style.opacity='1'" onerror="handleProductImageError(this, '${escapeHtmlAttr(product.id)}')">
            ${isPrimarySoldOut ? `<span class="soldout-badge-overlay">نفدت الكمية</span>` : ""}
           </span>`
        : "";

    const merchantLogoUrl = typeof getMerchantLogoUrl === "function" ? getMerchantLogoUrl(merchantName) : "";
    const merchantFirstChar = Array.from(merchantName.trim())[0] || "ت";
    const merchantBadgeRow = `
        <div class="product-merchant-row">
            <button type="button" class="product-merchant-link" onclick="event.stopPropagation(); filterByMerchant('${escapeHtmlAttr(merchantName)}', true)" title="عرض منتجات ${escapeHtmlAttr(merchantName)}">
                <span class="merchant-mini-avatar" aria-hidden="true">
                    ${merchantLogoUrl
                        ? `<img src="${escapeHtmlAttr(merchantLogoUrl)}" alt="" data-logo-step="0" onload="this.style.opacity='1'" onerror="handleMerchantLogoError(this, '${escapeHtmlAttr(merchantFirstChar)}')">`
                        : `<span class="merchant-logo-fallback-char">${escapeHtmlAttr(merchantFirstChar)}</span>`}
                </span>
                <span class="merchant-mini-name">${escapeHtmlAttr(merchantName)}</span>
            </button>
        </div>
    `;

    return `
        <div class="product-card${styleCls}" id="${escapeHtmlAttr(cardId)}" data-product-id="${escapeHtmlAttr(product.id)}" onmouseenter="startCardAutoSlide(this, '${escapeHtmlAttr(product.id)}')" onmouseleave="stopCardAutoSlide()">
            ${badgeLabel ? `<span class="card-json-badge">${escapeHtmlAttr(badgeLabel)}</span>` : ""}
            <div class="card-top-actions">
                <button type="button" class="fav-toggle-btn ${isFav ? "active" : ""}" data-fav-id="${escapeHtmlAttr(product.id)}" aria-pressed="${isFav}" aria-label="إضافة للمفضلة" onclick="toggleProductFavorite('${escapeHtmlAttr(product.id)}', this, event)">
                    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path></svg>
                </button>
                <button type="button" class="share-icon-btn" data-share-id="${escapeHtmlAttr(product.id)}" title="مشاركة رابط المنتج" aria-label="مشاركة رابط المنتج" onclick="shareProductLink('${escapeHtmlAttr(product.id)}', event)">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="18" cy="5" r="3"></circle><circle cx="6" cy="12" r="3"></circle><circle cx="18" cy="19" r="3"></circle><line x1="8.59" y1="13.51" x2="15.42" y2="17.49"></line><line x1="15.41" y1="6.51" x2="8.59" y2="10.49"></line></svg>
                </button>
            </div>
            <div class="product-img-box" onclick="openCurrentCardPreview(this, '${escapeHtmlAttr(product.id)}')">
                ${imgTag}
                ${multiImgControls}
            </div>
            <div class="product-details">
                <div>
                    ${merchantBadgeRow}
                    <div class="product-title">${escapeHtmlAttr(product.title)}</div>
                    <div class="product-price-row">
                        <div class="product-price">${displayPrice}<span>جنيه</span></div>
                        ${product.subPrice ? `<span class="product-sub">${escapeHtmlAttr(product.subPrice)}</span>` : ""}
                    </div>
                    <div class="product-desc">${escapeHtmlAttr(hookText)}</div>
                </div>
                <div class="card-btns">
                    <button type="button" class="add-cart-btn" id="${escapeHtmlAttr(btnId)}" onclick="handleAddOrSelectOptions('${escapeHtmlAttr(product.id)}', '${escapeHtmlAttr(btnId)}', this)">+ أضف للسلة</button>
                </div>
            </div>
        </div>
    `;
}

let __lastBatchAppendTs = 0;

function appendNextFeedBatch() {
    const appending = readGlobalState("isAppendingBatch", false);
    if (appending) return;
    const nowTs = Date.now();
    if (nowTs - __lastBatchAppendTs < 220) return;
    const grid = document.getElementById("productsGrid");
    const sentinel = document.getElementById("feedSentinel");
    if (!grid) return;

    if (renderedCount >= currentFeedItems.length) {
        if (sentinel) {
            if (currentFeedItems.length > 0 && !isFullSelectionMode()) {
                sentinel.textContent = "اكتملت التوصيات — تصفح المزيد بالأسفل";
                renderContinuationAfterRecommendations();
            } else {
                sentinel.textContent = currentFeedItems.length > 0 ? `تم عرض جميع المنتجات (${currentFeedItems.length})` : "";
                clearContinuationAfterRecommendations();
            }
        }
        return;
    }

    __lastBatchAppendTs = Date.now();
    writeGlobalState("isAppendingBatch", true);
    const nextSlice = currentFeedItems.slice(renderedCount, renderedCount + BATCH_SIZE_SAFE);
    const tempDiv = document.createElement("div");
    tempDiv.innerHTML = nextSlice.map(p => buildProductCardHTML(p, false)).join("");
    const fragment = document.createDocumentFragment();
    while (tempDiv.firstChild) fragment.appendChild(tempDiv.firstChild);
    grid.appendChild(fragment);
    if (typeof hydrateCardsInteractivity === "function") hydrateCardsInteractivity(grid);
    renderedCount += nextSlice.length;
    writeGlobalState("isAppendingBatch", false);

    if (sentinel) {
        if (renderedCount < currentFeedItems.length) {
            sentinel.textContent = `معروض ${renderedCount} من ${currentFeedItems.length} — اسحب للأسفل للمزيد`;
        } else if (!isFullSelectionMode()) {
            sentinel.textContent = "اكتملت التوصيات — تصفح المزيد بالأسفل";
            renderContinuationAfterRecommendations();
        } else {
            sentinel.textContent = `تم عرض جميع المنتجات (${currentFeedItems.length})`;
            clearContinuationAfterRecommendations();
        }
    }
}

function clearContinuationAfterRecommendations() {
    const wrap = document.getElementById("continuationAfterRecommendations");
    if (wrap) wrap.innerHTML = "";
    continuationItems = [];
    continuationBatchIndex = 0;
    continuationCursor = 0;
}

function renderContinuationAfterRecommendations() {
    const wrap = document.getElementById("continuationAfterRecommendations");
    if (!wrap) return;
    if (isFullSelectionMode()) {
        clearContinuationAfterRecommendations();
        return;
    }

    const prods = readGlobalState("PRODUCTS", []);
    const wlIds = readGlobalState("wishlistIds", []);
    const favMode = readGlobalState("onlyFavoritesMode", false);
    const maxPrice = readGlobalState("currentMaxPrice", 0);

    const searchQuery = document.getElementById("homeSearchInput")?.value.trim() || "";
    const recommendedIds = new Set(currentFeedItems.map(p => p.id));
    let pool = prods.filter(p => !recommendedIds.has(p.id));
    if (favMode && Array.isArray(wlIds)) pool = pool.filter(p => wlIds.includes(String(p.id)));
    if (maxPrice > 0) {
        pool = maxPrice === 1001
            ? pool.filter(p => (Number(p.price) || 0) > 1000)
            : pool.filter(p => (Number(p.price) || 0) <= maxPrice);
    }
    if (searchQuery) pool = pool.filter(p => matchesSearchQuery(p, searchQuery));

    if (!pool.length) {
        clearContinuationAfterRecommendations();
        return;
    }

    feedCycle += 1;
    continuationItems = interleaveMerchantsSmartly(shuffleArray(pool));
    continuationBatchIndex = 1;
    continuationCursor = Math.min(CONTINUATION_STEP_SAFE, continuationItems.length);
    const initialSlice = continuationItems.slice(0, continuationCursor);

    wrap.innerHTML = `
        <section class="continuation-after-section" aria-label="اختيارات إضافية">
            <div class="continuation-after-header">
                <h3>اختيارات إضافية من المتجر</h3>
                <span class="smart-tag">مجموعة ${continuationBatchIndex}</span>
            </div>
            <div class="continuation-after-grid" id="continuationAfterGrid">
                ${initialSlice.map(p => buildProductCardHTML(p, true)).join("")}
            </div>
            <div class="continuation-load-more-wrap" id="continuationLoadMoreWrap">
                <button type="button" class="continuation-load-more-btn" onclick="loadMoreContinuationItems()">عرض المزيد من المتجر</button>
            </div>
        </section>
    `;
    if (typeof hydrateCardsInteractivity === "function") hydrateCardsInteractivity(wrap);
    syncContinuationButtonState();
}

function syncContinuationButtonState() {
    const loadMoreWrap = document.getElementById("continuationLoadMoreWrap");
    if (!loadMoreWrap) return;
    if (continuationCursor < continuationItems.length) {
        const remaining = continuationItems.length - continuationCursor;
        loadMoreWrap.innerHTML = `<button type="button" class="continuation-load-more-btn" onclick="loadMoreContinuationItems()">عرض المزيد من المتجر (${remaining} متبقي)</button>`;
    } else {
        loadMoreWrap.innerHTML = `<button type="button" class="continuation-load-more-btn" onclick="shuffleContinuationItems()">تبديل وتجديد المنتجات</button>`;
    }
}

function loadMoreContinuationItems() {
    const grid = document.getElementById("continuationAfterGrid");
    if (!grid) return;
    if (continuationCursor >= continuationItems.length) {
        shuffleContinuationItems();
        return;
    }
    const nextSlice = continuationItems.slice(continuationCursor, continuationCursor + CONTINUATION_STEP_SAFE);
    continuationCursor += nextSlice.length;
    const temp = document.createElement("div");
    temp.innerHTML = nextSlice.map(p => buildProductCardHTML(p, true)).join("");
    while (temp.firstChild) grid.appendChild(temp.firstChild);
    if (typeof hydrateCardsInteractivity === "function") hydrateCardsInteractivity(grid);
    syncContinuationButtonState();
}

function shuffleContinuationItems() {
    const grid = document.getElementById("continuationAfterGrid");
    const section = document.querySelector(".continuation-after-section");
    if (!grid || !continuationItems.length) return;
    feedCycle += 1;
    continuationBatchIndex += 1;
    continuationItems = interleaveMerchantsSmartly(shuffleArray(continuationItems));
    continuationCursor = Math.min(CONTINUATION_STEP_SAFE, continuationItems.length);
    const nextSlice = continuationItems.slice(0, continuationCursor);
    grid.innerHTML = nextSlice.map(p => buildProductCardHTML(p, true)).join("");
    if (typeof hydrateCardsInteractivity === "function") hydrateCardsInteractivity(grid);
    const badge = section?.querySelector(".smart-tag");
    if (badge) badge.textContent = `مجموعة ${continuationBatchIndex}`;
    syncContinuationButtonState();
    try { section.scrollIntoView({ behavior: "smooth", block: "nearest" }); } catch (e) {}
}

let __fallbackScrollBound = false;

function checkSentinelAndAppendFallback() {
    if (renderedCount >= currentFeedItems.length) return;
    if (readGlobalState("isAppendingBatch", false)) return;
    const sentinel = document.getElementById("feedSentinel");
    if (!sentinel) return;
    const rect = sentinel.getBoundingClientRect();
    if (rect.top <= window.innerHeight + 650) {
        appendNextFeedBatch();
    }
}

function setupInfiniteScrollObserver() {
    const sentinel = document.getElementById("feedSentinel");
    if (!sentinel) return;
    const obs = readGlobalState("feedObserver", null);
    if (obs && typeof obs.disconnect === "function") obs.disconnect();
    if ("IntersectionObserver" in window) {
        const nextObserver = new IntersectionObserver(entries => {
            entries.forEach(entry => {
                if (entry.isIntersecting && renderedCount < currentFeedItems.length) appendNextFeedBatch();
            });
        }, { root: null, rootMargin: "650px 0px", threshold: 0.01 });
        writeGlobalState("feedObserver", nextObserver);
        nextObserver.observe(sentinel);
    }
    if (!__fallbackScrollBound) {
        __fallbackScrollBound = true;
        window.addEventListener("scroll", checkSentinelAndAppendFallback, { passive: true });
        window.addEventListener("resize", checkSentinelAndAppendFallback, { passive: true });
        window.addEventListener("touchmove", checkSentinelAndAppendFallback, { passive: true });
    }
    setTimeout(checkSentinelAndAppendFallback, 120);
}

function renderProducts(category = "all", renderOptions = {}) {
    writeGlobalState("currentCategory", category);
    const prods = readGlobalState("PRODUCTS", []);
    const catNamesMap = readGlobalState("CATEGORY_NAMES", {});
    const curMerchant = readGlobalState("currentMerchant", "");
    const wlIds = readGlobalState("wishlistIds", []);
    const favMode = readGlobalState("onlyFavoritesMode", false);
    const maxPrice = readGlobalState("currentMaxPrice", 0);
    const sortMode = readGlobalState("currentSortMode", "smart");
    const feedMode = readGlobalState("currentFeedMode", "for-you");
    const loadingJson = readGlobalState("isLoadingJsonProducts", false);

    if (typeof applyCategoryPageMood === "function") applyCategoryPageMood(curMerchant ? "all" : category);
    const grid = document.getElementById("productsGrid");
    const titleEl = document.getElementById("activeCategoryTitle");
    const badgeEl = document.getElementById("resultsCountBadge");
    const sentinel = document.getElementById("feedSentinel");
    const summaryBar = document.getElementById("searchResultsSummaryBar");
    const summaryText = document.getElementById("searchResultsSummaryText");
    if (!grid) return;

    if (loadingJson && prods.length === 0) {
        if (titleEl) titleEl.textContent = "جاري تحميل منتجات المتجر...";
        if (badgeEl) badgeEl.textContent = "";
        if (sentinel) sentinel.textContent = "";
        showSkeletonGrid(8);
        return;
    }

    const searchQuery = document.getElementById("homeSearchInput")?.value.trim() || "";
    const hasSearch = searchQuery.length > 0;

    let basePool = prods;
    if (curMerchant) {
        basePool = basePool.filter(p => p.merchant === curMerchant);
    }

    if (typeof renderSmartPriceChips === "function") renderSmartPriceChips(basePool);

    let filtered = basePool;
    if (category && category !== "all") {
        filtered = filtered.filter(p => p.category === category || (Array.isArray(p.categories) && p.categories.includes(category)));
    }

    if (favMode && Array.isArray(wlIds)) {
        filtered = filtered.filter(p => wlIds.includes(String(p.id)));
    }

    if (maxPrice > 0) {
        filtered = maxPrice === 1001
            ? filtered.filter(p => (Number(p.price) || 0) > 1000)
            : filtered.filter(p => (Number(p.price) || 0) <= maxPrice);
    }

    let searchScores = null;
    if (hasSearch) {
        searchScores = new Map();
        filtered = filtered.filter(p => {
            const sc = getCachedSearchScore(p, searchQuery);
            if (sc > 0) {
                searchScores.set(p.id, sc);
                return true;
            }
            return false;
        });
    }

    const hasSpecificCategory = Boolean(category && category !== "all");

    if (feedMode === "deals") {
        filtered = [...filtered].sort((a, b) => (Number(a.price) || 0) - (Number(b.price) || 0));
    } else if (feedMode === "new") {
        filtered = [...filtered].reverse();
        if (!hasSpecificCategory && !curMerchant && !hasSearch) {
            filtered = interleaveMerchantsSmartly(filtered);
        }
    } else {
        filtered = [...filtered].sort((a, b) => scoreProductForUser(b, 1) - scoreProductForUser(a, 1));
        if (!hasSpecificCategory && !curMerchant && (!category || category === "all") && !hasSearch) {
            filtered = interleaveMerchantsSmartly(filtered);
        }
    }

    if (hasSearch && searchScores && sortMode === "smart") {
        filtered = [...filtered].sort((a, b) => (searchScores.get(b.id) || 0) - (searchScores.get(a.id) || 0));
    }

    if (sortMode === "price-asc") {
        filtered = [...filtered].sort((a, b) => (Number(a.price) || 0) - (Number(b.price) || 0));
    } else if (sortMode === "price-desc") {
        filtered = [...filtered].sort((a, b) => (Number(b.price) || 0) - (Number(a.price) || 0));
    }

    currentFeedItems = filtered;
    updateActiveMerchantBanner();

    const catLabel = catNamesMap[category] || "الكل";
    const modeLabel = feedMode === "deals" ? "أسعار اقتصادية" : (feedMode === "new" ? "مدخلات جديدة" : "من أجلك");

    if (titleEl) {
        if (curMerchant) {
            titleEl.textContent = category && category !== "all" ? `${curMerchant} — ${catLabel}` : `منتجات ${curMerchant}`;
        } else if (favMode) {
            titleEl.textContent = "المفضلة ♥";
        } else if (hasSearch) {
            titleEl.textContent = `نتائج البحث: "${searchQuery}"`;
        } else {
            titleEl.textContent = `${catLabel} — ${modeLabel}`;
        }
    }

    if (badgeEl) {
        badgeEl.textContent = "";
        badgeEl.style.display = "none";
    }

    if (summaryBar && summaryText) {
        if (hasSearch) {
            const suggestion = filtered.length === 0 ? getSmartQuerySuggestion(searchQuery) : "";
            const hintHtml = suggestion
                ? ` — هل تقصد: <button type="button" class="search-clear-inline-btn" onclick="applyQuickSearch('${escapeHtmlAttr(suggestion)}')">${escapeHtmlAttr(suggestion)}</button>`
                : "";
            summaryText.innerHTML = `نتائج البحث عن "<strong>${escapeHtmlAttr(searchQuery)}</strong>": <strong>${filtered.length}</strong> منتج${hintHtml}`;
            summaryBar.classList.add("visible");
        } else {
            summaryBar.classList.remove("visible");
        }
    }

    if (filtered.length === 0) {
        const suggestion = hasSearch ? getSmartQuerySuggestion(searchQuery) : "";
        const suggestionBtnHtml = suggestion
            ? `<button type="button" class="continuation-load-more-btn" onclick="applyQuickSearch('${escapeHtmlAttr(suggestion)}')">بحث عن "${escapeHtmlAttr(suggestion)}"</button>`
            : "";
        grid.innerHTML = `
            <div class="empty-state-box">
                <p class="empty-state-msg">لا توجد منتجات مطابقة لاختياراتك الحالية.</p>
                <div class="empty-state-actions">
                    ${suggestionBtnHtml}
                    <button type="button" class="continuation-load-more-btn" onclick="resetHomeFresh()">عرض كل المنتجات</button>
                </div>
            </div>`;
        if (sentinel) sentinel.textContent = "";
        clearContinuationAfterRecommendations();
        return;
    }

    const shouldPreserveScroll = Boolean(renderOptions && renderOptions.preserveScroll);
    const savedScrollY = shouldPreserveScroll
        ? (window.scrollY || (document.scrollingElement ? document.scrollingElement.scrollTop : 0) || 0)
        : 0;

    renderedCount = 0;
    const initialBatchSize = isFullSelectionMode() ? FULL_MODE_INITIAL_BATCH_SAFE : BATCH_SIZE_SAFE;
    const initialSlice = currentFeedItems.slice(0, initialBatchSize);
    grid.innerHTML = initialSlice.map(p => buildProductCardHTML(p, false)).join("");
    if (typeof hydrateCardsInteractivity === "function") hydrateCardsInteractivity(grid);
    renderedCount = initialSlice.length;

    if (shouldPreserveScroll && savedScrollY > 0) {
        const restorePos = () => {
            try {
                window.scrollTo({ top: savedScrollY, left: 0, behavior: "instant" });
            } catch (e) {
                window.scrollTo(0, savedScrollY);
            }
        };
        requestAnimationFrame(() => {
            restorePos();
            setTimeout(restorePos, 60);
        });
    }

    if (sentinel) {
        if (renderedCount < currentFeedItems.length) {
            sentinel.textContent = `معروض ${renderedCount} من ${currentFeedItems.length} — اسحب للأسفل للمزيد`;
        } else if (!isFullSelectionMode()) {
            sentinel.textContent = "اكتملت التوصيات — تصفح المزيد بالأسفل";
            renderContinuationAfterRecommendations();
        } else {
            sentinel.textContent = `تم عرض جميع المنتجات (${currentFeedItems.length})`;
            clearContinuationAfterRecommendations();
        }
    } else if (!isFullSelectionMode() && renderedCount >= currentFeedItems.length) {
        renderContinuationAfterRecommendations();
    }

    if (document.getElementById("catsDrawer")?.classList.contains("open")) {
        renderSideCategoriesList();
    }
    setupInfiniteScrollObserver();
}

function filterByCategory(category, tabElement, shouldScroll = true) {
    writeGlobalState("currentCategory", category);
    document.querySelectorAll(".quick-top-tabs .quick-tab-item").forEach(el => el.classList.remove("active"));
    if (tabElement) {
        tabElement.classList.add("active");
    } else {
        const matchedTab = document.querySelector(`.quick-top-tabs .quick-tab-item[data-quick="${category}"]`);
        if (matchedTab) matchedTab.classList.add("active");
    }

    renderProducts(category);

    if (shouldScroll) {
        const triggerScroll = () => {
            if (typeof isAnyOverlayOpen === "function" && isAnyOverlayOpen()) return;
            scrollToProductsTop({ behavior: "smooth", minDelta: 0, forceAlign: true });
        };
        requestAnimationFrame(() => {
            triggerScroll();
            setTimeout(triggerScroll, 90);
        });
    }
}

function resetHomeFresh() {
    closeAllOverlays();
    writeGlobalState("currentMerchant", "");
    writeGlobalState("currentCategory", "all");
    writeGlobalState("currentMaxPrice", 0);
    writeGlobalState("currentSortMode", "smart");
    writeGlobalState("onlyFavoritesMode", false);
    writeGlobalState("currentFeedMode", "for-you");
    interestData.sessionRoll = Math.random();

    const searchInput = document.getElementById("homeSearchInput");
    if (searchInput) searchInput.value = "";
    updateSearchCancelButton();
    if (typeof toggleHeaderSearchBar === "function") toggleHeaderSearchBar(false);

    const sortSelect = document.getElementById("productsSortSelect");
    if (sortSelect) sortSelect.value = "smart";

    document.querySelectorAll(".quick-top-tabs .quick-tab-item").forEach(el => {
        el.classList.toggle("active", el.getAttribute("data-quick") === "all");
    });
    document.querySelectorAll("#feedFilterPills .feed-pill-btn").forEach(b => {
        b.classList.toggle("active", b.getAttribute("data-mode") === "for-you");
    });

    if (typeof updateWishlistUI === "function") updateWishlistUI();
    if (typeof renderMerchantsQuickStrip === "function") renderMerchantsQuickStrip();
    renderSpotlightBoxes();
    renderProducts("all");
    window.scrollTo({ top: 0, behavior: "smooth" });
}

function scrollToProductsTop(options = {}) {
    const {
        behavior = "smooth",
        forceTop = false,
        minDelta = 0,
        forceAlign = true
    } = options;

    const anchorEl =
        document.getElementById("productsSectionHeading") ||
        document.getElementById("activeCategoryTitle") ||
        document.getElementById("productsGrid");

    if (forceTop || !anchorEl) {
        window.scrollTo({ top: 0, left: 0, behavior });
        return;
    }

    const headerHeight = document.querySelector(".top-app-bar")?.getBoundingClientRect().height || 50;
    const quickTabs = document.querySelector(".quick-top-tabs");
    const quickTabsHeight = (quickTabs && quickTabs.offsetParent !== null)
        ? quickTabs.getBoundingClientRect().height
        : 0;
    const offset = headerHeight + quickTabsHeight + 12;

    const scrollRoot = document.scrollingElement || document.documentElement || document.body;
    const currentScroll = window.scrollY || (scrollRoot ? scrollRoot.scrollTop : 0) || 0;
    const rect = anchorEl.getBoundingClientRect();
    const maxScroll = scrollRoot ? Math.max(0, scrollRoot.scrollHeight - window.innerHeight) : 0;
    const targetY = Math.max(0, Math.min(maxScroll, Math.round(rect.top + currentScroll - offset)));

    if (!forceAlign && Math.abs(currentScroll - targetY) < minDelta) return;

    try {
        window.scrollTo({
            top: targetY,
            left: 0,
            behavior: behavior
        });
    } catch (e) {
        window.scrollTo(0, targetY);
    }

    let parent = anchorEl.parentElement;
    while (parent && parent !== document.body && parent !== document.documentElement) {
        if (parent.scrollHeight > parent.clientHeight) {
            const style = window.getComputedStyle(parent);
            if (style.overflowY === "auto" || style.overflowY === "scroll" || style.overflowY === "overlay") {
                const pRect = parent.getBoundingClientRect();
                const aRect = anchorEl.getBoundingClientRect();
                const innerTarget = Math.max(0, parent.scrollTop + (aRect.top - pRect.top) - offset);
                parent.scrollTo({ top: innerTarget, behavior: behavior });
            }
        }
        parent = parent.parentElement;
    }
}

function findSizeOptionObject(product, selectedSize = "") {
    if (!product || !selectedSize || typeof getProductVariantConfig !== "function") return null;
    const cfg = getProductVariantConfig(product);
    if (!cfg || !Array.isArray(cfg.sizes)) return null;
    const targetNorm = normalizeText(selectedSize);
    return cfg.sizes.find(s => {
        const lbl = resolveSizeOptionLabel(s);
        return lbl === selectedSize || normalizeText(lbl) === targetNorm;
    }) || null;
}

function parseNumericValueSafe(val) {
    if (val === null || val === undefined || val === "") return 0;
    if (typeof val === "number") return Number.isFinite(val) ? val : 0;
    if (typeof parseNumericPrice === "function") {
        const parsed = parseNumericPrice(val);
        if (Number.isFinite(parsed) && parsed > 0) return parsed;
    }
    const num = Number(normalizeArabicDigits(String(val)).replace(/[^\d.]/g, ""));
    return Number.isFinite(num) ? num : 0;
}

function extractTierConfigFromJsonOption(product, sizeEntry, labelText = "") {
    const rawLabel = String(labelText || resolveSizeOptionLabel(sizeEntry) || "");
    const normLabel = normalizeArabicDigits(rawLabel);

    let basePrice = 0;
    let stepPrice = 0;
    let hasTierRule = false;

    const candidateObjects = [];
    if (sizeEntry && typeof sizeEntry === "object") candidateObjects.push(sizeEntry);
    if (sizeEntry && typeof sizeEntry === "object" && sizeEntry.wholesale && typeof sizeEntry.wholesale === "object") {
        candidateObjects.push(sizeEntry.wholesale);
    }
    if (product && typeof product === "object") {
        candidateObjects.push(product);
        if (product.wholesale && typeof product.wholesale === "object") {
            candidateObjects.push(product.wholesale);
        }
    }

    for (const obj of candidateObjects) {
        const directBase = parseNumericValueSafe(
            obj.totalPrice ?? obj.bundlePrice ?? obj.basePrice ?? obj.startPrice ?? obj.initialPrice ?? obj.firstPrice ?? obj.tierStart
        );
        const directStep = parseNumericValueSafe(
            obj.stepPrice ?? obj.incrementPrice ?? obj.increment ?? obj.addPrice ?? obj.extraPrice ?? obj.perStepPrice ?? obj.tierStep ?? (obj !== product ? (obj.unitPrice ?? obj.wholesaleUnitPrice) : 0)
        );
        if (directBase > 0 && directStep > 0 && directBase > directStep) {
            basePrice = directBase;
            stepPrice = directStep;
            hasTierRule = true;
            break;
        }
    }

    if (!hasTierRule) {
        const parenMatch = normLabel.match(/\(([^)]*?)(\d+(?:\.\d+)?)\s*(?:جنيه|ج\.م|ج)?\)/i);
        const parenVal = parenMatch && parenMatch[2] ? Number(parenMatch[2]) : 0;

        const stepMatch = normLabel.match(/سعر\s*الجمل[ةه]\s*[:\-]?\s*(\d+(?:\.\d+)?)/i)
            || normLabel.match(/(?:يزود|زيادة|كل\s*مر[ةه]|step|increment)\s*(?:ب|بمقدار|بقيمة)?\s*(\d+(?:\.\d+)?)/i);
        const stepVal = stepMatch && stepMatch[1] ? Number(stepMatch[1]) : 0;

        const isWholesaleLabel = /جمل[ةه]|wholesale/i.test(normLabel);
        if (isWholesaleLabel && parenVal > 0 && stepVal > 0 && parenVal > stepVal) {
            basePrice = parenVal;
            stepPrice = stepVal;
            hasTierRule = true;
        }
    }

    if (hasTierRule && basePrice > 0 && stepPrice > 0) {
        return {
            isTiered: true,
            basePrice,
            stepPrice
        };
    }

    return {
        isTiered: false,
        basePrice: 0,
        stepPrice: 0
    };
}

function extractExplicitPriceFromLabelText(labelText = "") {
    const normalized = normalizeArabicDigits(String(labelText || ""));
    const parenCurrencyMatch = normalized.match(/\(([^)]*?)(\d+(?:\.\d+)?)\s*(?:جنيه|ج\.م|ج)?\)/i);
    if (parenCurrencyMatch && parenCurrencyMatch[2]) {
        const val = Number(parenCurrencyMatch[2]);
        if (Number.isFinite(val) && val > 0) return val;
    }
    const currencyMatch = normalized.match(/(\d+(?:\.\d+)?)\s*(?:جنيه|ج\.م|ج)(?=$|\s|\))/i);
    if (currencyMatch && currencyMatch[1]) {
        const val = Number(currencyMatch[1]);
        if (Number.isFinite(val) && val > 0) return val;
    }
    return 0;
}

function resolveSizeOptionLabel(sizeEntry) {
    if (!sizeEntry) return "";
    if (typeof sizeEntry === "string") return sizeEntry;
    return sizeEntry.label || sizeEntry.name || sizeEntry.value || "";
}

function resolveSizeOptionPrice(sizeEntry, fallbackPrice = 0) {
    if (sizeEntry && typeof sizeEntry === "object") {
        const rawField = sizeEntry.price ?? sizeEntry.cost ?? sizeEntry.amount;
        const parsed = typeof parseNumericPrice === "function" ? parseNumericPrice(rawField) : Number(rawField);
        if (Number.isFinite(parsed) && parsed > 0) return parsed;
        const lbl = resolveSizeOptionLabel(sizeEntry);
        const fromLabel = extractExplicitPriceFromLabelText(lbl);
        if (fromLabel > 0) return fromLabel;
    } else if (typeof sizeEntry === "string") {
        const fromLabel = extractExplicitPriceFromLabelText(sizeEntry);
        if (fromLabel > 0) return fromLabel;
    }
    return Number(fallbackPrice) || 0;
}

function isWholesaleOptionLabel(selectedSize = "") {
    const raw = String(selectedSize || "").trim();
    if (!raw) return false;
    return /(?:^|\s|[^\u0621-\u064A])(?:جمله|جملة|wholesale)(?:\s|$|[^\u0621-\u064A])/i.test(raw);
}

function getWholesaleConfig(product, selectedSize = "") {
    if (!product) return null;

    const cfg = typeof getProductVariantConfig === "function" ? getProductVariantConfig(product) : null;
    if (cfg && Array.isArray(cfg.sizes) && selectedSize) {
        const matched = cfg.sizes.find(s => resolveSizeOptionLabel(s) === selectedSize);
        if (matched && typeof matched === "object" && matched.wholesale && typeof matched.wholesale === "object") {
            return matched.wholesale;
        }
    }

    if (product.wholesale && typeof product.wholesale === "object") {
        return product.wholesale;
    }

    return null;
}

function resolveWholesaleUnitPrice(ws, fallbackPrice = 0) {
    if (!ws || ws.enabled === false) return 0;
    const minQty = Math.max(1, Number(ws.minQty) || 1);
    const rawUnit = typeof parseNumericPrice === "function"
        ? parseNumericPrice(ws.unitPrice ?? ws.price)
        : Number(ws.unitPrice ?? ws.price);
    if (Number.isFinite(rawUnit) && rawUnit > 0) return rawUnit;

    const rawTotal = typeof parseNumericPrice === "function"
        ? parseNumericPrice(ws.totalPrice ?? ws.bundlePrice)
        : Number(ws.totalPrice ?? ws.bundlePrice);
    if (Number.isFinite(rawTotal) && rawTotal > 0) {
        return Number((rawTotal / minQty).toFixed(2));
    }

    const fb = Number(fallbackPrice) || 0;
    return fb > 0 ? fb : 0;
}

function resolveUnitPriceWithVariant(product, selectedSize, qty = 1) {
    const basePrice = Number(product?.price) || 0;
    const safeQty = Math.max(1, Number(qty) || 1);
    if (!product) return basePrice;

    const ws = getWholesaleConfig(product, selectedSize);
    const isWsSelected = isWholesaleOptionLabel(selectedSize);

    if (ws && ws.enabled !== false) {
        const minQty = Math.max(1, Number(ws.minQty) || 1);
        const wsUnit = resolveWholesaleUnitPrice(ws, 0);
        if ((isWsSelected || safeQty >= minQty) && wsUnit > 0) {
            return wsUnit;
        }
    }

    let optionPrice = 0;
    if (selectedSize) {
        const cfg = typeof getProductVariantConfig === "function" ? getProductVariantConfig(product) : null;
        const matched = cfg && Array.isArray(cfg.sizes)
            ? cfg.sizes.find(s => resolveSizeOptionLabel(s) === selectedSize)
            : null;

        if (matched) {
            const variantPrice = resolveSizeOptionPrice(matched, 0);
            if (variantPrice > 0) optionPrice = variantPrice;
        }

        if (!optionPrice) {
            const labelPrice = extractExplicitPriceFromLabelText(selectedSize);
            if (labelPrice > 0) optionPrice = labelPrice;
        }
    }

    if (isWsSelected) {
        if (ws && ws.enabled !== false) {
            const wsUnit = resolveWholesaleUnitPrice(ws, optionPrice || basePrice);
            if (wsUnit > 0) return wsUnit;
        }
        return optionPrice > 0 ? optionPrice : basePrice;
    }

    return optionPrice > 0 ? optionPrice : basePrice;
}

function computeLineTotalForItem(product, selectedSize, qty = 1, fallbackUnitPrice = null) {
    const safeQty = Math.max(1, Number(qty) || 1);
    const matchedSizeObj = findSizeOptionObject(product, selectedSize);
    const tierCfg = extractTierConfigFromJsonOption(product, matchedSizeObj || selectedSize, selectedSize);

    if (tierCfg.isTiered) {
        return Number((tierCfg.basePrice + ((safeQty - 1) * tierCfg.stepPrice)).toFixed(2));
    }

    const resolvedUnit = product
        ? resolveUnitPriceWithVariant(product, selectedSize, safeQty)
        : (Number(fallbackUnitPrice) || 0);
    const effectiveUnit = resolvedUnit > 0 ? resolvedUnit : (Number(fallbackUnitPrice) || 0);
    return Number((effectiveUnit * safeQty).toFixed(2));
}

function resolveEffectiveUnitPriceForQty(product, selectedSize, qty = 1, fallbackUnitPrice = null) {
    const safeQty = Math.max(1, Number(qty) || 1);
    const lineTotal = computeLineTotalForItem(product, selectedSize, safeQty, fallbackUnitPrice);
    return Number((lineTotal / safeQty).toFixed(2));
}

function getCartItemLineTotal(item) {
    if (!item) return 0;
    const qty = Math.max(1, Number(item.qty) || 1);
    const prods = readGlobalState("PRODUCTS", []);
    const prod = Array.isArray(prods) ? prods.find(p => p.id === item.id) : null;
    const fallbackUnit = item.unitPrice !== undefined ? Number(item.unitPrice) : (Number(item.price) || 0);
    if (prod) {
        return computeLineTotalForItem(prod, item.selectedSize, qty, fallbackUnit);
    }
    return Number((fallbackUnit * qty).toFixed(2));
}

function getCartTotals() {
    let distinctCount = cart.length;
    let totalPieces = 0;
    let totalAmount = 0;
    cart.forEach(item => {
        const qty = Math.max(1, Number(item.qty) || 1);
        totalPieces += qty;
        totalAmount += getCartItemLineTotal(item);
    });
    return { distinctCount, totalPieces, totalAmount: Number(totalAmount.toFixed(2)) };
}

function getOrderTotalAmount(order) {
    if (!order || !Array.isArray(order.items)) return 0;
    const total = order.items.reduce((sum, item) => sum + getCartItemLineTotal(item), 0);
    return Number(total.toFixed(2));
}

function getOrderTotalPieces(order) {
    if (!order || !Array.isArray(order.items)) return 0;
    return order.items.reduce((sum, item) => sum + (Math.max(1, Number(item.qty) || 1)), 0);
}

function generateOrderNumber() {
    const usedNumbers = new Set();
    [...activeOrders, ...receivedOrders].forEach(o => {
        const match = String(o.orderId || "").match(/CRM-(\d+)/i);
        if (match) usedNumbers.add(parseInt(match[1], 10));
    });
    let num = 101;
    while (usedNumbers.has(num)) num++;
    return `CRM-${num}`;
}

function setOrderAccordionExpanded(orderId, expanded) {
    if (!orderId) return;
    const expandedSet = readGlobalState("expandedOrderIds", new Set());
    if (expanded) expandedSet.add(orderId);
    else expandedSet.delete(orderId);
    writeGlobalState("expandedOrderIds", expandedSet);

    const card = document.querySelector(`.order-accordion-card[data-order-id="${safeEscapeCssId(orderId)}"]`);
    if (card) {
        card.classList.toggle("is-expanded", expanded);
        const trigger = card.querySelector(".order-number-trigger");
        if (trigger) trigger.setAttribute("aria-expanded", String(expanded));
    }
}

function toggleOrderAccordion(orderId) {
    if (!orderId) return;
    const expandedSet = readGlobalState("expandedOrderIds", new Set());
    setOrderAccordionExpanded(orderId, !expandedSet.has(orderId));
}

function renderActiveOrdersSection() {
    const container = document.getElementById("activeOrdersContainer");
    const badge = document.getElementById("activeOrdersCountBadge");
    const chip = document.getElementById("pendingOrdersPageChip");
    if (!container) return;

    const prods = readGlobalState("PRODUCTS", []);
    writeGlobalState("appendTargetOrderId", null);
    const expandedSet = readGlobalState("expandedOrderIds", new Set());

    if (badge) badge.textContent = String(activeOrders.length);
    if (chip) chip.textContent = `${activeOrders.length} طلب`;

    if (!activeOrders.length) {
        container.innerHTML = `<div class="active-orders-empty">لا توجد طلبات قيد التنفيذ حالياً.</div>`;
        return;
    }

    container.innerHTML = activeOrders.map(order => {
        const totalAmt = getOrderTotalAmount(order);
        const totalPcs = getOrderTotalPieces(order);
        const isExpanded = expandedSet.has(order.orderId);
        const stage = order.stage || (order.sentAt ? "confirmed" : "sent");
        const isConfirmedStage = stage === "confirmed";

        const itemsHtml = (order.items || []).map(item => {
            const optionTag = typeof resolveCartOptionShortTag === "function"
                ? resolveCartOptionShortTag(prods.find(p => p.id === item.id))
                : "المقاس";
            const optsText = [
                item.selectedSize ? `${optionTag}: ${item.selectedSize}` : "",
                item.selectedColor ? `لون: ${item.selectedColor}` : ""
            ].filter(Boolean).join(" | ");
            const safeItemImg = normalizeProductImageUrl(item.img);
            const safeQty = Math.max(1, Number(item.qty) || 1);
            const lineTotal = getCartItemLineTotal(item);
            const displayUnit = Number((lineTotal / safeQty).toFixed(2));
            return `
                <div class="active-order-item-row">
                    ${safeItemImg ? `<img src="${escapeHtmlAttr(safeItemImg)}" alt="${escapeHtmlAttr(item.title)}" onerror="handleProductImageError(this, '${escapeHtmlAttr(item.id)}')">` : ""}
                    <div class="active-order-item-meta">
                        <div class="cart-item-title">${escapeHtml(item.title)}</div>
                        ${optsText ? `<div class="cart-item-sub">${escapeHtml(optsText)}</div>` : ""}
                        ${item.note ? `<div class="cart-item-note">ملاحظة: ${escapeHtml(item.note)}</div>` : ""}
                        <div class="cart-item-sub">الكمية: ${safeQty} × ${escapeHtml(formatPriceNumber(displayUnit))} جنيه</div>
                    </div>
                    <div class="cart-item-price">${formatPriceNumber(lineTotal)} جنيه</div>
                </div>
            `;
        }).join("");

        return `
            <div class="order-accordion-card ${isExpanded ? "is-expanded" : ""}" data-order-id="${escapeHtmlAttr(order.orderId)}">
                <button type="button" class="order-number-trigger" aria-expanded="${isExpanded}" onclick="toggleOrderAccordion('${escapeHtmlAttr(order.orderId)}')">
                    <div>
                        <div class="order-id-row">
                            <span class="order-id-badge-label">رقم الأوردر</span>
                            <span class="order-id-code">${escapeHtmlAttr(order.orderId)}</span>
                            <span class="order-id-hint">${isExpanded ? "إخفاء التفاصيل" : "اضغط لعرض التفاصيل"}</span>
                        </div>
                        <div class="order-trigger-sub">${totalPcs} قطعة • ${escapeHtmlAttr(order.createdAtText || "")}</div>
                    </div>
                    <div class="order-trigger-right">
                        <span class="active-order-status-pill">مؤكد وقيد التنفيذ</span>
                        <span class="order-chevron-icon" aria-hidden="true">⌄</span>
                    </div>
                </button>
                <div class="order-accordion-panel">
                    <div class="order-stage-stepper">
                        <span class="order-stage-step done"><span class="order-stage-dot"></span>تم الإرسال</span>
                        <span class="order-stage-step ${isConfirmedStage ? "done" : ""}"><span class="order-stage-dot"></span>قيد التجهيز</span>
                        <span class="order-stage-step"><span class="order-stage-dot"></span>تم الاستلام</span>
                    </div>
                    <div class="active-order-head">
                        <span class="active-order-date">تفاصيل الأوردر ${escapeHtmlAttr(order.orderId)}</span>
                        <button type="button" class="order-copy-id-btn" onclick="copyOrderIdToClipboard('${escapeHtmlAttr(order.orderId)}')">نسخ الرقم</button>
                    </div>
                    <div class="active-order-items">${itemsHtml}</div>
                    <div class="active-order-total-line">
                        <span>إجمالي الأوردر (${totalPcs} قطعة):</span>
                        <strong>${formatPriceNumber(totalAmt)} جنيه</strong>
                    </div>
                    <div class="active-order-actions">
                        <button type="button" class="order-send-update-btn" onclick="sendOrderUpdateOnWhatsApp('${escapeHtmlAttr(order.orderId)}')">إرسال / تحديث واتساب</button>
                        <button type="button" class="order-received-btn" onclick="markOrderAsReceived('${escapeHtmlAttr(order.orderId)}')">تم الاستلام</button>
                        <button type="button" class="order-cancel-btn" onclick="cancelActiveOrder('${escapeHtmlAttr(order.orderId)}')">إلغاء الأوردر</button>
                    </div>
                </div>
            </div>
        `;
    }).join("");
}

function renderReceivedOrdersSection() {
    const container = document.getElementById("receivedOrdersContainer");
    const badge = document.getElementById("receivedOrdersCountBadge");
    const chip = document.getElementById("receivedOrdersPageChip");
    if (!container) return;

    const prods = readGlobalState("PRODUCTS", []);
    const expandedSet = readGlobalState("expandedOrderIds", new Set());

    if (badge) badge.textContent = String(receivedOrders.length);
    if (chip) chip.textContent = `${receivedOrders.length} طلب`;

    if (!receivedOrders.length) {
        container.innerHTML = `<div class="received-orders-empty">لا توجد أوردرات مستلمة بعد.</div>`;
        return;
    }

    const ordersHtml = receivedOrders.map(order => {
        const totalAmt = getOrderTotalAmount(order);
        const totalPcs = getOrderTotalPieces(order);
        const isExpanded = expandedSet.has(order.orderId);
        const itemsHtml = (order.items || []).map(item => {
            const optionTag = typeof resolveCartOptionShortTag === "function"
                ? resolveCartOptionShortTag(prods.find(p => p.id === item.id))
                : "المقاس";
            const optsText = [
                item.selectedSize ? `${optionTag}: ${item.selectedSize}` : "",
                item.selectedColor ? `لون: ${item.selectedColor}` : ""
            ].filter(Boolean).join(" | ");
            const safeQty = Math.max(1, Number(item.qty) || 1);
            const lineTotal = getCartItemLineTotal(item);
            const displayUnit = Number((lineTotal / safeQty).toFixed(2));
            return `
                <div class="received-order-item-row">
                    <div>
                        <div class="received-order-item-title">${escapeHtml(item.title)}</div>
                        ${optsText ? `<div class="received-order-item-sub">${escapeHtml(optsText)}</div>` : ""}
                        <div class="received-order-item-sub">الكمية: ${safeQty} × ${escapeHtml(formatPriceNumber(displayUnit))} جنيه</div>
                    </div>
                    <button type="button" class="received-reorder-btn" onclick="reorderItemToCart('${escapeHtmlAttr(order.orderId)}', '${escapeHtmlAttr(item.cartKey || "")}')">+ إعادة طلب</button>
                </div>
            `;
        }).join("");

        return `
            <div class="order-accordion-card ${isExpanded ? "is-expanded" : ""}" data-order-id="${escapeHtmlAttr(order.orderId)}">
                <button type="button" class="order-number-trigger" aria-expanded="${isExpanded}" onclick="toggleOrderAccordion('${escapeHtmlAttr(order.orderId)}')">
                    <div>
                        <div class="order-id-row">
                            <span class="order-id-badge-label">رقم الأوردر</span>
                            <span class="order-id-code">${escapeHtmlAttr(order.orderId)}</span>
                            <span class="order-id-hint">${isExpanded ? "إخفاء التفاصيل" : "اضغط لعرض التفاصيل"}</span>
                        </div>
                        <div class="order-trigger-sub">${totalPcs} قطعة • استُلم ${escapeHtmlAttr(order.receivedAtText || order.createdAtText || "")}</div>
                    </div>
                    <div class="order-trigger-right">
                        <span class="received-order-status-pill">تم الاستلام</span>
                        <span class="order-chevron-icon" aria-hidden="true">⌄</span>
                    </div>
                </button>
                <div class="order-accordion-panel">
                    <div class="order-stage-stepper">
                        <span class="order-stage-step done"><span class="order-stage-dot"></span>تم الإرسال</span>
                        <span class="order-stage-step done"><span class="order-stage-dot"></span>قيد التجهيز</span>
                        <span class="order-stage-step done"><span class="order-stage-dot"></span>تم الاستلام</span>
                    </div>
                    <div class="active-order-head">
                        <span class="active-order-date">أوردر مستلم ${escapeHtmlAttr(order.orderId)}</span>
                        <button type="button" class="order-copy-id-btn" onclick="copyOrderIdToClipboard('${escapeHtmlAttr(order.orderId)}')">نسخ الرقم</button>
                    </div>
                    <div class="active-order-items">${itemsHtml}</div>
                    <div class="active-order-total-line">
                        <span>إجمالي الأوردر (${totalPcs} قطعة):</span>
                        <strong>${formatPriceNumber(totalAmt)} جنيه</strong>
                    </div>
                </div>
            </div>
        `;
    }).join("");

    container.innerHTML = `${ordersHtml}<button type="button" class="received-clear-btn" onclick="clearReceivedOrdersHistory()">مسح سجل الأوردرات المستلمة</button>`;
}

function copyOrderIdToClipboard(orderId) {
    if (!orderId) return;
    if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(orderId).then(() => showCaramelToast(`تم نسخ رقم الأوردر ${orderId}`)).catch(() => showCaramelToast(`رقم الأوردر: ${orderId}`));
    } else showCaramelToast(`رقم الأوردر: ${orderId}`);
}

function startAppendToOrder(_orderId) {
    writeGlobalState("appendTargetOrderId", null);
    updateAppendModeBanner();
    showCaramelToast("الطلب مؤكد ولا يمكن إضافة أو تعديل منتجات عليه؛ يمكنك إنشاء طلب جديد.");
}

function cancelAppendToOrderMode() {
    writeGlobalState("appendTargetOrderId", null);
    updateAppendModeBanner();
    renderActiveOrdersSection();
}

function updateAppendModeBanner() {
    writeGlobalState("appendTargetOrderId", null);
    const banner = document.getElementById("appendOrderBanner");
    if (banner) banner.classList.add("is-hidden");
}

function appendProductDirectlyToActiveOrder() {
    writeGlobalState("appendTargetOrderId", null);
    return false;
}

function formatOrderItemLine(item, idx, includeImage = true) {
    const prods = readGlobalState("PRODUCTS", []);
    const qty = Math.max(1, Number(item.qty) || 1);
    const lineTotal = getCartItemLineTotal(item);
    const unitPrice = Number((lineTotal / qty).toFixed(2));
    const optionTag = typeof resolveCartOptionShortTag === "function"
        ? resolveCartOptionShortTag(prods.find(p => p.id === item.id))
        : "المقاس";
    const details = [
        item.selectedSize ? `${optionTag}: ${item.selectedSize}` : "",
        item.selectedColor ? `لون: ${item.selectedColor}` : "",
        item.note ? `ملاحظة: ${item.note}` : ""
    ].filter(Boolean).join(" | ");
    const imgPart = includeImage && item.img ? ` | صورة: ${item.img}` : "";
    return `${idx + 1}. ${item.title} (الكمية: ${qty} × ${formatPriceNumber(unitPrice)} جنيه = ${formatPriceNumber(lineTotal)} جنيه)${details ? ` [${details}]` : ""}${imgPart}`;
}

function buildWhatsAppOrderMessage({ headerTitle, orderId, customerName = "", customerPhone = "", customerAddress = "", locationUrl = "", items = [] }) {
    const lines = (items || []).map((item, idx) => formatOrderItemLine(item, idx, true));
    const totalPcs = (items || []).reduce((sum, it) => sum + (Math.max(1, Number(it.qty) || 1)), 0);
    const totalAmt = Number((items || []).reduce((sum, it) => sum + getCartItemLineTotal(it), 0).toFixed(2));

    let msg = `${headerTitle} رقم *${orderId}* من *متجر كارامل*:\n\n`;
    if (customerName) msg += `الاسم: ${customerName}\n`;
    if (customerPhone) msg += `رقم التواصل: ${customerPhone}\n`;
    if (customerAddress) msg += `العنوان: ${customerAddress}\n`;
    if (locationUrl) msg += `اللوكيشن: ${locationUrl}\n`;
    msg += `\nالمنتجات:\n${lines.join("\n")}\n\nإجمالي القطع: ${totalPcs}\nالإجمالي الكلي: ${formatPriceNumber(totalAmt)} جنيه`;
    return msg;
}

function buildOrderPayloadForSheets({
    orderId,
    customerName = "",
    customerPhone = "",
    customerAddress = "",
    locationUrl = "",
    items = [],
    action = "new_order",
    statusLabel = "طلب جديد مؤكد"
}) {
    const safeAction = String(action || "new_order");
    const safeStatus = String(statusLabel || (safeAction === "cancel_order" ? "ملغي من العميل" : "طلب جديد مؤكد"));
    const lines = (items || []).map((item, idx) => formatOrderItemLine(item, idx, true));
    const imageCodes = (items || [])
        .map((item, idx) => {
            const imgRef = item && item.img ? String(item.img).trim() : "";
            const prodRef = item && item.id ? String(item.id).trim() : "";
            const combined = [prodRef ? `كود: ${prodRef}` : "", imgRef ? `صورة: ${imgRef}` : ""].filter(Boolean).join(" | ");
            return combined ? `${idx + 1}. ${item.title || ""} (${combined})` : "";
        })
        .filter(Boolean);
    const totalPcs = (items || []).reduce((sum, it) => sum + (Math.max(1, Number(it.qty) || 1)), 0);
    const totalAmt = Number((items || []).reduce((sum, it) => sum + getCartItemLineTotal(it), 0).toFixed(2));
    const prefixNote = safeAction === "cancel_order" ? "[إلغاء أوردر من العميل]\n" : "";
    const itemsText = items && items.length
        ? `${prefixNote}${lines.join("\n")}\nالحالة: ${safeStatus}\nعدد القطع: ${totalPcs}`
        : `${prefixNote}الحالة: ${safeStatus}\nتم إلغاء الأوردر ${orderId} بواسطة العميل.`;
    const imagesSummaryText = imageCodes.length ? imageCodes.join("\n") : "لا توجد صور مرفقة";

    const structuredItems = (items || []).map((item, idx) => {
        const qty = Math.max(1, Number(item.qty) || 1);
        const lineTotal = getCartItemLineTotal(item);
        const unitPrice = Number((lineTotal / qty).toFixed(2));
        return {
            index: idx + 1,
            productId: String(item.id || ""),
            title: String(item.title || ""),
            qty,
            unitPrice,
            lineTotal,
            size: String(item.selectedSize || ""),
            color: String(item.selectedColor || ""),
            note: String(item.note || ""),
            imageCodeOrPath: String(item.img || ""),
            merchant: String(item.merchant || "متجر كارامل")
        };
    });

    return {
        action: safeAction,
        orderAction: safeAction,
        status: safeStatus,
        orderStatus: safeStatus,
        isCancelled: safeAction === "cancel_order",
        orderId: String(orderId || ""),
        customerName: String(customerName || ""),
        customerPhone: String(customerPhone || ""),
        customerAddress: String(customerAddress || ""),
        locationUrl: String(locationUrl || ""),
        itemsText,
        imagesSummaryText,
        orderItems: structuredItems,
        totalAmount: Number(totalAmt) || 0,
        totalPieces: Number(totalPcs) || 0,
        createdAtIso: new Date().toISOString()
    };
}

function getTargetOrdersWebAppUrl(payload = null) {
    const primaryUrl = typeof ORDERS_WEBAPP_URL === "string" ? ORDERS_WEBAPP_URL.trim() : "";
    const overrideUrl = readGlobalState("CARAMEL_ORDERS_WEBAPP_URL", "");
    const chosen = (typeof overrideUrl === "string" && overrideUrl.trim()) ? overrideUrl.trim() : primaryUrl;
    if (!chosen) return "";
    try {
        const u = new URL(chosen);
        if (payload && payload.orderId) u.searchParams.set("orderId", String(payload.orderId));
        if (payload && payload.action) u.searchParams.set("action", String(payload.action));
        if (payload && payload.customerPhone) u.searchParams.set("customerPhone", String(payload.customerPhone));
        return u.toString();
    } catch (e) {
        return chosen;
    }
}

function postPayloadViaFetch(url, jsonBodyStr, keepalive = false) {
    return fetch(url, {
        method: "POST",
        mode: "no-cors",
        redirect: "follow",
        keepalive: Boolean(keepalive),
        headers: {
            "Content-Type": "text/plain;charset=utf-8"
        },
        body: jsonBodyStr
    });
}

function postPayloadViaIframeForm(targetUrl, jsonBodyStr) {
    try {
        if (typeof document === "undefined" || !document.body) return false;
        const iframeName = `caramel_sheets_frame_${Date.now()}_${Math.floor(Math.random() * 10000)}`;
        const iframe = document.createElement("iframe");
        iframe.name = iframeName;
        iframe.style.display = "none";
        iframe.setAttribute("aria-hidden", "true");

        const form = document.createElement("form");
        form.method = "POST";
        form.action = targetUrl;
        form.target = iframeName;
        form.style.display = "none";

        const payloadInput = document.createElement("input");
        payloadInput.type = "hidden";
        payloadInput.name = "payload";
        payloadInput.value = jsonBodyStr;

        const dataInput = document.createElement("input");
        dataInput.type = "hidden";
        dataInput.name = "data";
        dataInput.value = jsonBodyStr;

        form.appendChild(payloadInput);
        form.appendChild(dataInput);
        document.body.appendChild(iframe);
        document.body.appendChild(form);
        form.submit();

        setTimeout(() => {
            try { form.remove(); } catch (e) {}
            try { iframe.remove(); } catch (e) {}
        }, 8000);
        return true;
    } catch (e) {
        return false;
    }
}

function postPayloadViaBeacon(targetUrl, jsonBodyStr) {
    try {
        if (typeof navigator !== "undefined" && typeof navigator.sendBeacon === "function") {
            const blob = new Blob([jsonBodyStr], { type: "text/plain;charset=utf-8" });
            return navigator.sendBeacon(targetUrl, blob);
        }
    } catch (e) {}
    return false;
}

function postPayloadViaJsonpGet(baseUrl, payloadObj) {
    try {
        if (typeof document === "undefined" || !document.body) return;
        const u = new URL(baseUrl);
        u.searchParams.set("payload", JSON.stringify(payloadObj));
        u.searchParams.set("_t", String(Date.now()));
        const script = document.createElement("script");
        script.src = u.toString();
        script.async = true;
        script.onload = () => { try { script.remove(); } catch (e) {} };
        script.onerror = () => { try { script.remove(); } catch (e) {} };
        document.body.appendChild(script);
        setTimeout(() => { try { script.remove(); } catch (e) {} }, 10000);
    } catch (e) {}
}

function sendOrderToGoogleSheetsAndEmail({
    orderId,
    customerName = "",
    customerPhone = "",
    customerAddress = "",
    locationUrl = "",
    items = [],
    action = "new_order",
    statusLabel = "طلب جديد مؤكد"
}) {
    const baseUrl = (typeof ORDERS_WEBAPP_URL === "string" ? ORDERS_WEBAPP_URL.trim() : "");
    const overrideUrl = readGlobalState("CARAMEL_ORDERS_WEBAPP_URL", "");
    const endpoint = (typeof overrideUrl === "string" && overrideUrl.trim()) ? overrideUrl.trim() : baseUrl;

    if (!endpoint) {
        console.warn("ORDERS_WEBAPP_URL غير مضبوط");
        return Promise.resolve(false);
    }

    const payload = buildOrderPayloadForSheets({
        orderId,
        customerName,
        customerPhone,
        customerAddress,
        locationUrl,
        items,
        action,
        statusLabel
    });

    const jsonBodyStr = JSON.stringify(payload);
    const urlWithParams = getTargetOrdersWebAppUrl(payload) || endpoint;

    const sendWithRetry = (attempt = 1) => {
        return postPayloadViaFetch(urlWithParams, jsonBodyStr, true)
            .then(() => {
                console.log("تم إرسال الأوردر إلى جوجل شيت بنجاح (محاولة " + attempt + "):", orderId, payload.action);
                return true;
            })
            .catch(err => {
                console.warn("فشل fetch في المحاولة " + attempt + "، جاري المحاولة البديلة:", err);
                postPayloadViaIframeForm(urlWithParams, jsonBodyStr);
                if (attempt < 2) {
                    return new Promise(resolve => {
                        setTimeout(() => {
                            postPayloadViaFetch(endpoint, jsonBodyStr, true)
                                .then(() => resolve(true))
                                .catch(() => {
                                    postPayloadViaJsonpGet(endpoint, payload);
                                    resolve(false);
                                });
                        }, 900);
                    });
                }
                postPayloadViaJsonpGet(endpoint, payload);
                return false;
            });
    };

    try {
        const fetchPromise = sendWithRetry(1);
        setTimeout(() => {
            postPayloadViaIframeForm(urlWithParams, jsonBodyStr);
        }, 350);

        if (typeof window !== "undefined") {
            const onPageHide = () => {
                postPayloadViaBeacon(urlWithParams, jsonBodyStr);
            };
            window.addEventListener("pagehide", onPageHide, { once: true });
            setTimeout(() => {
                try { window.removeEventListener("pagehide", onPageHide); } catch (e) {}
            }, 12000);
        }

        return fetchPromise;
    } catch (err) {
        console.error("استثناء أثناء إرسال الأوردر إلى جوجل شيت:", err);
        postPayloadViaIframeForm(urlWithParams, jsonBodyStr);
        return Promise.resolve(false);
    }
}

function sendOrderUpdateOnWhatsApp(orderId) {
    const order = activeOrders.find(o => o.orderId === orderId);
    if (!order) return;
    order.stage = "confirmed";
    order.sentAt = Date.now();
    order.updatedAtText = new Date().toLocaleString("ar-EG", { hour: "2-digit", minute: "2-digit", day: "numeric", month: "short" });
    saveActiveOrders();
    renderActiveOrdersSection();

    const customerName = (document.getElementById("checkoutCustomerName")?.value || order.customerName || "").trim();
    const customerPhone = (document.getElementById("checkoutCustomerPhone")?.value || order.customerPhone || "").trim();
    const customerAddress = (document.getElementById("checkoutCustomerAddress")?.value || order.customerAddress || "").trim();
    const locUrl = customerLocationCoords ? `https://maps.google.com/?q=${customerLocationCoords.lat},${customerLocationCoords.lng}` : (order.locationUrl || "");

    const msg = buildWhatsAppOrderMessage({
        headerTitle: "متابعة / تحديث أوردر",
        orderId: order.orderId,
        customerName,
        customerPhone,
        customerAddress,
        locationUrl: locUrl,
        items: order.items || []
    });
    safeLaunchWhatsApp(`https://wa.me/${getSafeWhatsAppNumber()}?text=${encodeURIComponent(msg)}`);
}

function markOrderAsReceived(orderId) {
    const idx = activeOrders.findIndex(o => o.orderId === orderId);
    if (idx === -1) return;
    const [order] = activeOrders.splice(idx, 1);
    order.stage = "received";
    order.receivedAtText = new Date().toLocaleString("ar-EG", { hour: "2-digit", minute: "2-digit", day: "numeric", month: "short" });
    receivedOrders.unshift(order);

    const expandedSet = readGlobalState("expandedOrderIds", new Set());
    expandedSet.add(order.orderId);
    writeGlobalState("expandedOrderIds", expandedSet);

    if (readGlobalState("appendTargetOrderId", null) === orderId) {
        writeGlobalState("appendTargetOrderId", null);
        updateAppendModeBanner();
    }
    saveActiveOrders();
    saveReceivedOrders();
    updateCartUI();
    switchCartOrdersTab("received");
    showCaramelToast(`تم نقل الأوردر ${orderId} إلى الأوردرات المستلمة`);
}

function cancelActiveOrder(orderId) {
    const idx = activeOrders.findIndex(o => o.orderId === orderId);
    if (idx === -1) return;
    openConfirmModal("إلغاء الأوردر", `هل تريد إلغاء الأوردر ${orderId} وإرسال إشعار الإلغاء؟`, () => {
        const [cancelledOrder] = activeOrders.splice(idx, 1);
        const expandedSet = readGlobalState("expandedOrderIds", new Set());
        expandedSet.delete(orderId);
        writeGlobalState("expandedOrderIds", expandedSet);

        writeGlobalState("appendTargetOrderId", null);
        updateAppendModeBanner();
        saveActiveOrders();
        updateCartUI();

        const customerName = (document.getElementById("checkoutCustomerName")?.value || cancelledOrder?.customerName || "").trim();
        const customerPhone = (document.getElementById("checkoutCustomerPhone")?.value || cancelledOrder?.customerPhone || "").trim();
        const customerAddress = (document.getElementById("checkoutCustomerAddress")?.value || cancelledOrder?.customerAddress || "").trim();
        const locationUrl = customerLocationCoords
            ? `https://maps.google.com/?q=${customerLocationCoords.lat},${customerLocationCoords.lng}`
            : (cancelledOrder?.locationUrl || "");

        sendOrderToGoogleSheetsAndEmail({
            orderId: cancelledOrder?.orderId || orderId,
            customerName,
            customerPhone,
            customerAddress,
            locationUrl,
            items: cancelledOrder?.items || [],
            action: "cancel_order",
            statusLabel: "ملغي من العميل"
        });

        showCaramelToast(`تم إلغاء الأوردر ${orderId} وإرسال إشعار الإلغاء ✓`);
    }, "نعم، إلغاء");
}

function reorderItemToCart(orderId, cartKey) {
    const prods = readGlobalState("PRODUCTS", []);
    const order = receivedOrders.find(o => o.orderId === orderId);
    if (!order) return;
    const item = (order.items || []).find(it => (it.cartKey || "") === cartKey);
    if (!item) return;
    const prod = prods.find(p => p.id === item.id) || { id: item.id, title: item.title, price: item.price, img: item.img, merchant: item.merchant };
    addToCart(prod, null, null, item.qty || 1, item.selectedSize || "", item.selectedColor || "", item.note || "", item.img || "");
    switchCartOrdersTab("cart");
}

function clearReceivedOrdersHistory() {
    if (!receivedOrders.length) return;
    openConfirmModal("مسح السجل", "هل تريد مسح سجل الأوردرات المستلمة بالكامل؟", () => {
        receivedOrders = [];
        saveReceivedOrders();
        renderReceivedOrdersSection();
        showCaramelToast("تم مسح سجل الأوردرات المستلمة");
    }, "مسح");
}

let customerLocationCoords = null;

function setCustomerLocationStatus(text, isLocated = false, previewText = "") {
    const btn = document.getElementById("cartLocationBtn");
    const btnText = document.getElementById("cartLocationBtnText");
    const clearBtn = document.getElementById("cartLocationClearBtn");
    const preview = document.getElementById("cartLocationPreview");
    if (btnText) btnText.textContent = text;
    if (btn) btn.classList.toggle("located", isLocated);
    if (clearBtn) clearBtn.classList.toggle("visible", isLocated);
    if (preview) {
        if (previewText) {
            preview.textContent = previewText;
            preview.classList.remove("is-hidden");
        } else {
            preview.textContent = "";
            preview.classList.add("is-hidden");
        }
    }
}

function requestCustomerLocation() {
    if (!navigator.geolocation) {
        showCaramelToast("المتصفح لا يدعم تحديد الموقع الجغرافي");
        return;
    }
    setCustomerLocationStatus("جاري تحديد موقعك...", false, "");
    navigator.geolocation.getCurrentPosition(
        pos => {
            const lat = Number(pos.coords.latitude.toFixed(6));
            const lng = Number(pos.coords.longitude.toFixed(6));
            customerLocationCoords = { lat, lng };
            const mapsLink = `https://maps.google.com/?q=${lat},${lng}`;
            setCustomerLocationStatus("تم تحديد الموقع بنجاح ✓", true, `رابط اللوكيشن: ${mapsLink}`);
            showCaramelToast("تم إرفاق موقعك الجغرافي بنجاح!");
        },
        err => {
            customerLocationCoords = null;
            let msg = "تعذر الوصول للموقع، تأكد من تفعيل GPS والصلاحيات";
            if (err && err.code === 1) msg = "تم رفض صلاحية الوصول للموقع";
            setCustomerLocationStatus("تحديد موقعي الحالي (اللوكيشن)", false, "");
            showCaramelToast(msg);
        },
        { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
    );
}

function clearCustomerLocation() {
    customerLocationCoords = null;
    setCustomerLocationStatus("تحديد موقعي الحالي (اللوكيشن)", false, "");
    showCaramelToast("تم إلغاء اللوكيشن");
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

    const itemKey = `${product.id}__${selectedSize || ""}__${selectedColor || ""}__${chosenImg}`;
    const existingItem = cart.find(item => (item.cartKey || item.id) === itemKey && (item.note || "") === (note || ""));
    if (existingItem) {
        const nextQty = (Number(existingItem.qty) || 1) + addQty;
        existingItem.qty = nextQty;
        const lineTotal = computeLineTotalForItem(product, selectedSize, nextQty, existingItem.price);
        existingItem.price = Number((lineTotal / nextQty).toFixed(2));
        existingItem.unitPrice = existingItem.price;
        if (chosenImg) existingItem.img = chosenImg;
    } else {
        const lineTotal = computeLineTotalForItem(product, selectedSize, addQty);
        const unitPrice = Number((lineTotal / addQty).toFixed(2));
        cart.push({
            id: product.id,
            cartKey: itemKey,
            title: product.title,
            price: unitPrice,
            unitPrice,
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
    const fallbackUnit = item.unitPrice !== undefined ? Number(item.unitPrice) : (Number(item.price) || 0);
    const lineTotal = computeLineTotalForItem(product, item.selectedSize, qty, fallbackUnit);
    const unit = Number((lineTotal / qty).toFixed(2));
    item.price = unit;
    item.unitPrice = unit;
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
        const safeQty = Math.max(1, Number(item.qty) || 1);
        const lineTotal = getCartItemLineTotal(item);
        const unitPrice = Number((lineTotal / safeQty).toFixed(2));
        const opts = [
            item.selectedSize ? `${optionTag}: ${item.selectedSize}` : "",
            item.selectedColor ? `لون: ${item.selectedColor}` : "",
            item.note ? `ملاحظة: ${item.note}` : ""
        ].filter(Boolean).join(" | ");
        return `${i + 1}. ${item.title} (${safeQty} × ${formatPriceNumber(unitPrice)} ج = ${formatPriceNumber(lineTotal)} ج)${opts ? ` — ${opts}` : ""}`;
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

    sendOrderToGoogleSheetsAndEmail({
        orderId,
        customerName,
        customerPhone,
        customerAddress,
        locationUrl,
        items: snapshotItems,
        action: "new_order",
        statusLabel: "طلب جديد مؤكد"
    });

    cart = [];
    saveCart();
    updateCartUI();
    switchCartOrdersTab("pending");
    showCaramelToast(`تم تسجيل الطلب ${orderId} وإرسال الإشعار بنجاح ✓`);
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

// ============================================================================
// FAST LIVE CATALOG SYNC FOR ACTIVE VISITORS (SCROLL-SAFE, NO ABRUPT JUMP)
// ============================================================================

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
        // Silent failure during background polling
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
