// ============================================================================
// 03a-feed-search-catalog.js — FEED, SEARCH, RANKING, SPOTLIGHTS & CATALOG
// ============================================================================

let currentFeedItems = [];
let renderedCount = 0;
let feedCycle = 0;
let continuationItems = [];
let continuationBatchIndex = 0;
let continuationCursor = 0;
let interestData = { categories: {}, keywords: {}, seenIds: [], sessionRoll: Math.random() };

const INTEREST_STORAGE_KEY_SAFE = typeof INTEREST_STORAGE_KEY === "string" && INTEREST_STORAGE_KEY.trim()
    ? INTEREST_STORAGE_KEY
    : "caramel_interest_v1";
const PRODUCT_RATINGS_STORAGE_KEY = "caramel_product_user_ratings_v1";
const BATCH_SIZE_SAFE = typeof BATCH_SIZE === "number" && BATCH_SIZE > 0 ? BATCH_SIZE : 12;
const FULL_MODE_INITIAL_BATCH_SAFE = typeof FULL_MODE_INITIAL_BATCH === "number" && FULL_MODE_INITIAL_BATCH > 0
    ? FULL_MODE_INITIAL_BATCH
    : 24;
const CONTINUATION_STEP_SAFE = typeof CONTINUATION_STEP === "number" && CONTINUATION_STEP > 0
    ? CONTINUATION_STEP
    : 12;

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

if (typeof readGlobalState !== "function") {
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
}

if (typeof writeGlobalState !== "function") {
    function writeGlobalState(name, value) {
        try {
            if (typeof window !== "undefined") {
                window[name] = value;
            }
        } catch (e) {}
    }
}

