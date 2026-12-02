
// ============================================================================
// SMART ROTATION & SIMILAR PRODUCT RECOMMENDATIONS ENGINE
// ============================================================================

const CARAMEL_INTEREST_STORAGE_KEY = "caramel_user_interest_v1";
const CARAMEL_SESSION_SEED_KEY = "caramel_session_seed_v1";

function loadUserInterestProfile() {
    try {
        const raw = localStorage.getItem(CARAMEL_INTEREST_STORAGE_KEY);
        const parsed = raw ? JSON.parse(raw) : null;
        if (parsed && typeof parsed === "object") {
            return {
                products: parsed.products || {},
                categories: parsed.categories || {},
                merchants: parsed.merchants || {},
                pricePoints: Array.isArray(parsed.pricePoints) ? parsed.pricePoints.slice(-15) : [],
                lastOpenedIds: Array.isArray(parsed.lastOpenedIds) ? parsed.lastOpenedIds.slice(-12) : []
            };
        }
    } catch (_) {}
    return {
        products: {},
        categories: {},
        merchants: {},
        pricePoints: [],
        lastOpenedIds: []
    };
}

function saveUserInterestProfile(profile) {
    try {
        localStorage.setItem(CARAMEL_INTEREST_STORAGE_KEY, JSON.stringify({
            products: profile.products || {},
            categories: profile.categories || {},
            merchants: profile.merchants || {},
            pricePoints: Array.isArray(profile.pricePoints) ? profile.pricePoints.slice(-15) : [],
            lastOpenedIds: Array.isArray(profile.lastOpenedIds) ? profile.lastOpenedIds.slice(-12) : []
        }));
    } catch (_) {}
}

function recordViewedProductInterest(product, weight = 2) {
    if (!product || !product.id) return;
    const profile = loadUserInterestProfile();
    const pid = String(product.id);
    const cat = String(product.category || "").trim();
    const merchant = String(product.merchant || "").trim();
    const price = Number(product.price) || 0;

    profile.products[pid] = (Number(profile.products[pid]) || 0) + weight;
    if (cat) {
        profile.categories[cat] = (Number(profile.categories[cat]) || 0) + weight;
    }
    if (merchant) {
        profile.merchants[merchant] = (Number(profile.merchants[merchant]) || 0) + (weight * 0.85);
    }
    if (price > 0) {
        profile.pricePoints.push(price);
        profile.pricePoints = profile.pricePoints.slice(-15);
    }

    profile.lastOpenedIds = [
        pid,
        ...profile.lastOpenedIds.filter(id => String(id) !== pid)
    ].slice(0, 12);

    saveUserInterestProfile(profile);
}

