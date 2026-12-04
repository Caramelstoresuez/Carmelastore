(function () {
    const TRACK_ENDPOINT = "https://script.google.com/macros/s/AKfycbxF_9VvE7lce4T7N6wXMyRcITIVhVnExkfKO1JK-go9c9s-82hqwDs83KgKaHViUot42A/exec";
    const VISITOR_KEY = "caramel_visitor_uid_v1";
    const FLUSH_INTERVAL_MS = 15000;

    let eventQueue = [];
    let flushTimer = null;

    function getVisitorId() {
        try {
            let uid = localStorage.getItem(VISITOR_KEY);
            if (!uid) {
                uid = "V-" + Math.random().toString(36).slice(2, 8).toUpperCase() + "-" + Date.now().toString(36).slice(-4).toUpperCase();
                localStorage.setItem(VISITOR_KEY, uid);
            }
            return uid;
        } catch (e) {
            return "V-GUEST";
        }
    }

    function detectDeviceType() {
        const ua = navigator.userAgent || "";
        if (/iPhone|iPad|iPod/i.test(ua)) return "iPhone/iOS";
        if (/Android/i.test(ua)) return "Android";
        return "Desktop";
    }

    function extractFileName(src) {
        if (!src) return "";
        const clean = String(src).split("?")[0].split("#")[0];
        return decodeURIComponent(clean.split("/").pop() || "").trim();
    }

    function pushTrackEvent(type, productId = "", productTitle = "", detail = "") {
        eventQueue.push({
            type,
            product_id: String(productId || ""),
            product_title: String(productTitle || ""),
            detail: String(detail || "")
        });

        if (eventQueue.length >= 10) {
            flushEvents(false);
        } else if (!flushTimer) {
            flushTimer = setTimeout(() => flushEvents(false), FLUSH_INTERVAL_MS);
        }
    }

    function flushEvents(useBeacon = false) {
        clearTimeout(flushTimer);
        flushTimer = null;
        if (!eventQueue.length) return;

        const batch = eventQueue.splice(0, eventQueue.length);
        const bodyStr = JSON.stringify({
            action: "track_events",
            visitor_id: getVisitorId(),
            device: detectDeviceType(),
            events: batch
        });

        if (useBeacon && navigator.sendBeacon) {
            try {
                const blob = new Blob([bodyStr], { type: "text/plain;charset=utf-8" });
                navigator.sendBeacon(TRACK_ENDPOINT, blob);
                return;
            } catch (e) {}
        }

        fetch(TRACK_ENDPOINT, {
            method: "POST",
            headers: { "Content-Type": "text/plain;charset=utf-8" },
            body: bodyStr,
            keepalive: true
        }).catch(() => {});
    }

    try {
        if (!sessionStorage.getItem("caramel_session_tracked")) {
            sessionStorage.setItem("caramel_session_tracked", "1");
            pushTrackEvent("visit", "", "الصفحة الرئيسية", document.referrer || "مباشر");
        }
    } catch (e) {}

    window.addEventListener("load", () => {
        if (typeof window.openImageModal === "function") {
            const origOpenModal = window.openImageModal;
            window.openImageModal = function (imgSrc, productId, ...rest) {
                const prods = (typeof PRODUCTS !== "undefined" && Array.isArray(PRODUCTS)) ? PRODUCTS : [];
                const prod = prods.find(p => String(p.id) === String(productId));
                const imgName = extractFileName(imgSrc || prod?.img);
                pushTrackEvent("view_product", productId, prod?.title || "", imgName);
                if (imgName) pushTrackEvent("view_image", productId, prod?.title || "", imgName);
                return origOpenModal.apply(this, [imgSrc, productId, ...rest]);
            };
        }

        if (typeof window.addToCart === "function") {
            const origAddToCart = window.addToCart;
            window.addToCart = function (product, ...rest) {
                if (product) {
                    pushTrackEvent("add_to_cart", product.id, product.title, extractFileName(product.img));
                }
                return origAddToCart.apply(this, [product, ...rest]);
            };
        }

        if (typeof window.checkoutOnWhatsApp === "function") {
            const origCheckout = window.checkoutOnWhatsApp;
            window.checkoutOnWhatsApp = function (...args) {
                pushTrackEvent("checkout", "", "تأكيد طلب", "");
                flushEvents(false);
                return origCheckout.apply(this, args);
            };
        }
    });

    document.addEventListener("click", (e) => {
        const imgEl = e.target.closest("img");
        if (!imgEl) return;
        const card = imgEl.closest("[data-product-id], .product-card");
        const prodId = card?.getAttribute("data-product-id") || "";
        const title = card?.querySelector(".product-title, h3, h4")?.textContent?.trim() || imgEl.alt || "";
        const fileName = extractFileName(imgEl.getAttribute("src"));
        if (fileName && (prodId || title)) {
            pushTrackEvent("view_image", prodId, title, fileName);
        }
    }, { passive: true });

    document.addEventListener("visibilitychange", () => {
        if (document.visibilityState === "hidden") flushEvents(true);
    });
    window.addEventListener("pagehide", () => flushEvents(true));

    window.trackCaramelCustomEvent = pushTrackEvent;
})();
