// ============================================================================
// 04-modals-merchant-init.js — MERCHANTS HUB, MODALS, LOCATION, SPLASH & INIT
// ============================================================================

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

if (typeof escapeHtmlAttr !== "function") {
    function escapeHtmlAttr(str) {
        return String(str ?? "")
            .replace(/&/g, "&amp;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#39;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;");
    }
}

// ============================================================================
// 1. MERCHANT HUB & POLICIES
// ============================================================================

const MERCHANT_POLICY_DATA = {
    appliances: {
        title: "1. الأجهزة الكهربائية والإلكترونيات",
        commission: "10% - 12%",
        handling: "25 جنيه للقطعة",
        notes: [
            "يشترط وجود ضمان ساري وفاتورة أو بيان مواصفات واضح للعميل.",
            "يتم فحص المنتج وتغليفه جيداً قبل التسليم لشركة الشحن أو المندوب.",
            "تسوية المستحقات للتاجر تتم أسبوعياً بعد تأكيد استلام العميل."
        ]
    },
    home_tools: {
        title: "2. الأدوات المنزلية والمطبخ",
        commission: "15%",
        handling: "20 جنيه للقطعة",
        notes: [
            "توضيح الخامة (استانلس، جرانيت، زجاج، بلاستيك صحي) والسعة أو المقاس بدقة.",
            "المنتجات القابلة للكسر تتطلب تغليف حماية مزدوج من التاجر.",
            "في حالة وجود طقم متعدد القطع، يُذكر عدد القطع بوضوح في الوصف."
        ]
    },
    beauty: {
        title: "3. الجمال والمكياج والعناية الشخصية",
        commission: "15% - 18%",
        handling: "15 جنيه للقطعة",
        notes: [
            "يُمنع تماماً عرض أي منتجات منتهية الصلاحية أو مقلدة على أنها أصلية.",
            "يشترط وجود غلاف المصنع الأصلي (Sealed) لضمان سلامة المنتج.",
            "لا تُقبل مرتجعات مستحضرات التجميل والعطور بعد فتح الغلاف حفاظاً على الصحة العامة."
        ]
    },
    fashion: {
        title: "4. الملابس والأزياء والإكسسوارات",
        commission: "15%",
        handling: "20 جنيه للقطعة",
        notes: [
            "إرفاق جدول مقاسات واضح (S, M, L, XL أو بالوزن/الطول) ونوع الخامة.",
            "تصوير المنتج على الطبيعة بإضاءة واضحة لتقليل المرتجعات بسبب اختلاف اللون.",
            "يُسمح بالاستبدال خلال 3 أيام بشرط وجود التيكت الأصلي وعدم الاستخدام."
        ]
    },
    stationery: {
        title: "5. اللوازم المكتبية والقرطاسية",
        commission: "12% - 15%",
        handling: "15 جنيه للقطعة / المجموعة",
        notes: [
            "تحديد عدد الأوراق أو الأقلام في العبوة بدقة.",
            "إمكانية توفير أسعار جملة مخفضة للكميات والمدارس."
        ]
    },
    gifts_mobile: {
        title: "6. الهدايا والهاند ميد وإكسسوارات الموبايل",
        commission: "15%",
        handling: "15 - 20 جنيه للقطعة",
        notes: [
            "منتجات الهاند ميد والهدايا المخصصة بالاسم تتطلب تحديد مدة التنفيذ بدقة (مثلاً 24 - 48 ساعة).",
            "إكسسوارات الموبايل (جرابات، شواحن، سماعات) يُذكر بها الموديلات المتوافقة بوضوح."
        ]
    }
};

function openBecomeMerchantModal() {
    const modal = document.getElementById("becomeMerchantModal");
    if (!modal) return;
    selectMerchantPolicyCategory("appliances", document.querySelector('.merchant-cat-pill[data-mcat="appliances"]'));
    recalculateMerchantProfit();
    modal.classList.add("open");
    if (typeof syncBodyScrollLock === "function") syncBodyScrollLock();
    if (typeof pushOverlayState === "function") pushOverlayState("becomeMerchant");
}

