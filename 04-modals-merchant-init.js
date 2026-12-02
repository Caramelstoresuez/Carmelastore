// ============================================================================
// MODULE 4: MODALS, DRAWERS, MERCHANT HUB & BOOTSTRAP (UPDATED: 2026-12-02)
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
        .merchant-wa-inquiry-btn svg,
        .side-cat-icon svg {
            width: 100%;
            height: 100%;
            fill: none;
            stroke: currentColor;
            stroke-width: 2;
            stroke-linecap: round;
            stroke-linejoin: round;
        }
        .side-cat-item {
            display: flex;
            align-items: center;
            gap: 10px;
            width: 100%;
            border-radius: 12px;
            transition: background-color 0.16s ease, transform 0.16s ease;
        }
        .side-cat-icon {
            display: inline-flex;
            align-items: center;
            justify-content: center;
            width: 20px;
            height: 20px;
            flex-shrink: 0;
            color: var(--merchant-accent, #f59e0b);
        }
        .side-cat-label {
            flex: 1;
            text-align: right;
            font-weight: 600;
        }
    `;
    document.head.appendChild(style);
}

function escapeHtmlText(value) {
    return String(value ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
}

function escapeHtmlAttributeValue(value) {
    if (typeof escapeHtmlAttr === "function") {
        return escapeHtmlAttr(value);
    }
    return escapeHtmlText(value);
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
    return "";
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

function initCaramelSplashScreen() {
    const splash = document.getElementById("caramelSplashScreen");
    const subRect = document.getElementById("caramelSplashSubRect");
    const typedTextEl = document.getElementById("caramelSplashTypedText");
    if (!splash) return;

    const prefersReducedMotion = typeof window !== "undefined" &&
        window.matchMedia &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let dismissTimer = null;
    let descendTimer = null;
    let ceilingTimer = null;
    let removeTimer = null;
    let dismissed = false;

    const cleanupTimers = () => {
        if (dismissTimer) clearTimeout(dismissTimer);
        if (descendTimer) clearTimeout(descendTimer);
        if (ceilingTimer) clearTimeout(ceilingTimer);
        if (removeTimer) clearTimeout(removeTimer);
        dismissTimer = descendTimer = ceilingTimer = removeTimer = null;
    };

    const finishSplash = () => {
        if (dismissed) return;
        dismissed = true;
        cleanupTimers();
        splash.classList.add("hide");
        const delay = prefersReducedMotion ? 80 : 480;
        removeTimer = setTimeout(() => {
            if (splash && splash.parentNode) splash.parentNode.removeChild(splash);
        }, delay);
    };

    if (typedTextEl) typedTextEl.textContent = "كل قطعة وليها دور";

    if (prefersReducedMotion) {
        if (subRect) subRect.classList.add("descend-in");
        dismissTimer = setTimeout(finishSplash, 400);
        return;
    }

    descendTimer = setTimeout(() => {
        if (dismissed) return;
        if (subRect) subRect.classList.add("descend-in");
        dismissTimer = setTimeout(finishSplash, 1450);
    }, 340);

    ceilingTimer = setTimeout(finishSplash, 2400);
    splash.addEventListener("click", finishSplash, { once: true });
}

const MERCHANT_POLICY_DATA = {
    appliances: {
        title: "1. الأجهزة المنزلية والكهربائية والإلكترونيات",
        items: [
            { label: "الموبايلات والتابلت واللاب توب:", detail: "عمولة من 5% إلى 8% من سعر البيع." },
            { label: "الأجهزة المنزلية الكبيرة (ثلاجات، غسالات، بوتاجازات):", detail: "عمولة من 6% إلى 8% من سعر البيع." },
            { label: "التكييفات:", detail: "عمولة من 5% إلى 7% من سعر البيع." },
            { label: "الأجهزة المنزلية الصغيرة والمطبخ (خلاطات، قلايات هوائية، مايكرويف، مكواة، كاتيل، مصفف شعر):", detail: "عمولة من 10% إلى 15% من سعر البيع." }
        ],
        defaultRate: 10,
        note: "تُحتسب العمولة كنسبة من سعر البيع الفعلي للمنتج."
    },
    home_tools: {
        title: "2. الأدوات المنزلية وأدوات المطبخ",
        items: [
            { label: "نسبة العمولة:", detail: "من 12% إلى 15% من سعر البيع." }
        ],
        defaultRate: 13.5,
        note: "تُطبق النسبة على جميع الأدوات المنزلية وأطقم المطبخ حسب الفئة الفرعية."
    },
    beauty: {
        title: "3. الجمال، المكياج، والعناية الشخصية",
        items: [
            { label: "المكياج ومستحضرات التجميل (روج، كريم أساس، ماسكارا):", detail: "عمولة حوالي 15% من سعر البيع." },
            { label: "أدوات وأجهزة التجميل الصغيرة (فرش مكياج، إسفنج، مبرد أظافر):", detail: "عمولة من 12% إلى 15% من سعر البيع." },
            { label: "أجهزة التجميل الكهربائية (السشوار، بيبي ليس):", detail: "عمولة من 10% إلى 12% من سعر البيع." }
        ],
        defaultRate: 15,
        note: "يُشترط الالتزام بصلاحية المنتجات وسلامة العبوات الأصلية."
    },
    fashion: {
        title: "4. الملابس، الأزياء، والإكسسوارات",
        items: [
            { label: "الملابس الجاهزة (رجالي، حريمي، أطفال):", detail: "عمولة 20% في معظم التصنيفات." },
            { label: "الأحذية والحقائب:", detail: "عمولة من 18% إلى 20% من سعر البيع." },
            { label: "النظارات والساعات وإكسسوارات الأزياء:", detail: "عمولة تصل إلى 20% من سعر البيع." },
            { label: "المرتجعات:", detail: "لا تُخصم عمولة البيع الأساسية (20%) عند الإرجاع." }
        ],
        defaultRate: 20,
        note: "تُحتسب العمولة فقط على الطلبات المكتملة والمُسلَّمة للعميل."
    },
    stationery: {
        title: "5. اللوازم المكتبية والقرطاسية",
        items: [
            { label: "القرطاسية والأدوات المكتبية (أقلام، دفاتر، منظمات مكتب، مقصات):", detail: "عمولة حوالي 11% من سعر البيع." }
        ],
        defaultRate: 11,
        note: "تُحتسب العمولة كنسبة ثابتة من إجمالي قيمة الطلب أو الحزمة المباعة."
    },
    gifts_mobile: {
        title: "6. الهدايا، الهاند ميد، وإكسسوارات الموبايل",
        items: [
            { label: "الهدايا والهاند ميد (ديكورات، تماثيل، لوحات):", detail: "عمولة أساسية من 12% إلى 15% من سعر البيع." },
            { label: "الإكسسوارات اليدوية (سلاسل، حظاظات، خواتم):", detail: "عمولة من 15% إلى 18% من سعر البيع." },
            { label: "صناديق الهدايا الجاهزة:", detail: "عمولة 12% من سعر البيع." },
            { label: "إكسسوارات الموبايل (كفرات، كابلات شحن):", detail: "عمولة من 12% إلى 15% من سعر البيع." }
        ],
        defaultRate: 15,
        note: "تُحتسب العمولة كنسبة مباشرة من سعر البيع دون أي رسوم تغليف إضافية."
    },
    food: {
        title: "7. الأطعمة والمنتجات الغذائية",
        items: [
            { label: "الأطعمة والمنتجات الغذائية:", detail: "عمولة من 12% إلى 15% من سعر البيع." }
        ],
        defaultRate: 13.5,
        note: "تُحتسب العمولة كنسبة من سعر البيع مع الالتزام بجودة التحضير والصلاحية وسلامة التقديم."
    }
};

function formatCurrencyEg(amount) {
    const num = Number(amount) || 0;
    const rounded = Number(num.toFixed(2));
    if (typeof formatPriceNumber === "function") {
        return `${formatPriceNumber(rounded)} جنيه`;
    }
    return `${rounded.toLocaleString("ar-EG")} جنيه`;
}

function renderMerchantPolicyContent(catKey = "appliances") {
    const box = document.getElementById("merchantPolicyContent");
    if (!box) return;
    const safeKey = Object.prototype.hasOwnProperty.call(MERCHANT_POLICY_DATA, catKey) ? catKey : "appliances";
    const data = MERCHANT_POLICY_DATA[safeKey];

    box.innerHTML = "";
    const headingEl = document.createElement("div");
    headingEl.className = "merchant-policy-heading";
    headingEl.textContent = data.title;

    const listEl = document.createElement("ul");
    listEl.className = "merchant-policy-list";
    data.items.forEach(it => {
        const li = document.createElement("li");
        const strong = document.createElement("strong");
        strong.textContent = it.label;
        li.appendChild(strong);
        li.appendChild(document.createTextNode(` ${it.detail}`));
        listEl.appendChild(li);
    });

    const noteEl = document.createElement("div");
    noteEl.className = "merchant-policy-note";
    noteEl.textContent = data.note;

    box.appendChild(headingEl);
    box.appendChild(listEl);
    box.appendChild(noteEl);
}

function selectMerchantPolicyCategory(catKey, btnEl = null) {
    const safeKey = Object.prototype.hasOwnProperty.call(MERCHANT_POLICY_DATA, catKey) ? catKey : "appliances";
    const pills = document.querySelectorAll("#merchantCategoryPills .merchant-cat-pill");
    pills.forEach(b => b.classList.remove("active"));

    const matchedBtn = btnEl || Array.from(pills).find(b => {
        const attrVal = b.getAttribute("data-mcat") || b.getAttribute("data-m-cat") || b.dataset.cat || "";
        if (attrVal === safeKey) return true;
        const onClickStr = b.getAttribute("onclick") || "";
        return onClickStr.includes(`'${safeKey}'`) || onClickStr.includes(`"${safeKey}"`);
    });

    if (matchedBtn) matchedBtn.classList.add("active");
    renderMerchantPolicyContent(safeKey);

    const rateEl = document.getElementById("calcCommissionRate");
    const policy = MERCHANT_POLICY_DATA[safeKey];
    if (rateEl && policy && typeof policy.defaultRate === "number") {
        rateEl.value = String(policy.defaultRate);
        recalculateMerchantProfit();
    }
}

function switchMerchantHubTab(tabKey, btnEl = null) {
    const validTabs = ["policies", "calculator", "join"];
    const activeTab = validTabs.includes(tabKey) ? tabKey : "policies";
    document.querySelectorAll(".merchant-hub-tab").forEach(b => {
        const isMatch = btnEl ? b === btnEl : b.getAttribute("data-m-tab") === activeTab;
        b.classList.toggle("active", isMatch);
    });
    const panels = {
        policies: document.getElementById("merchantTabPolicies"),
        calculator: document.getElementById("merchantTabCalculator"),
        join: document.getElementById("merchantTabJoin")
    };
    Object.entries(panels).forEach(([k, el]) => {
        if (el) el.classList.toggle("is-hidden", k !== activeTab);
    });
    if (activeTab === "calculator") recalculateMerchantProfit();
}

function recalculateMerchantProfit() {
    const salePrice = Math.max(0, Number(document.getElementById("calcSalePrice")?.value) || 0);
    const costPrice = Math.max(0, Number(document.getElementById("calcCostPrice")?.value) || 0);
    const commRate = Math.max(0, Math.min(100, Number(document.getElementById("calcCommissionRate")?.value) || 0));
    const handlingFee = Math.max(0, Number(document.getElementById("calcHandlingFee")?.value) || 0);

    const commissionAmount = (salePrice * commRate) / 100;
    const totalDeductions = costPrice + commissionAmount + handlingFee;
    const netProfit = salePrice - totalDeductions;
    const marginPct = salePrice > 0 ? ((netProfit / salePrice) * 100) : 0;

    const commEl = document.getElementById("calcCommissionVal");
    const dedEl = document.getElementById("calcTotalDeductionsVal");
    const netEl = document.getElementById("calcNetProfitVal");
    const marginEl = document.getElementById("calcProfitMarginVal");

    if (commEl) commEl.textContent = formatCurrencyEg(commissionAmount);
    if (dedEl) dedEl.textContent = formatCurrencyEg(totalDeductions);
    if (netEl) {
        netEl.textContent = formatCurrencyEg(netProfit);
        netEl.classList.toggle("is-negative", netProfit < 0);
        netEl.classList.toggle("is-positive", netProfit > 0);
    }
    if (marginEl) {
        marginEl.textContent = `${marginPct.toFixed(1)}%`;
        marginEl.classList.toggle("is-negative", netProfit < 0);
        marginEl.classList.toggle("is-positive", netProfit > 0);
    }
}

function applySampleProfitExample() {
    const saleEl = document.getElementById("calcSalePrice");
    const costEl = document.getElementById("calcCostPrice");
    const rateEl = document.getElementById("calcCommissionRate");
    const feeEl = document.getElementById("calcHandlingFee");
    if (saleEl) saleEl.value = "500";
    if (costEl) costEl.value = "260";
    if (rateEl) rateEl.value = "15";
    if (feeEl) feeEl.value = "20";
    recalculateMerchantProfit();
}

function openBecomeMerchantModal(initialTab = "policies") {
    injectMerchantHubStyles();
    const modal = document.getElementById("becomeMerchantModal");
    if (!modal) return;
    renderMerchantPolicyContent("appliances");
    recalculateMerchantProfit();
    const targetTabBtn = document.querySelector(`.merchant-hub-tab[data-m-tab="${initialTab}"]`);
    switchMerchantHubTab(initialTab, targetTabBtn);
    modal.classList.add("open");
    callSafe("syncBodyScrollLock");
    callSafe("pushOverlayState", "becomeMerchant");
}

function closeBecomeMerchantModal(fromPopState = false) {
    const modal = document.getElementById("becomeMerchantModal");
    if (modal) modal.classList.remove("open");
    callSafe("syncBodyScrollLock");
    if (!fromPopState) callSafe("removeOverlayState", "becomeMerchant");
}

function submitBecomeMerchantForm(event) {
    if (event) event.preventDefault();
    const nameInput = document.getElementById("merchantRegName");
    const activityInput = document.getElementById("merchantRegActivity");
    const phoneInput = document.getElementById("merchantRegPhone");
    const detailsInput = document.getElementById("merchantRegDetails");

    const merchantName = (nameInput?.value || "").trim();
    const activityName = (activityInput?.value || "").trim();
    const contactPhone = (phoneInput?.value || "").trim();
    const extraDetails = (detailsInput?.value || "").trim();

    if (!merchantName || !activityName || !contactPhone) {
        callSafe("showCaramelToast", "برجاء إدخال اسم المكان/البراند والنشاط ورقم التواصل");
        return;
    }

    const waPhone = resolveWhatsAppNumberSafe();
    if (!waPhone) {
        callSafe("showCaramelToast", "رقم واتساب المتجر غير مضبوط حالياً");
        return;
    }

    const lines = [
        "طلب انضمام تاجر جديد — *متجر كارامل*",
        "",
        `*اسم المكان / البراند:* ${merchantName}`,
        `*النشاط والمنتجات:* ${activityName}`,
        `*رقم التواصل:* ${contactPhone}`
    ];
    if (extraDetails) lines.push(`*تفاصيل إضافية:* ${extraDetails}`);

    closeBecomeMerchantModal(false);
    if (nameInput) nameInput.value = "";
    if (activityInput) activityInput.value = "";
    if (phoneInput) phoneInput.value = "";
    if (detailsInput) detailsInput.value = "";

    callSafe("showCaramelToast", "جاري تحويلك إلى واتساب لإرسال طلب الانضمام...");
    const waUrl = `https://wa.me/${waPhone}?text=${encodeURIComponent(lines.join("\n"))}`;
    launchWhatsAppSafe(waUrl);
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

    const merged = {
        name: cleanName,
        bio,
        badge,
        accentColor,
        whatsappNumber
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

    return { bannerEl, heroRow, metaEl, actionsEl, badgeEl, bioEl, statsRow, waBtn };
}

function renderMerchantAvatarContent(avatarEl, merchantName) {
    if (!avatarEl) return;
    const firstChar = Array.from(merchantName.trim())[0] || "ت";
    const logoUrl = typeof getMerchantLogoUrl === "function" ? getMerchantLogoUrl(merchantName) : "";

    const renderFallback = () => {
        avatarEl.innerHTML = `<span class="merchant-logo-fallback-char">${escapeHtmlText(firstChar)}</span>`;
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
                `<span class="merchant-stat-chip"><strong>${escapeHtmlText(stats.totalCount)}</strong> منتج</span>`,
                `<span class="merchant-stat-chip"><strong>${escapeHtmlText(Math.max(1, stats.categoriesCount))}</strong> ${stats.categoriesCount === 1 ? "قسم" : "أقسام"}</span>`,
                `<span class="merchant-stat-chip">الأسعار: <strong>${escapeHtmlText(priceText)}</strong></span>`
            ];

            if (stats.multiImgCount > 0) {
                chips.push(`<span class="merchant-stat-chip"><strong>${escapeHtmlText(stats.multiImgCount)}</strong> منتج بصور متعددة</span>`);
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

const _origExtractRawItemsFromJsonPayload = typeof extractRawItemsFromJsonPayload === "function"
    ? extractRawItemsFromJsonPayload
    : null;

if (_origExtractRawItemsFromJsonPayload) {
    extractRawItemsFromJsonPayload = function(payload, fileMerchantName = "") {
        const res = _origExtractRawItemsFromJsonPayload(payload, fileMerchantName);
        const effectiveMerchant = (res && res.fileMerchant) || fileMerchantName || "";
        if (effectiveMerchant && payload && typeof payload === "object" && !Array.isArray(payload)) {
            registerMerchantProfile(effectiveMerchant, payload);
        }
        return res;
    };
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

function renderSideCategoriesList() {
    injectMerchantHubStyles();
    const container = document.getElementById("sideCategoriesList");
    if (!container) return;

    const catNames = readGlobalStateSafe("CATEGORY_NAMES", {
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

    const activeCat = readGlobalStateSafe("currentCategory", "all");

    container.innerHTML = Object.entries(catNames).map(([catKey, label]) => {
        const isActive = activeCat === catKey;
        const svgIcon = typeof buildCategoryGraphicSvg === "function"
            ? buildCategoryGraphicSvg(catKey)
            : HUB_ICONS.categoryFallback;

        return `
            <button type="button" class="side-cat-item ${isActive ? "active" : ""}" onclick="selectCategoryFromDrawer('${escapeHtmlAttributeValue(catKey)}')">
                <span class="side-cat-icon" aria-hidden="true">${svgIcon || HUB_ICONS.categoryFallback}</span>
                <span class="side-cat-label">${escapeHtmlText(label)}</span>
            </button>
        `;
    }).join("");
}

function selectCategoryFromDrawer(catKey) {
    closeCategoriesDrawer(false);
    if (typeof filterByCategory === "function") {
        const tabEl = document.querySelector(`.quick-top-tabs .quick-tab-item[data-quick="${catKey}"]`);
        filterByCategory(catKey, tabEl || null, false);
    } else if (typeof selectTopQuickTab === "function") {
        const tabEl = document.querySelector(`.quick-top-tabs .quick-tab-item[data-quick="${catKey}"]`);
        selectTopQuickTab(catKey, tabEl || null);
    } else {
        writeGlobalStateSafe("currentCategory", catKey || "all");
        callSafe("renderProducts", catKey || "all");
    }
    callSafe("scrollToProductsTop");
}

function openCategoriesDrawer() {
    injectMerchantHubStyles();
    callSafe("closeCart", true);
    const drawer = document.getElementById("catsDrawer");
    const backdrop = document.getElementById("catsBackdrop") || document.getElementById("cartBackdrop");
    if (!drawer) return;
    renderSideCategoriesList();
    drawer.classList.add("open");
    if (backdrop) backdrop.classList.add("open");
    callSafe("syncBodyScrollLock");
    callSafe("pushOverlayState", "cats");
}

function closeCategoriesDrawer(fromPopState = false) {
    const drawer = document.getElementById("catsDrawer");
    const backdrop = document.getElementById("catsBackdrop");
    if (drawer) drawer.classList.remove("open");
    if (backdrop && !document.getElementById("cartDrawer")?.classList.contains("open")) {
        backdrop.classList.remove("open");
    }
    callSafe("syncBodyScrollLock");
    if (!fromPopState) callSafe("removeOverlayState", "cats");
}

function refreshUiAfterCatalogLoad() {
    const activeCat = readGlobalStateSafe("currentCategory", "all");
    renderSideCategoriesList();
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
    callSafe("initThemeMode");
    renderSideCategoriesList();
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