if (typeof safeEscapeCssId !== "function") {
    function safeEscapeCssId(val) {
        const str = String(val || "");
        if (typeof CSS !== "undefined" && typeof CSS.escape === "function") {
            return CSS.escape(str);
        }
        return str.replace(/([!"#$%&'()*+,./:;<=>?@[\\\]^`{|}~])/g, "\\$1");
    }
}

if (typeof safeIsProductImageSoldOut !== "function") {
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
}

if (typeof safeSyncSoldOutOverlay !== "function") {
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
}

function isFullSelectionMode() {
    const curMerchant = readGlobalState("currentMerchant", "");
    const curCategory = readGlobalState("currentCategory", "all");
    return Boolean(curMerchant) || Boolean(curCategory && curCategory !== "all");
}

if (typeof handleProductImageError !== "function") {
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
            const cleanPath = currentSrc.replace(/^\.?\/+/, "");
            const owner = GITHUB_MERCHANTS_CONFIG.owner || "Caramelstoresuez";
            const repo = GITHUB_MERCHANTS_CONFIG.repo || "Carmelastore";
            const branch = GITHUB_MERCHANTS_CONFIG.branch || "main";
            imgEl.src = `https://raw.githubusercontent.com/${owner}/${repo}/${branch}/${cleanPath}`;
            return;
        }

        imgEl.style.opacity = "0.18";
        imgEl.setAttribute("data-broken", "1");
    }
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

// ============================================================================
// PRODUCT RATINGS & CARD RATING HELPERS
// ============================================================================

function loadStoredProductRatings() {
    try {
        const raw = localStorage.getItem(PRODUCT_RATINGS_STORAGE_KEY);
        if (!raw) return {};
        const parsed = JSON.parse(raw);
        return parsed && typeof parsed === "object" ? parsed : {};
    } catch (e) {
        return {};
    }
}

function saveStoredProductRatings(map) {
    try {
        localStorage.setItem(PRODUCT_RATINGS_STORAGE_KEY, JSON.stringify(map || {}));
    } catch (e) {}
}

function getProductRatingSummary(product) {
    if (!product) {
        return { average: 0, count: 0, userStars: 0, hasRating: false };
    }
    const pid = String(product.id || "");
    const storedMap = loadStoredProductRatings();
    const userStars = Math.max(0, Math.min(5, Math.round(Number(storedMap[pid] || 0))));

    const baseRating = Number(product.rating ?? product.stars ?? product.avgRating ?? 0);
    const baseCount = Math.max(0, Math.round(Number(product.ratingCount ?? product.reviewsCount ?? (baseRating > 0 ? 1 : 0))));

    if (baseRating > 0 && baseCount > 0) {
        if (userStars > 0) {
            const totalSum = baseRating * baseCount + userStars;
            const totalCount = baseCount + 1;
            const avg = Math.round((totalSum / totalCount) * 10) / 10;
            return { average: avg, count: totalCount, userStars, hasRating: true };
        }
        return {
            average: Math.round(baseRating * 10) / 10,
            count: baseCount,
            userStars: 0,
            hasRating: true
        };
    }

    if (userStars > 0) {
        return { average: userStars, count: 1, userStars, hasRating: true };
    }

    return { average: 0, count: 0, userStars: 0, hasRating: false };
}

function buildProductCardRatingRowHtml(product) {
    if (!product || !product.id) return "";
    const pid = String(product.id);
    const info = getProductRatingSummary(product);
    const activeRounded = info.userStars > 0 ? info.userStars : Math.round(info.average);

    const starsButtons = [1, 2, 3, 4, 5].map(starVal => {
        const filled = starVal <= activeRounded;
        return `<button type="button"
            class="product-card-star-btn ${filled ? "is-filled" : ""}"
            onclick="event.stopPropagation(); rateProductFromCard('${escapeHtmlAttr(pid)}', ${starVal}, event)"
            aria-label="تقييم ${starVal} من 5"
            title="تقييم ${starVal} نجوم"
            style="border:none;background:transparent;padding:0 1px;cursor:pointer;font-size:13px;line-height:1;color:${filled ? "#f59e0b" : "#d1d5db"};">${filled ? "★" : "☆"}</button>`;
    }).join("");

    const labelText = info.hasRating
        ? `${info.average.toFixed(1)} (${info.count})`
        : "قيّم المنتج";

    return `
        <div class="product-card-rating-row" data-product-rating-id="${escapeHtmlAttr(pid)}" onclick="event.stopPropagation()" style="display:flex;align-items:center;gap:4px;margin:4px 0 2px;flex-wrap:wrap;">
            <span class="product-card-stars-group" style="display:inline-flex;align-items:center;direction:ltr;">${starsButtons}</span>
            <span class="product-card-rating-text" style="font-size:11px;color:#6b7280;font-weight:600;">${escapeHtmlAttr(labelText)}</span>
        </div>
    `;
}

function rateProductFromCard(productId, stars, event) {
    if (event) {
        event.preventDefault();
        event.stopPropagation();
    }
    const pid = String(productId || "");
    const cleanStars = Math.max(1, Math.min(5, Math.round(Number(stars) || 0)));
    if (!pid || !cleanStars) return;

    const storedMap = loadStoredProductRatings();
    storedMap[pid] = cleanStars;
    saveStoredProductRatings(storedMap);

    const prods = readGlobalState("PRODUCTS", []);
    const product = prods.find(p => String(p.id) === pid);
    if (product) {
        trackProductInterest(product, 1.5, false);
        const updatedHtml = buildProductCardRatingRowHtml(product);
        const selector = `.product-card-rating-row[data-product-rating-id="${safeEscapeCssId(pid)}"]`;
        document.querySelectorAll(selector).forEach(el => {
            el.outerHTML = updatedHtml;
        });
    }

    if (typeof showToast === "function") {
        showToast(`تم تسجيل تقييمك (${cleanStars} ★) للمنتج`);
    }
}

function resolveMerchantCardRatingHtml(merchantName) {
    if (typeof syncUserRatingsIntoMerchantHub === "function") {
        try {
            syncUserRatingsIntoMerchantHub();
        } catch (e) {}
    }
    if (typeof buildMerchantRatingHtml === "function") {
        const html = buildMerchantRatingHtml(merchantName, true);
        if (html) return html;
    }
    if (typeof getMerchantRatingInfo === "function") {
        const info = getMerchantRatingInfo(merchantName);
        if (info && info.hasRating) {
            return `<span class="merchant-rating-chip compact" title="تقييم التاجر ${info.average.toFixed(1)} من 5 (${info.count})"><span class="merchant-rating-star">★</span><span>${info.average.toFixed(1)}</span></span>`;
        }
    }
    return "";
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
    "ترندات": ["ترند", "trends", "trend", "الترندات", "الترند", "رائج", "مشهور"],
    "ترند": ["ترندات", "trends", "trend", "الترندات", "الترند", "رائج"],
    "trends": ["ترندات", "ترند", "trend", "الترندات", "الترند"],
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
    if (typeof searchScoreCache !== "undefined" && searchScoreCache && typeof searchScoreCache.clear === "function") {
        searchScoreCache.clear();
    }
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
    const activeCart = Array.isArray(cart) ? cart : readGlobalState("cart", []);
    const set = new Set();
    activeCart.forEach(ci => {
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
    const idStr = String(product.id || "0");
    const lastCharCode = idStr.charCodeAt(idStr.length - 1) || 0;
    const dynamicJitter = ((lastCharCode * 13 + seedOffset * 17 + Math.floor(interestData.sessionRoll * 100)) % 9) * 0.8;
    const total = catScore + kwScore + freshnessBonus + dynamicJitter;
    if (userScoreCache.size > 5000) userScoreCache.clear();
    userScoreCache.set(cacheKey, total);
    return total;
}

function buildEngagingHookForProduct(product) {
    if (!product) return "اختيار عملي ومناسب ليك من متجر كارامل.";
    if (product.category === "trends" || (Array.isArray(product.categories) && product.categories.includes("trends"))) return "من أحدث الترندات المطلوبة حالياً في متجر كارامل.";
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

function getMerchantControlPriority(product) {
    if (!product || typeof product !== "object") return 0;
    const rawPriority = product.priority ?? product.pinPriority ?? product.sortOrder ?? product.rank;
    const numPriority = Number(rawPriority);
    if (Number.isFinite(numPriority) && numPriority !== 0) return numPriority;
    if (product.pin === true || product.pinned === true || product.isPinned === true) return 100;
    return 0;
}

function compareByMerchantControl(a, b) {
    const prioA = getMerchantControlPriority(a);
    const prioB = getMerchantControlPriority(b);
    if (prioA !== prioB) return prioB - prioA;
    const pinA = (a && (a.pin === true || a.pinned === true || a.isPinned === true)) ? 1 : 0;
    const pinB = (b && (b.pin === true || b.pinned === true || b.isPinned === true)) ? 1 : 0;
    if (pinA !== pinB) return pinB - pinA;
    return 0;
}

function getLatestProductImage(product) {
    if (!product) return "";
    const imgs = typeof getProductImagesList === "function"
        ? getProductImagesList(product)
        : [normalizeProductImageUrl(product.img)].filter(Boolean);
    if (!imgs.length) return "";
    return imgs[imgs.length - 1];
}

function matchesSpotlightTarget(product, targetKind) {
    if (!product || typeof product !== "object") return false;
    const spotlightVal = String(product.spotlight || product.spotlights || "").trim().toLowerCase();
    if (spotlightVal === "both") return true;
    if (targetKind === "trends") {
        if (spotlightVal === "trends" || spotlightVal === "trend") return true;
        if (product.trend === true || product.isTrend === true) return true;
        return false;
    }
    if (targetKind === "deals") {
        if (spotlightVal === "deals" || spotlightVal === "deal") return true;
        if (product.deal === true || product.isDeal === true) return true;
        return false;
    }
    return false;
}

function hasEconomicBadgeOrTag(product) {
    if (!product || typeof product !== "object") return false;
    if (matchesSpotlightTarget(product, "deals")) return true;
    const normFn = typeof normalizeText === "function" ? normalizeText : (s => String(s || "").toLowerCase());
    const tagText = normFn(`${product.badge || ""} ${product.tag || ""} ${product.label || ""} ${product.subPrice || ""} ${product.priceLabel || ""}`);
    return /(اقتصادي|اقتصادية|عرض|عروض|تخفيض|تخفيضات|خصم|وفر|رخيص|سعر مميز|deal|sale|offer|promo)/i.test(tagText);
}

function resolveEffectiveDealPriceValue(product) {
    if (!product || typeof product !== "object") return Infinity;
    const directPrice = Number(product.price);
    if (Number.isFinite(directPrice) && directPrice > 0) return directPrice;
    if (typeof parseNumericPrice === "function") {
        const labelPrice = parseNumericPrice(product.priceLabel || product.subPrice || "");
        if (Number.isFinite(labelPrice) && labelPrice > 0) return labelPrice;
    }
    return Infinity;
}

function isProductInTrendsCategory(product) {
    if (!product || typeof product !== "object") return false;
    if (product.category === "trends") return true;
    if (Array.isArray(product.categories) && product.categories.includes("trends")) return true;
    if (matchesSpotlightTarget(product, "trends")) return true;
    const normFn = typeof normalizeText === "function" ? normalizeText : (s => String(s || "").toLowerCase());
    const combined = normFn(`${product.category || ""} ${product.desc || ""} ${product.badge || ""}`);
    return /(ترندات|ترند|trends|trend)/i.test(combined);
}

function resolveSpotlightCardImage(product, kind = "deals") {
    if (!product) return "";
    if (product._spotlightImg) return normalizeProductImageUrl(product._spotlightImg);
    const imgs = typeof getProductImagesList === "function"
        ? getProductImagesList(product)
        : [normalizeProductImageUrl(product.img)].filter(Boolean);
    if (kind === "trends") {
        return getLatestProductImage(product) || imgs[0] || "";
    }
    return imgs[0] || getLatestProductImage(product) || "";
}

function paintSpotlightSlide(kind) {
    const tList = readGlobalState("trendSlideList", []);
    const dList = readGlobalState("dealSlideList", []);
    const tIdx = readGlobalState("trendSlideIdx", 0);
    const dIdx = readGlobalState("dealSlideIdx", 0);
    const loadingJson = readGlobalState("isLoadingJsonProducts", false);
    const prods = readGlobalState("PRODUCTS", []);

    let list = kind === "trends" ? tList : dList;
    if ((!Array.isArray(list) || !list.length) && !loadingJson && Array.isArray(prods) && prods.length > 0) {
        list = prods.slice(0, 5).map(item => ({
            ...item,
            _spotlightImg: resolveSpotlightCardImage(item, kind)
        }));
    }

    const otherList = kind === "trends" ? dList : tList;
    const otherIdx = kind === "trends" ? dIdx : tIdx;
    const containerId = kind === "trends" ? "trendsSpotlightGrid" : "dealsSpotlightGrid";
    const container = document.getElementById(containerId);
    if (!container) return;

    if (!list.length) {
        container.innerHTML = `<div class="visual-motion-card spotlight-empty-card">${loadingJson ? "جاري التحميل..." : "جاري تجهيز المنتجات..."}</div>`;
        return;
    }

    const resolveSlideImg = item => resolveSpotlightCardImage(item, kind);

    const otherSlideImg = (otherList && otherList.length)
        ? resolveSlideImg(otherList[otherIdx % otherList.length])
        : "";
    let idx = (kind === "trends" ? tIdx : dIdx) % list.length;

    if (list.length > 1 && resolveSlideImg(list[idx]) === otherSlideImg) {
        const altIndex = list.findIndex((item, i) => i !== idx && resolveSlideImg(item) !== otherSlideImg);
        if (altIndex !== -1) {
            idx = altIndex;
            if (kind === "trends") writeGlobalState("trendSlideIdx", idx);
            else writeGlobalState("dealSlideIdx", idx);
        }
    }

    const p = list[idx];
    const rawPriceDisplay = p.priceLabel || (Number(p.price) > 0 ? p.price : (p.subPrice || "عرض مميز"));
    const displayPrice = formatPriceNumber(rawPriceDisplay);
    const imgSrc = resolveSlideImg(p);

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
    const activeCart = Array.isArray(cart) ? cart : readGlobalState("cart", []);

    if (!prods.length) {
        writeGlobalState("trendSlideList", []);
        writeGlobalState("dealSlideList", []);
        paintSpotlightSlide("trends");
        paintSpotlightSlide("deals");
        return;
    }
    const hasTaste = Object.keys(interestData.categories).length > 0 || Object.keys(interestData.keywords).length > 0 || activeCart.length > 0 || (Array.isArray(wlIds) && wlIds.length > 0);

    const explicitTrends = prods.filter(p => matchesSpotlightTarget(p, "trends"));
    const categoryTrends = prods.filter(p => !matchesSpotlightTarget(p, "trends") && isProductInTrendsCategory(p));

    const sortTrendsNewest = list => [...list].reverse().sort((a, b) => compareByMerchantControl(a, b));
    const orderedTrendsPool = [
        ...sortTrendsNewest(explicitTrends),
        ...sortTrendsNewest(categoryTrends)
    ];

    const fallbackTrendsPool = orderedTrendsPool.length
        ? orderedTrendsPool
        : interleaveMerchantsSmartly([...prods].reverse().sort((a, b) => {
            const ctrl = compareByMerchantControl(a, b);
            if (ctrl !== 0) return ctrl;
            return (scoreProductForUser(b, 3) + (b.badge ? 8 : 0)) - (scoreProductForUser(a, 3) + (a.badge ? 8 : 0));
        }));

    const pickedTrends = [];
    for (const p of fallbackTrendsPool) {
        const latestImg = resolveSpotlightCardImage(p, "trends");
        if (!latestImg) continue;
        if (!pickedTrends.some(x => x.id === p.id || x._spotlightImg === latestImg)) {
            pickedTrends.push({ ...p, _spotlightImg: latestImg });
        }
        if (pickedTrends.length === 5) break;
    }
    const nextTrendList = pickedTrends.length
        ? pickedTrends
        : fallbackTrendsPool.slice(0, 5).map(p => ({ ...p, _spotlightImg: resolveSpotlightCardImage(p, "trends") }));
    const curTrendIdx = readGlobalState("trendSlideIdx", 0) % Math.max(1, nextTrendList.length);
    writeGlobalState("trendSlideList", nextTrendList);
    writeGlobalState("trendSlideIdx", curTrendIdx);

    const usedTrendImgs = new Set(nextTrendList.map(x => x._spotlightImg || x.img).filter(Boolean));

    const priorityEconomicProducts = [...prods]
        .filter(p => hasEconomicBadgeOrTag(p))
        .sort((a, b) => {
            const ctrl = compareByMerchantControl(a, b);
            if (ctrl !== 0) return ctrl;
            return resolveEffectiveDealPriceValue(a) - resolveEffectiveDealPriceValue(b);
        });

    const priorityIds = new Set(priorityEconomicProducts.map(p => p.id));

    const pricedBudgetRanked = interleaveMerchantsSmartly([...prods]
        .filter(p => !priorityIds.has(p.id) && resolveEffectiveDealPriceValue(p) < Infinity)
        .sort((a, b) => {
            const ctrl = compareByMerchantControl(a, b);
            if (ctrl !== 0) return ctrl;
            const priceA = resolveEffectiveDealPriceValue(a);
            const priceB = resolveEffectiveDealPriceValue(b);
            const tasteA = scoreProductForUser(a, 5);
            const tasteB = scoreProductForUser(b, 5);
            const priceFactorA = 1000 / (priceA + 15);
            const priceFactorB = 1000 / (priceB + 15);
            const totalA = hasTaste ? (tasteA * 1.15 + priceFactorA * 2.4) : (priceFactorA * 3.2 + (interestData.sessionRoll * 5));
            const totalB = hasTaste ? (tasteB * 1.15 + priceFactorB * 2.4) : (priceFactorB * 3.2 + (interestData.sessionRoll * 5));
            return totalB - totalA;
        }));

    const pricedIds = new Set([...priorityIds, ...pricedBudgetRanked.map(p => p.id)]);

    const remainingTextualOrZeroPriced = interleaveMerchantsSmartly([...prods]
        .filter(p => !pricedIds.has(p.id))
        .sort((a, b) => {
            const ctrl = compareByMerchantControl(a, b);
            if (ctrl !== 0) return ctrl;
            return scoreProductForUser(b, 7) - scoreProductForUser(a, 7);
        }));

    const autoDealsRanked = [...pricedBudgetRanked, ...remainingTextualOrZeroPriced];

    const dealCandidates = [
        ...priorityEconomicProducts.map(p => ({ ...p, _spotlightImg: resolveSpotlightCardImage(p, "deals") })),
        ...autoDealsRanked.map(p => ({ ...p, _spotlightImg: resolveSpotlightCardImage(p, "deals") }))
    ];

    const pickedDeals = [];
    for (const p of dealCandidates) {
        const img = p._spotlightImg;
        if (!img) continue;
        const isPriority = hasEconomicBadgeOrTag(p);
        if ((isPriority || !usedTrendImgs.has(img)) && !pickedDeals.some(x => x.id === p.id || x._spotlightImg === img)) {
            pickedDeals.push(p);
        }
        if (pickedDeals.length === 5) break;
    }
    if (pickedDeals.length < 5) {
        for (const p of dealCandidates) {
            const img = p._spotlightImg;
            if (!img) continue;
            if (!pickedDeals.some(x => x.id === p.id)) {
                pickedDeals.push(p);
            }
            if (pickedDeals.length === 5) break;
        }
    }

    const nextDealList = pickedDeals.length ? pickedDeals : dealCandidates.slice(0, 5);
    const curDealIdx = readGlobalState("dealSlideIdx", 0) % Math.max(1, nextDealList.length);
    writeGlobalState("dealSlideList", nextDealList);
    writeGlobalState("dealSlideIdx", curDealIdx);

    paintSpotlightSlide("trends");
    paintSpotlightSlide("deals");
}

const spotlightIntervalId = setInterval(() => {
    if (document.visibilityState !== "visible" || (typeof isAnyOverlayOpen === "function" && isAnyOverlayOpen())) return;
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
    if (typeof pushPillHideTimer !== "undefined" && pushPillHideTimer) clearTimeout(pushPillHideTimer);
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
        const iconSvg = typeof getCaramelCategoryIcon === "function"
            ? getCaramelCategoryIcon(catKey || catNamesMap[catKey] || "")
            : (typeof buildCategoryGraphicSvg === "function" ? buildCategoryGraphicSvg(catKey, theme.stroke) : "");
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
    if (typeof closeCategoriesDrawer === "function") closeCategoriesDrawer();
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
    const hasCustomIconFn = typeof getCaramelCategoryIcon === "function";
    const hasLegacyIconFn = typeof buildCategoryGraphicSvg === "function";
    if (!hasCustomIconFn && !hasLegacyIconFn) return;
    document.querySelectorAll(".quick-top-tabs .quick-tab-item").forEach(btn => {
        const catKey = btn.getAttribute("data-quick") || "all";
        const labelText = (btn.textContent || "").trim();
        let span = btn.querySelector(".quick-tab-icon");
        if (!span) {
            span = document.createElement("span");
            span.className = "quick-tab-icon";
            btn.prepend(span);
        }
        span.innerHTML = hasCustomIconFn
            ? getCaramelCategoryIcon(catKey || labelText)
            : buildCategoryGraphicSvg(catKey, "currentColor");
    });
}

if (typeof updateActiveMerchantBanner !== "function") {
    function updateActiveMerchantBanner() {}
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
    currentMerchant = merchantName;
    currentCategory = "all";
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
    currentMerchant = "";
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
        <button type="button" class="card-img-nav-btn prev" onclick="cycleCardImage(this, '${escapeHtmlAttr(product.id)}', -1, event)" aria-label="الصورة السابقة">
            <svg viewBox="0 0 24 24" aria-hidden="true"><polyline points="9 18 15 12 9 6"></polyline></svg>
        </button>
        <button type="button" class="card-img-nav-btn next" onclick="cycleCardImage(this, '${escapeHtmlAttr(product.id)}', 1, event)" aria-label="الصورة التالية">
            <svg viewBox="0 0 24 24" aria-hidden="true"><polyline points="15 18 9 12 15 6"></polyline></svg>
        </button>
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
    const merchantRatingHtml = resolveMerchantCardRatingHtml(merchantName);
    const productRatingRowHtml = buildProductCardRatingRowHtml(product);

    const merchantBadgeRow = `
        <div class="product-merchant-row">
            <button type="button" class="product-merchant-link" onclick="event.stopPropagation(); filterByMerchant('${escapeHtmlAttr(merchantName)}', true)" title="عرض منتجات ${escapeHtmlAttr(merchantName)}">
                <span class="merchant-mini-avatar" aria-hidden="true">
                    ${merchantLogoUrl
                        ? `<img src="${escapeHtmlAttr(merchantLogoUrl)}" alt="" data-logo-step="0" onload="this.style.opacity='1'" onerror="handleMerchantLogoError(this, '${escapeHtmlAttr(merchantFirstChar)}')">`
                        : `<span class="merchant-logo-fallback-char">${escapeHtmlAttr(merchantFirstChar)}</span>`}
                </span>
                <span class="merchant-mini-store-icon" aria-hidden="true">
                    <svg viewBox="0 0 24 24"><path d="M3 9l1-5h16l1 5"></path><path d="M5 9v11h14V9"></path><path d="M9 20v-6h6v6"></path></svg>
                </span>
                <span class="merchant-mini-name">${escapeHtmlAttr(merchantName)}</span>
            </button>
            ${merchantRatingHtml}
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
                    <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="18" cy="5" r="3"></circle><circle cx="6" cy="12" r="3"></circle><circle cx="18" cy="19" r="3"></circle><line x1="8.59" y1="13.51" x2="15.42" y2="17.49"></line><line x1="15.41" y1="6.51" x2="8.59" y2="10.49"></line></svg>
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
                    ${productRatingRowHtml}
                    <div class="product-price-row">
                        <div class="product-price">${displayPrice}<span>جنيه</span></div>
                        ${product.subPrice ? `<span class="product-sub">${escapeHtmlAttr(product.subPrice)}</span>` : ""}
                    </div>
                    <div class="product-desc">${escapeHtmlAttr(hookText)}</div>
                </div>
                <div class="card-btns">
                    ${typeof createAddToCartButtonHtml === "function"
                        ? createAddToCartButtonHtml(product.id, false, "أضف للسلة").replace(
                            '<button type="button"',
                            `<button type="button" id="${escapeHtmlAttr(btnId)}" onclick="handleAddOrSelectOptions('${escapeHtmlAttr(product.id)}', '${escapeHtmlAttr(btnId)}', this)"`
                        )
                        : `<button type="button" class="add-cart-btn" id="${escapeHtmlAttr(btnId)}" onclick="handleAddOrSelectOptions('${escapeHtmlAttr(product.id)}', '${escapeHtmlAttr(btnId)}', this)">
                        <span class="add-cart-icon" aria-hidden="true">
                            <svg viewBox="0 0 24 24"><path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z"></path><path d="M3 6h18"></path><path d="M16 10a4 4 0 0 1-8 0"></path></svg>
                        </span>
                        <span>أضف للسلة</span>
                    </button>`}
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
    const recommendedIds = new Set(currentFeedItems.map(p => String(p.id)));
    let pool = prods.filter(p => !recommendedIds.has(String(p.id)));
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
        filtered = [...filtered].sort((a, b) => {
            const ctrl = compareByMerchantControl(a, b);
            if (ctrl !== 0) return ctrl;
            return (Number(a.price) || 0) - (Number(b.price) || 0);
        });
    } else if (feedMode === "new" || category === "trends") {
        filtered = [...filtered].reverse().sort((a, b) => compareByMerchantControl(a, b));
        if (!hasSpecificCategory && !curMerchant && !hasSearch) {
            filtered = interleaveMerchantsSmartly(filtered);
        }
    } else {
        filtered = [...filtered].sort((a, b) => {
            const ctrl = compareByMerchantControl(a, b);
            if (ctrl !== 0) return ctrl;
            return scoreProductForUser(b, 1) - scoreProductForUser(a, 1);
        });
        if (!hasSpecificCategory && !curMerchant && (!category || category === "all") && !hasSearch) {
            filtered = interleaveMerchantsSmartly(filtered);
        }
    }

    if (hasSearch && searchScores && sortMode === "smart") {
        filtered = [...filtered].sort((a, b) => {
            const ctrl = compareByMerchantControl(a, b);
            if (ctrl !== 0) return ctrl;
            return (searchScores.get(b.id) || 0) - (searchScores.get(a.id) || 0);
        });
    }

    if (sortMode === "price-asc") {
        filtered = [...filtered].sort((a, b) => (Number(a.price) || 0) - (Number(b.price) || 0));
    } else if (sortMode === "price-desc") {
        filtered = [...filtered].sort((a, b) => (Number(b.price) || 0) - (Number(a.price) || 0));
    }

    if (!hasSearch && sortMode === "smart" && feedMode !== "deals" && typeof rankProductsSmartlyForSession === "function") {
        filtered = rankProductsSmartlyForSession(filtered);
    }

    currentFeedItems = filtered;
    writeGlobalState("currentFeedItems", currentFeedItems);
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
    if (typeof closeAllOverlays === "function") closeAllOverlays();
    currentMerchant = "";
    currentCategory = "all";
    currentMaxPrice = 0;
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