function closeBecomeMerchantModal(fromPopState = false) {
    const modal = document.getElementById("becomeMerchantModal");
    if (modal) modal.classList.remove("open");
    if (typeof syncBodyScrollLock === "function") syncBodyScrollLock();
    if (!fromPopState && typeof removeOverlayState === "function") removeOverlayState("becomeMerchant");
}

function switchMerchantHubTab(tabKey, btnEl) {
    document.querySelectorAll(".merchant-hub-tab").forEach(b => b.classList.remove("active"));
    if (btnEl) btnEl.classList.add("active");

    const panels = {
        policies: document.getElementById("merchantTabPolicies"),
        calculator: document.getElementById("merchantTabCalculator"),
        join: document.getElementById("merchantTabJoin")
    };
    Object.entries(panels).forEach(([key, el]) => {
        if (el) el.classList.toggle("is-hidden", key !== tabKey);
    });
}

function selectMerchantPolicyCategory(catKey, btnEl) {
    document.querySelectorAll(".merchant-cat-pill").forEach(b => b.classList.remove("active"));
    if (btnEl) btnEl.classList.add("active");
    const box = document.getElementById("merchantPolicyContent");
    const data = MERCHANT_POLICY_DATA[catKey] || MERCHANT_POLICY_DATA.appliances;
    if (!box || !data) return;

    box.innerHTML = `
        <h4 style="margin:0 0 8px;font-size:15px;">${escapeHtmlAttr(data.title)}</h4>
        <div style="display:flex;gap:10px;flex-wrap:wrap;margin-bottom:10px;">
            <span class="preview-chip">نسبة العمولة: <strong>${escapeHtmlAttr(data.commission)}</strong></span>
            <span class="preview-chip">رسوم التشغيل: <strong>${escapeHtmlAttr(data.handling)}</strong></span>
        </div>
        <ul style="margin:0;padding-right:18px;font-size:13px;line-height:1.7;">
            ${data.notes.map(n => `<li>${escapeHtmlAttr(n)}</li>`).join("")}
        </ul>
    `;
}

function recalculateMerchantProfit() {
    const sale = Math.max(0, Number(document.getElementById("calcSalePrice")?.value) || 0);
    const cost = Math.max(0, Number(document.getElementById("calcCostPrice")?.value) || 0);
    const rate = Math.max(0, Number(document.getElementById("calcCommissionRate")?.value) || 0);
    const handling = Math.max(0, Number(document.getElementById("calcHandlingFee")?.value) || 0);

    const commVal = Number(((sale * rate) / 100).toFixed(2));
    const totalDeductions = Number((cost + commVal + handling).toFixed(2));
    const netProfit = Number((sale - totalDeductions).toFixed(2));

    const commEl = document.getElementById("calcCommissionVal");
    const dedEl = document.getElementById("calcTotalDeductionsVal");
    const netEl = document.getElementById("calcNetProfitVal");

    if (commEl) commEl.textContent = `${commVal} جنيه`;
    if (dedEl) dedEl.textContent = `${totalDeductions} جنيه`;
    if (netEl) {
        netEl.textContent = `${netProfit} جنيه`;
        netEl.style.color = netProfit >= 0 ? "#15803d" : "#dc2626";
    }
}

function applySampleProfitExample() {
    const s = document.getElementById("calcSalePrice");
    const c = document.getElementById("calcCostPrice");
    const r = document.getElementById("calcCommissionRate");
    const h = document.getElementById("calcHandlingFee");
    if (s) s.value = "500";
    if (c) c.value = "260";
    if (r) r.value = "15";
    if (h) h.value = "20";
    recalculateMerchantProfit();
}

function submitBecomeMerchantForm(event) {
    if (event) event.preventDefault();
    const name = (document.getElementById("merchantRegName")?.value || "").trim();
    const activity = (document.getElementById("merchantRegActivity")?.value || "").trim();
    const phone = (document.getElementById("merchantRegPhone")?.value || "").trim();
    const details = (document.getElementById("merchantRegDetails")?.value || "").trim();

    if (!name || !activity || !phone) {
        if (typeof showCaramelToast === "function") showCaramelToast("برجاء استكمال البيانات المطلوبة أولاً");
        return;
    }

    const msgLines = [
        "طلب انضمام تاجر جديد - متجر كارامل",
        `اسم المكان / البراند: ${name}`,
        `الفئة والنشاط: ${activity}`,
        `رقم التواصل: ${phone}`,
        details ? `تفاصيل إضافية: ${details}` : ""
    ].filter(Boolean).join("\n");

    const waNum = typeof getSafeWhatsAppNumber === "function" ? getSafeWhatsAppNumber() : "201055436305";
    const waUrl = `https://wa.me/${waNum}?text=${encodeURIComponent(msgLines)}`;
    closeBecomeMerchantModal();
    if (typeof safeLaunchWhatsApp === "function") safeLaunchWhatsApp(waUrl);
    else window.open(waUrl, "_blank", "noopener,noreferrer");
}