function generateFreshSessionSeed() {
    const seed = `${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
    writeGlobalStateSafe("caramelSessionSeed", seed);
    try {
        sessionStorage.setItem(CARAMEL_SESSION_SEED_KEY, seed);
    } catch (_) {}
    return seed;
}

function getCurrentSessionSeed() {
    const memSeed = readGlobalStateSafe("caramelSessionSeed", "");
    if (memSeed) return memSeed;
    try {
        const stored = sessionStorage.getItem(CARAMEL_SESSION_SEED_KEY);
        if (stored) {
            writeGlobalStateSafe("caramelSessionSeed", stored);
            return stored;
        }
    } catch (_) {}
    return generateFreshSessionSeed();
}

function hashSeededScore(str) {
    let h = 2166136261;
    const s = String(str || "");
    for (let i = 0; i < s.length; i++) {
        h ^= s.charCodeAt(i);
        h = Math.imul(h, 16777619);
    }
    return ((h >>> 0) % 10000) / 10000;
}

function extractMeaningfulKeywords(text) {
    return String(text || "")
        .toLowerCase()
        .replace(/[^\u0600-\u06FFa-z0-9\s]/g, " ")
        .split(/\s+/)
        .filter(w => w.length >= 3);
}

function computeSimilarityToRecentViews(candidate, allProducts, profile) {
    const recentIds = Array.isArray(profile.lastOpenedIds) ? profile.lastOpenedIds : [];
    if (!recentIds.length || !candidate) return 0;

    const candId = String(candidate.id);
    const candCat = String(candidate.category || "");
    const candMerchant = String(candidate.merchant || "");
    const candPrice = Number(candidate.price) || 0;
    const candWords = new Set(extractMeaningfulKeywords(`${candidate.title || ""} ${candidate.desc || ""}`));

    let simScore = 0;
    const recentProducts = recentIds
        .slice(0, 5)
        .map(id => allProducts.find(p => String(p.id) === String(id)))
        .filter(Boolean);

    recentProducts.forEach((refProd, idx) => {
        const recencyDecay = 1 / (1 + idx * 0.45);

        if (candCat && refProd.category === candCat) {
            simScore += 3.2 * recencyDecay;
        }
        if (candMerchant && refProd.merchant === candMerchant) {
            simScore += 2.1 * recencyDecay;
        }

        const refPrice = Number(refProd.price) || 0;
        if (candPrice > 0 && refPrice > 0) {
            const diffRatio = Math.abs(candPrice - refPrice) / Math.max(candPrice, refPrice);
            if (diffRatio <= 0.25) {
                simScore += 1.6 * recencyDecay;
            } else if (diffRatio <= 0.5) {
                simScore += 0.7 * recencyDecay;
            }
        }

        if (candWords.size > 0) {
            const refWords = extractMeaningfulKeywords(`${refProd.title || ""} ${refProd.desc || ""}`);
            let overlap = 0;
            refWords.forEach(w => {
                if (candWords.has(w)) overlap += 1;
            });
            if (overlap > 0) {
                simScore += Math.min(2.5, overlap * 0.85) * recencyDecay;
            }
        }
    });

    if (candCat && profile.categories[candCat]) {
        simScore += Math.min(3.5, Number(profile.categories[candCat]) * 0.35);
    }
    if (candMerchant && profile.merchants[candMerchant]) {
        simScore += Math.min(2.5, Number(profile.merchants[candMerchant]) * 0.3);
    }

    const viewedCount = Number(profile.products[candId]) || 0;
    if (viewedCount > 0) {
        simScore += Math.min(2.0, viewedCount * 0.4);
    }

    return simScore;
}

function rankProductsSmartlyForSession(items, options = {}) {
    if (!Array.isArray(items) || items.length <= 1) return Array.isArray(items) ? items.slice() : [];

    const allCatalog = readGlobalStateSafe("PRODUCTS", items);
    const profile = loadUserInterestProfile();
    const seed = getCurrentSessionSeed();
    const explorationRatio = typeof options.explorationRatio === "number" ? options.explorationRatio : 0.25;

    const scored = items.map((item, idx) => {
        const similarityBoost = computeSimilarityToRecentViews(item, allCatalog, profile);
        const randomFactor = hashSeededScore(`${seed}:${item.id}:${idx}`);
        const freshVarietyBoost = (randomFactor < explorationRatio ? 1.8 : 0) + (randomFactor * 3.8);
        const totalScore = similarityBoost + freshVarietyBoost;

        return {
            item,
            totalScore,
            randomFactor
        };
    });

    scored.sort((a, b) => {
        if (Math.abs(b.totalScore - a.totalScore) > 0.05) {
            return b.totalScore - a.totalScore;
        }
        return a.randomFactor - b.randomFactor;
    });

    return scored.map(entry => entry.item);
}

// ربط تلقائي عند فتح معاينة المنتج أو إضافته للسلة
if (typeof window !== "undefined") {
    const origOpenImageModal = typeof window.openImageModal === "function" ? window.openImageModal : null;
    if (origOpenImageModal) {
        window.openImageModal = function(src, productId = "") {
            const prods = readGlobalStateSafe("PRODUCTS", []);
            const found = prods.find(p => String(p.id) === String(productId));
            if (found) {
                recordViewedProductInterest(found, 2.5);
            }
            return origOpenImageModal.apply(this, arguments);
        };
    }

    const origAddToCart = typeof window.addToCart === "function" ? window.addToCart : null;
    if (origAddToCart) {
        window.addToCart = function(product) {
            if (product && product.id) {
                recordViewedProductInterest(product, 4);
            }
            return origAddToCart.apply(this, arguments);
        };
    }

    // توليد Seed جديد في كل مرة يفتح فيها المستخدم الصفحة أو يرجع لها
    window.addEventListener("pageshow", () => {
        generateFreshSessionSeed();
        const curCat = readGlobalStateSafe("currentCategory", "all");
        if (typeof window.renderProducts === "function") {
            window.renderProducts(curCat, { preserveScroll: false });
        }
        if (typeof window.renderSpotlightBoxes === "function") {
            window.renderSpotlightBoxes();
        }
    });
}
