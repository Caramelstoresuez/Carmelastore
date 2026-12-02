/* ============================================================================
   CARAMEL STORE — CARD TOP ACTIONS & SHARE BUTTON STYLES
   ============================================================================ */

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