// ============================================================================
// 2. SERVICE INFO & CONFIRMATION MODALS
// ============================================================================

const SERVICE_INFO_MAP = {
    payment: {
        title: "طرق الدفع المتاحة",
        html: `
            <ul style="margin:0;padding-right:18px;font-size:14px;line-height:1.8;">
                <li><strong>الدفع عند الاستلام (كاش):</strong> متاح لجميع الطلبات داخل السويس بعد معاينة الأوردر.</li>
                <li><strong>فودافون كاش / إنستا باي (InstaPay):</strong> متاح للدفع المسبق أو لتأكيد الطلبات الخاصة والهدايا.</li>
                <li>لا توجد أي رسوم خفية — الإجمالي الظاهر في السلة هو المبلغ النهائي للمنتجات.</li>
            </ul>
        `
    },
    delivery: {
        title: "سياسة الشحن والتوصيل",
        html: `
            <ul style="margin:0;padding-right:18px;font-size:14px;line-height:1.8;">
                <li><strong>توصيل سريع داخل السويس:</strong> خلال 24 إلى 48 ساعة حسب المنطقة.</li>
                <li>يتم التواصل معك هاتفياً أو عبر واتساب قبل تحرك المندوب لتأكيد الموعد المناسب.</li>
                <li>إمكانية تجميع أكثر من منتج من تجار مختلفين في شحنة واحدة لتوفير مصاريف الشحن.</li>
            </ul>
        `
    },
    return: {
        title: "سياسة الاستبدال والاسترجاع",
        html: `
            <ul style="margin:0;padding-right:18px;font-size:14px;line-height:1.8;">
                <li><strong>حق المعاينة عند الاستلام:</strong> يمكنك فحص المنتج والتأكد من مطابقته للمواصفات قبل الدفع.</li>
                <li><strong>الاستبدال والاسترجاع:</strong> متاح خلال 3 أيام من الاستلام بشرط أن يكون المنتج بحالته الأصلية وغلافه.</li>
                <li>العطور ومستحضرات التجميل المفتوحة والهدايا المنفذة بالاسم لا تُسترجع إلا في حالة وجود عيب تصنيع.</li>
            </ul>
        `
    }
};

function openServiceInfoModal(kind) {
    const modal = document.getElementById("serviceInfoModal");
    const titleEl = document.getElementById("serviceInfoModalTitle");
    const bodyEl = document.getElementById("serviceInfoModalBody");
    const info = SERVICE_INFO_MAP[kind] || SERVICE_INFO_MAP.payment;
    if (!modal || !titleEl || !bodyEl) return;

    titleEl.textContent = info.title;
    bodyEl.innerHTML = info.html;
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

let pendingConfirmCallback = null;

function openConfirmModal(title, message, onConfirm, okLabel = "تأكيد") {
    const modal = document.getElementById("confirmActionModal");
    const titleEl = document.getElementById("confirmModalTitle");
    const msgEl = document.getElementById("confirmModalMessage");
    const okBtn = document.getElementById("confirmModalOkBtn");
    if (!modal) {
        if (typeof onConfirm === "function") onConfirm();
        return;
    }
    if (titleEl) titleEl.textContent = title || "تأكيد العملية";
    if (msgEl) msgEl.textContent = message || "";
    if (okBtn) okBtn.textContent = okLabel || "تأكيد";
    pendingConfirmCallback = typeof onConfirm === "function" ? onConfirm : null;

    modal.classList.add("open");
    if (typeof syncBodyScrollLock === "function") syncBodyScrollLock();
    if (typeof pushOverlayState === "function") pushOverlayState("confirm");
}

function closeConfirmModal(fromPopState = false, clearCallback = true) {
    const modal = document.getElementById("confirmActionModal");
    if (modal) modal.classList.remove("open");
    if (clearCallback) pendingConfirmCallback = null;
    if (typeof syncBodyScrollLock === "function") syncBodyScrollLock();
    if (!fromPopState && typeof removeOverlayState === "function") removeOverlayState("confirm");
}

function executeConfirmedAction() {
    const cb = pendingConfirmCallback;
    closeConfirmModal(false, true);
    if (typeof cb === "function") cb();
}

// ============================================================================
// 3. CUSTOMER GEOLOCATION (GPS) IN CART
// ============================================================================

function requestCustomerLocation() {
    const btnText = document.getElementById("cartLocationBtnText");
    const preview = document.getElementById("cartLocationPreview");
    if (!("geolocation" in navigator)) {
        if (typeof showCaramelToast === "function") showCaramelToast("المتصفح لا يدعم تحديد الموقع الجغرافي");
        return;
    }
    if (btnText) btnText.textContent = "جاري تحديد موقعك...";

    navigator.geolocation.getCurrentPosition(
        pos => {
            const coords = {
                lat: Number(pos.coords.latitude.toFixed(6)),
                lng: Number(pos.coords.longitude.toFixed(6))
            };
            writeGlobalState("customerLocationCoords", coords);
            if (btnText) btnText.textContent = "تم تحديد الموقع بنجاح ✓";
            if (preview) {
                preview.innerHTML = `رابط الموقع: <a href="https://maps.google.com/?q=${coords.lat},${coords.lng}" target="_blank" rel="noopener noreferrer">فتح على الخريطة (${coords.lat}, ${coords.lng})</a>`;
                preview.classList.remove("is-hidden");
            }
            if (typeof showCaramelToast === "function") showCaramelToast("تم إرفاق اللوكيشن بطلبك ✓");
        },
        () => {
            if (btnText) btnText.textContent = "تحديد موقعي الحالي (اللوكيشن)";
            if (typeof showCaramelToast === "function") showCaramelToast("تعذر الوصول للموقع — تأكد من تفعيل الـ GPS");
        },
        { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
    );
}

function clearCustomerLocation() {
    writeGlobalState("customerLocationCoords", null);
    const btnText = document.getElementById("cartLocationBtnText");
    const preview = document.getElementById("cartLocationPreview");
    if (btnText) btnText.textContent = "تحديد موقعي الحالي (اللوكيشن)";
    if (preview) {
        preview.innerHTML = "";
        preview.classList.add("is-hidden");
    }
}

// ============================================================================
// 4. SPLASH SCREEN, SCROLL PROGRESS, PUSH PILL & APP BOOTSTRAP
// ============================================================================

function hideSplashScreenSmoothly() {
    const splash = document.getElementById("caramelSplashScreen");
    if (!splash || splash.classList.contains("hidden")) return;
    splash.classList.add("hidden");
    setTimeout(() => {
        splash.style.display = "none";
    }, 450);
}

function setupScrollProgressAndFab() {
    const progressFill = document.getElementById("scrollProgressFill");
    const backToTopFab = document.getElementById("backToTopFab");

    const onScroll = () => {
        const scrollTop = window.scrollY || (document.scrollingElement ? document.scrollingElement.scrollTop : 0) || 0;
        const docHeight = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
        const pct = Math.min(100, Math.max(0, (scrollTop / docHeight) * 100));
        if (progressFill) progressFill.style.width = `${pct}%`;
        if (backToTopFab) backToTopFab.classList.toggle("visible", scrollTop > 420);
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
}

function enableCaramelPush() {
    const btn = document.getElementById("caramelPushBtn");
    const label = document.getElementById("caramelPushBtnText");
    if (window.OneSignalDeferred && !window.__caramelOneSignalUnconfigured) {
        window.OneSignalDeferred.push(async function(OneSignal) {
            try {
                await OneSignal.Notifications.requestPermission();
                if (label) label.textContent = "تم تفعيل الإشعارات ✓";
                setTimeout(() => {
                    if (btn) btn.classList.add("is-hidden");
                }, 1600);
            } catch (e) {
                if (typeof showCaramelToast === "function") showCaramelToast("تعذر تفعيل الإشعارات حالياً");
            }
        });
    } else if (typeof showCaramelToast === "function") {
        showCaramelToast("خدمة الإشعارات قيد التجهيز");
    }
}

function fixPreviewWhatsAppButton() {
    const waBtn = document.getElementById("previewWhatsAppBtn");
    if (!waBtn || waBtn.dataset.waBound === "1") return;
    waBtn.dataset.waBound = "1";
    waBtn.addEventListener("click", (e) => {
        const href = waBtn.getAttribute("href");
        if (href && href !== "#") {
            e.preventDefault();
            if (typeof safeLaunchWhatsApp === "function") safeLaunchWhatsApp(href);
            else window.open(href, "_blank", "noopener,noreferrer");
        }
    });
}

let isInitializingCaramelApp = false;
let hasInitializedCaramelApp = false;

async function initCaramelStoreApp() {
    if (isInitializingCaramelApp || hasInitializedCaramelApp) return;
    isInitializingCaramelApp = true;

    const runSafeStep = async (fn) => {
        try {
            return await fn();
        } catch (stepErr) {
            return undefined;
        }
    };

    try {
        await runSafeStep(() => setupScrollProgressAndFab());
        await runSafeStep(() => fixPreviewWhatsAppButton());

        if (typeof initThemeMode === "function") await runSafeStep(() => initThemeMode());
        if (typeof hydrateQuickTopTabsIcons === "function") await runSafeStep(() => hydrateQuickTopTabsIcons());
        if (typeof loadCustomerProfileToInputs === "function") await runSafeStep(() => loadCustomerProfileToInputs());
        if (typeof updateCartUI === "function") await runSafeStep(() => updateCartUI());
        if (typeof updateWishlistUI === "function") await runSafeStep(() => updateWishlistUI());
        if (typeof syncSupportWhatsAppLinks === "function") await runSafeStep(() => syncSupportWhatsAppLinks());

        // Load store config & catalog products
        if (typeof loadStoreConfigFromJson === "function") {
            const cfg = await runSafeStep(() => loadStoreConfigFromJson(false));
            if (cfg && typeof applyStoreConfig === "function") await runSafeStep(() => applyStoreConfig(cfg));
        }

        if (typeof loadAllCatalogProducts === "function") {
            await runSafeStep(() => loadAllCatalogProducts());
        }

        if (typeof rebuildSearchIndex === "function") await runSafeStep(() => rebuildSearchIndex());
        if (typeof renderMerchantsQuickStrip === "function") await runSafeStep(() => renderMerchantsQuickStrip());
        if (typeof renderSpotlightBoxes === "function") await runSafeStep(() => renderSpotlightBoxes());
        if (typeof renderProducts === "function") await runSafeStep(() => renderProducts(readGlobalState("currentCategory", "all")));

        // Handle URL query params (?product=ID, ?merchant=NAME, or ?search=QUERY)
        try {
            const params = new URLSearchParams(window.location.search);
            const merchantParam = params.get("merchant");
            const productParam = params.get("product");
            const searchParam = params.get("search") || params.get("q");
            if (searchParam) {
                const searchInput = document.getElementById("homeSearchInput");
                if (searchInput) {
                    searchInput.value = searchParam;
                    if (typeof updateSearchCancelButton === "function") updateSearchCancelButton();
                    if (typeof renderProducts === "function") renderProducts(readGlobalState("currentCategory", "all"));
                }
            }
            if (merchantParam && typeof filterByMerchant === "function") {
                filterByMerchant(merchantParam, false);
            }
            if (productParam && typeof openImageModal === "function") {
                const prods = readGlobalState("PRODUCTS", []);
                const target = prods.find(p => String(p.id) === String(productParam));
                if (target) openImageModal(target.img, target.id);
            }
        } catch (e) {}

        hasInitializedCaramelApp = true;
    } finally {
        isInitializingCaramelApp = false;
        setTimeout(hideSplashScreenSmoothly, 650);
    }
}

if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initCaramelStoreApp, { once: true });
} else {
    initCaramelStoreApp();
}

// Safety fallback so splash screen never blocks UI
setTimeout(hideSplashScreenSmoothly, 3200);
