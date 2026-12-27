import { useEffect, useMemo, useState } from "react";
import api from "../../api/axios";
import { downloadCsv, ordersToCsv } from "../../utils/orders";
import { exportInvoicePdf, exportOrderPdf, exportOrdersListPdf } from "../../utils/pdf";

function OrderHistory() {

    const [orders, setOrders] = useState([]);
    const [search, setSearch] = useState("");
    const [filter, setFilter] = useState("TOUS");

    const [selectedOrder, setSelectedOrder] = useState(null);
    const [showDetails, setShowDetails] = useState(false);

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");


    // =========================================================
    // LOAD HISTORY
    // =========================================================



    const loadHistory = async (keyword = "") => {

        try {

            setLoading(true);
            setError("");

            const response = await api.get("/orders/history", {
                params: keyword.trim()
                    ? { search: keyword.trim() }
                    : {}
            });

            setOrders(response.data || []);

        } catch (err) {

            console.error(err);

            setError(
                err.response?.data?.message ||
                "Impossible de charger l'historique des commandes."
            );

        } finally {

            setLoading(false);

        }

    };


    // =========================================================
    // SEARCH
    // =========================================================

    const handleSearch = () => {
        loadHistory(search);
    };


    const handleSearchKeyDown = (event) => {

        if (event.key === "Enter") {
            handleSearch();
        }

    };


    const clearSearch = () => {

        setSearch("");
        loadHistory("");

    };


    // =========================================================
    // FILTER
    // =========================================================

    const filteredOrders = useMemo(() => {

        if (filter === "TOUS") {
            return orders;
        }

        return orders.filter(
            order =>
                order.status?.toUpperCase() === filter
        );

    }, [orders, filter]);


    // =========================================================
    // STATISTICS
    // =========================================================

    const totalHistory = orders.length;

    const deliveredCount = orders.filter(
        order =>
            order.status?.toUpperCase() === "LIVREE"
    ).length;

    const cancelledCount = orders.filter(
        order =>
            order.status?.toUpperCase() === "ANNULEE"
    ).length;

    const deliveredRevenue = orders
        .filter(
            order =>
                order.status?.toUpperCase() === "LIVREE"
        )
        .reduce(
            (sum, order) =>
                sum + Number(order.total || 0),
            0
        );


    // =========================================================
    // STATUS
    // =========================================================

    const getStatusClass = (status) => {

        if (status === "LIVREE") {
            return "history-status delivered";
        }

        if (status === "ANNULEE") {
            return "history-status cancelled";
        }

        return "history-status";

    };


    const getStatusLabel = (status) => {

        if (status === "LIVREE") {
            return "Livrée";
        }

        if (status === "ANNULEE") {
            return "Annulée";
        }

        return status || "-";

    };


    // =========================================================
    // FORMAT DATE
    // =========================================================

    const formatDate = (date) => {

        if (!date) {
            return "-";
        }

        try {

            return new Date(date).toLocaleDateString(
                "fr-FR",
                {
                    day: "2-digit",
                    month: "2-digit",
                    year: "numeric"
                }
            );

        } catch {

            return "-";

        }

    };


    const formatDateTime = (date) => {

        if (!date) {
            return "-";
        }

        try {

            return new Date(date).toLocaleString(
                "fr-FR",
                {
                    day: "2-digit",
                    month: "2-digit",
                    year: "numeric",
                    hour: "2-digit",
                    minute: "2-digit"
                }
            );

        } catch {

            return "-";

        }

    };


    // =========================================================
    // SHOW DETAILS
    // =========================================================

    const showOrderDetails = (order) => {

        setSelectedOrder(order);
        setShowDetails(true);

    };


    const closeDetails = () => {

        setSelectedOrder(null);
        setShowDetails(false);

    };


    // =========================================================
    // REFRESH
    // =========================================================

    const refreshHistory = () => {

        loadHistory(search);

    };


    // Chargement initial, lancé juste après le premier affichage
    useEffect(() => {
        const timer = setTimeout(() => { loadHistory(); }, 0);
        return () => clearTimeout(timer);
    }, []);

    return (

        <div className="order-history-page">


            {/* =================================================
                CUSTOM CSS
            ================================================= */}

            <style>{`

                .order-history-page {
                    padding: 10px;
                    min-height: 100%;
                    background: #f7f8fc;
                }

                .history-header {
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                    margin-bottom: 28px;
                    gap: 20px;
                }

                .history-title {
                    margin: 0;
                    font-size: 28px;
                    font-weight: 700;
                    color: #1f2937;
                }

                .history-subtitle {
                    margin-top: 6px;
                    margin-bottom: 0;
                    color: #6b7280;
                    font-size: 14px;
                }

                .refresh-button {
                    border: none;
                    background: white;
                    color: #374151;
                    border-radius: 10px;
                    padding: 10px 16px;
                    box-shadow: 0 2px 10px rgba(0,0,0,0.06);
                    transition: 0.2s;
                }

                .refresh-button:hover {
                    background: #f3f4f6;
                    transform: translateY(-1px);
                }

                .history-stat-card {
                    background: white;
                    border: none;
                    border-radius: 16px;
                    padding: 20px;
                    height: 100%;
                    box-shadow: 0 4px 18px rgba(0,0,0,0.05);
                    transition: 0.2s;
                }

                .history-stat-card:hover {
                    transform: translateY(-2px);
                    box-shadow: 0 8px 25px rgba(0,0,0,0.08);
                }

                .history-stat-top {
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                }

                .history-stat-label {
                    color: #6b7280;
                    font-size: 13px;
                    font-weight: 600;
                }

                .history-stat-value {
                    font-size: 27px;
                    font-weight: 750;
                    margin-top: 8px;
                    color: #111827;
                }

                .history-stat-icon {
                    width: 44px;
                    height: 44px;
                    border-radius: 12px;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    font-size: 20px;
                    font-weight: 700;
                }

                .icon-blue {
                    background: #e8f1ff;
                    color: #2563eb;
                }

                .icon-green {
                    background: #e8f8ef;
                    color: #16a34a;
                }

                .icon-red {
                    background: #feecec;
                    color: #dc2626;
                }

                .icon-money {
                    background: #fff6df;
                    color: #d97706;
                }

                .history-toolbar {
                    background: white;
                    border-radius: 16px;
                    padding: 18px;
                    margin-top: 25px;
                    margin-bottom: 18px;
                    box-shadow: 0 4px 18px rgba(0,0,0,0.05);
                }

                .history-search {
                    position: relative;
                }

                .history-search input {
                    height: 45px;
                    border-radius: 10px;
                    border: 1px solid #e5e7eb;
                    padding-left: 42px;
                    padding-right: 90px;
                }

                .history-search input:focus {
                    border-color: #86efac;
                    box-shadow: 0 0 0 3px rgba(34,197,94,0.1);
                }

                .search-icon {
                    position: absolute;
                    left: 15px;
                    top: 11px;
                    color: #9ca3af;
                    z-index: 2;
                }

                .search-actions {
                    position: absolute;
                    right: 6px;
                    top: 5px;
                    display: flex;
                    gap: 4px;
                }

                .search-actions button {
                    border: none;
                    background: transparent;
                    color: #6b7280;
                    width: 35px;
                    height: 35px;
                    border-radius: 8px;
                }

                .search-actions button:hover {
                    background: #f3f4f6;
                }

                .filter-buttons {
                    display: flex;
                    gap: 8px;
                    flex-wrap: wrap;
                    justify-content: flex-end;
                }

                .filter-button {
                    border: 1px solid #e5e7eb;
                    background: white;
                    color: #6b7280;
                    border-radius: 9px;
                    padding: 9px 15px;
                    font-size: 13px;
                    font-weight: 600;
                    transition: 0.2s;
                }

                .filter-button:hover {
                    background: #f9fafb;
                }

                .filter-button.active {
                    background: #111827;
                    color: white;
                    border-color: #111827;
                }

                .filter-button.active-green {
                    background: #16a34a;
                    color: white;
                    border-color: #16a34a;
                }

                .filter-button.active-red {
                    background: #dc2626;
                    color: white;
                    border-color: #dc2626;
                }

                .history-table-card {
                    background: white;
                    border-radius: 16px;
                    overflow: hidden;
                    box-shadow: 0 4px 18px rgba(0,0,0,0.05);
                }

                .history-table-header {
                    padding: 18px 20px;
                    border-bottom: 1px solid #f0f0f0;
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                }

                .history-table-title {
                    margin: 0;
                    font-size: 17px;
                    font-weight: 700;
                    color: #1f2937;
                }

                .history-count {
                    color: #6b7280;
                    font-size: 13px;
                }

                .history-table {
                    margin: 0;
                    vertical-align: middle;
                }

                .history-table thead th {
                    background: #fafafa;
                    color: #6b7280;
                    font-size: 11px;
                    text-transform: uppercase;
                    letter-spacing: 0.5px;
                    font-weight: 700;
                    border-bottom: 1px solid #eeeeee;
                    padding: 14px 16px;
                    white-space: nowrap;
                }

                .history-table tbody td {
                    padding: 15px 16px;
                    border-bottom: 1px solid #f1f1f1;
                    color: #374151;
                    font-size: 13px;
                }

                .history-table tbody tr {
                    transition: 0.15s;
                }

                .history-table tbody tr:hover {
                    background: #fafafa;
                }

                .order-id {
                    font-weight: 700;
                    color: #111827;
                }

                .client-name {
                    font-weight: 650;
                    color: #1f2937;
                }

                .client-phone {
                    color: #6b7280;
                    font-size: 12px;
                    margin-top: 3px;
                }

                .history-status {
                    display: inline-flex;
                    align-items: center;
                    gap: 6px;
                    padding: 6px 10px;
                    border-radius: 20px;
                    font-size: 11px;
                    font-weight: 700;
                }

                .history-status.delivered {
                    background: #eaf8ef;
                    color: #15803d;
                }

                .history-status.cancelled {
                    background: #fef0f0;
                    color: #dc2626;
                }

                .status-circle {
                    width: 7px;
                    height: 7px;
                    border-radius: 50%;
                    background: currentColor;
                }

                .product-list {
                    max-width: 230px;
                }

                .product-line {
                    font-size: 12px;
                    margin-bottom: 3px;
                    white-space: nowrap;
                    overflow: hidden;
                    text-overflow: ellipsis;
                }

                .product-more {
                    color: #9ca3af;
                    font-size: 11px;
                }

                .history-details-button {
                    border: 1px solid #e5e7eb;
                    background: white;
                    border-radius: 8px;
                    padding: 7px 12px;
                    font-size: 12px;
                    font-weight: 600;
                    color: #374151;
                    transition: 0.2s;
                }

                .history-details-button:hover {
                    background: #111827;
                    color: white;
                    border-color: #111827;
                }

                .empty-history {
                    text-align: center;
                    padding: 70px 20px;
                    color: #9ca3af;
                }

                .empty-icon {
                    font-size: 45px;
                    margin-bottom: 12px;
                }

                .loading-history {
                    text-align: center;
                    padding: 70px;
                    color: #6b7280;
                }

                .error-history {
                    margin-top: 20px;
                    border-radius: 10px;
                }

                .modal-overlay-history {
                    position: fixed;
                    inset: 0;
                    background: rgba(17,24,39,0.58);
                    backdrop-filter: blur(4px);
                    z-index: 9999;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    padding: 20px;
                }

                .history-modal {
                    background: white;
                    width: 100%;
                    max-width: 760px;
                    max-height: 90vh;
                    overflow-y: auto;
                    border-radius: 18px;
                    box-shadow: 0 20px 60px rgba(0,0,0,0.25);
                }

                .history-modal-header {
                    padding: 20px 24px;
                    border-bottom: 1px solid #eeeeee;
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                }

                .modal-order-title {
                    margin: 0;
                    font-size: 20px;
                    font-weight: 750;
                }

                .modal-close {
                    border: none;
                    background: #f3f4f6;
                    width: 35px;
                    height: 35px;
                    border-radius: 50%;
                    font-size: 18px;
                }

                .modal-close:hover {
                    background: #e5e7eb;
                }

                .history-modal-body {
                    padding: 24px;
                }

                .detail-section {
                    margin-bottom: 25px;
                }

                .detail-section-title {
                    font-size: 13px;
                    font-weight: 750;
                    color: #374151;
                    text-transform: uppercase;
                    letter-spacing: 0.5px;
                    margin-bottom: 14px;
                }

                .detail-grid {
                    display: grid;
                    grid-template-columns: repeat(2, 1fr);
                    gap: 12px;
                }

                .detail-item {
                    background: #f9fafb;
                    border-radius: 10px;
                    padding: 12px 14px;
                }

                .detail-label {
                    color: #9ca3af;
                    font-size: 11px;
                    margin-bottom: 4px;
                }

                .detail-value {
                    color: #1f2937;
                    font-size: 13px;
                    font-weight: 600;
                    word-break: break-word;
                }

                .modal-product {
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                    padding: 12px 0;
                    border-bottom: 1px solid #f1f1f1;
                }

                .modal-product-name {
                    font-weight: 600;
                    color: #374151;
                }

                .modal-product-quantity {
                    color: #6b7280;
                    font-size: 12px;
                }

                .modal-product-price {
                    font-weight: 700;
                    color: #111827;
                }

                .total-box {
                    margin-top: 15px;
                    background: #111827;
                    color: white;
                    border-radius: 12px;
                    padding: 16px;
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                }

                .total-value {
                    font-size: 20px;
                    font-weight: 750;
                }

                .cancellation-box {
                    background: #fff5f5;
                    border: 1px solid #fecaca;
                    border-radius: 12px;
                    padding: 16px;
                    color: #991b1b;
                }

                .cancellation-title {
                    font-weight: 700;
                    font-size: 13px;
                    margin-bottom: 7px;
                }

                .cancellation-reason {
                    font-size: 13px;
                    line-height: 1.6;
                }

                .delivery-box {
                    background: #f0fdf4;
                    border: 1px solid #bbf7d0;
                    border-radius: 12px;
                    padding: 16px;
                    color: #166534;
                }

                @media (max-width: 768px) {

                    .history-header {
                        flex-direction: column;
                        align-items: flex-start;
                    }

                    .filter-buttons {
                        justify-content: flex-start;
                        margin-top: 12px;
                    }

                    .detail-grid {
                        grid-template-columns: 1fr;
                    }

                    .history-table {
                        min-width: 1000px;
                    }

                }

            `}</style>


            {/* =================================================
                HEADER
            ================================================= */}

            <div className="history-header">

                <div>

                    <h2 className="history-title">
                        Order History
                    </h2>

                    <p className="history-subtitle">
                        Historique des commandes livrées et annulées
                    </p>

                </div>


                <div className="d-flex gap-2">

                    <button
                        className="refresh-button"
                        disabled={filteredOrders.length === 0}
                        title="Exporter la liste affichée (Excel)"
                        onClick={() => {
                            const { headers, rows } = ordersToCsv(filteredOrders);
                            downloadCsv(
                                `historique-commandes-${new Date().toISOString().slice(0, 10)}.csv`,
                                headers,
                                rows
                            );
                        }}
                    >
                        ⤓ &nbsp; Excel (CSV)
                    </button>

                    <button
                        className="refresh-button"
                        disabled={filteredOrders.length === 0}
                        title="Exporter la liste affichée en PDF"
                        onClick={() => exportOrdersListPdf(filteredOrders, { title: "Historique des commandes" })}
                    >
                        ⤓ &nbsp; PDF
                    </button>

                    <button
                        className="refresh-button"
                        onClick={refreshHistory}
                    >
                        ↻ &nbsp; Actualiser
                    </button>

                </div>

            </div>


            {/* =================================================
                STATISTICS
            ================================================= */}

            <div className="row g-3">

                <div className="col-xl-3 col-md-6">

                    <div className="history-stat-card">

                        <div className="history-stat-top">

                            <div>
                                <div className="history-stat-label">
                                    Total historique
                                </div>

                                <div className="history-stat-value">
                                    {totalHistory}
                                </div>
                            </div>

                            <div className="history-stat-icon icon-blue">
                                ◉
                            </div>

                        </div>

                    </div>

                </div>


                <div className="col-xl-3 col-md-6">

                    <div className="history-stat-card">

                        <div className="history-stat-top">

                            <div>
                                <div className="history-stat-label">
                                    Commandes livrées
                                </div>

                                <div className="history-stat-value">
                                    {deliveredCount}
                                </div>
                            </div>

                            <div className="history-stat-icon icon-green">
                                ✓
                            </div>

                        </div>

                    </div>

                </div>


                <div className="col-xl-3 col-md-6">

                    <div className="history-stat-card">

                        <div className="history-stat-top">

                            <div>
                                <div className="history-stat-label">
                                    Commandes annulées
                                </div>

                                <div className="history-stat-value">
                                    {cancelledCount}
                                </div>
                            </div>

                            <div className="history-stat-icon icon-red">
                                ×
                            </div>

                        </div>

                    </div>

                </div>


                <div className="col-xl-3 col-md-6">

                    <div className="history-stat-card">

                        <div className="history-stat-top">

                            <div>
                                <div className="history-stat-label">
                                    Chiffre d'affaires livré
                                </div>

                                <div className="history-stat-value">
                                    {deliveredRevenue.toFixed(2)}
                                    {" DT"}
                                </div>
                            </div>

                            <div className="history-stat-icon icon-money">
                                $
                            </div>

                        </div>

                    </div>

                </div>

            </div>


            {/* =================================================
                TOOLBAR
            ================================================= */}

            <div className="history-toolbar">

                <div className="row align-items-center g-3">

                    <div className="col-lg-7">

                        <div className="history-search">

                            <span className="search-icon">
                                🔍
                            </span>

                            <input
                                type="text"
                                className="form-control"
                                placeholder="Rechercher : nom, prénom, référence ou téléphone..."
                                value={search}
                                onChange={(e) =>
                                    setSearch(e.target.value)
                                }
                                onKeyDown={handleSearchKeyDown}
                            />

                            <div className="search-actions">

                                {search && (

                                    <button
                                        type="button"
                                        onClick={clearSearch}
                                        title="Effacer"
                                    >
                                        ×
                                    </button>

                                )}

                                <button
                                    type="button"
                                    onClick={handleSearch}
                                    title="Rechercher"
                                >
                                    ↵
                                </button>

                            </div>

                        </div>

                    </div>


                    <div className="col-lg-5">

                        <div className="filter-buttons">

                            <button
                                className={
                                    "filter-button " +
                                    (
                                        filter === "TOUS"
                                            ? "active"
                                            : ""
                                    )
                                }
                                onClick={() =>
                                    setFilter("TOUS")
                                }
                            >
                                Tous
                            </button>


                            <button
                                className={
                                    "filter-button " +
                                    (
                                        filter === "LIVREE"
                                            ? "active-green"
                                            : ""
                                    )
                                }
                                onClick={() =>
                                    setFilter("LIVREE")
                                }
                            >
                                ✓ Livrées
                            </button>


                            <button
                                className={
                                    "filter-button " +
                                    (
                                        filter === "ANNULEE"
                                            ? "active-red"
                                            : ""
                                    )
                                }
                                onClick={() =>
                                    setFilter("ANNULEE")
                                }
                            >
                                × Annulées
                            </button>

                        </div>

                    </div>

                </div>

            </div>


            {/* =================================================
                ERROR
            ================================================= */}

            {error && (

                <div className="alert alert-danger error-history">
                    {error}
                </div>

            )}


            {/* =================================================
                TABLE
            ================================================= */}

            <div className="history-table-card">

                <div className="history-table-header">

                    <div>

                        <h5 className="history-table-title">
                            Historique des commandes
                        </h5>

                        <span className="history-count">
                            {filteredOrders.length} commande(s)
                        </span>

                    </div>

                </div>


                {loading ? (

                    <div className="loading-history">

                        <div
                            className="spinner-border mb-3"
                            role="status"
                        />

                        <div>
                            Chargement de l'historique...
                        </div>

                    </div>

                ) : filteredOrders.length === 0 ? (

                    <div className="empty-history">

                        <div className="empty-icon">
                            📦
                        </div>

                        <h5>
                            Aucun historique trouvé
                        </h5>

                        <p>
                            Aucune commande livrée ou annulée
                            ne correspond à votre recherche.
                        </p>

                    </div>

                ) : (

                    <div className="table-responsive">

                        <table className="table history-table">

                            <thead>

                                <tr>

                                    <th>
                                        Commande
                                    </th>

                                    <th>
                                        Client
                                    </th>

                                    <th>
                                        Statut
                                    </th>

                                    <th>
                                        Produits
                                    </th>

                                    <th>
                                        Date commande
                                    </th>

                                    <th>
                                        Date fin
                                    </th>

                                    <th>
                                        Total
                                    </th>

                                    <th>
                                        Admin
                                    </th>

                                    <th>
                                        Action
                                    </th>

                                </tr>

                            </thead>


                            <tbody>

                                {filteredOrders.map(
                                    (order) => (

                                        <tr key={order.id}>


                                            {/* ORDER ID */}

                                            <td>

                                                <span className="order-id">
                                                    #{order.id}
                                                </span>

                                            </td>


                                            {/* CLIENT */}

                                            <td>

                                                <div className="client-name">

                                                    {order.nom || "-"}
                                                    {" "}
                                                    {order.prenom || ""}

                                                </div>

                                                <div className="client-phone">

                                                    {order.telephone || "-"}

                                                </div>

                                            </td>


                                            {/* STATUS */}

                                            <td>

                                                <span
                                                    className={getStatusClass(
                                                        order.status
                                                    )}
                                                >

                                                    <span className="status-circle" />

                                                    {getStatusLabel(
                                                        order.status
                                                    )}

                                                </span>

                                            </td>


                                            {/* PRODUCTS */}

                                            <td>

                                                <div className="product-list">

                                                    {order.items
                                                        ?.slice(0, 2)
                                                        .map(
                                                            (item) => (

                                                                <div
                                                                    key={
                                                                        item.id
                                                                    }
                                                                    className="product-line"
                                                                >

                                                                    {item.product?.name ||
                                                                        "Produit"}

                                                                    {" × "}

                                                                    {item.quantity}

                                                                </div>

                                                            )
                                                        )
                                                    }


                                                    {order.items &&
                                                        order.items.length > 2 && (

                                                            <div className="product-more">

                                                                +
                                                                {order.items.length - 2}
                                                                {" autres"}

                                                            </div>

                                                        )
                                                    }

                                                </div>

                                            </td>


                                            {/* ORDER DATE */}

                                            <td>

                                                {formatDate(
                                                    order.dateCommande
                                                )}

                                            </td>


                                            {/* COMPLETED DATE */}

                                            <td>

                                                {formatDate(
                                                    order.completedDate
                                                )}

                                            </td>


                                            {/* TOTAL */}

                                            <td>

                                                <strong>
                                                    {Number(
                                                        order.total || 0
                                                    ).toFixed(2)}
                                                    {" DT"}
                                                </strong>

                                            </td>


                                            {/* ADMIN */}

                                            <td>

                                                {order.admin ? (

                                                    <span>
                                                        {order.admin.username}
                                                    </span>

                                                ) : (

                                                    <span className="text-muted">
                                                        -
                                                    </span>

                                                )}

                                            </td>


                                            {/* ACTION */}

                                            <td>

                                                <button
                                                    className="history-details-button"
                                                    onClick={() =>
                                                        showOrderDetails(
                                                            order
                                                        )
                                                    }
                                                >
                                                    Details
                                                </button>

                                            </td>

                                        </tr>

                                    )
                                )}

                            </tbody>

                        </table>

                    </div>

                )}

            </div>


            {/* =================================================
                DETAILS MODAL
            ================================================= */}

            {showDetails && selectedOrder && (

                <div
                    className="modal-overlay-history"
                    onClick={closeDetails}
                >

                    <div
                        className="history-modal"
                        onClick={(e) =>
                            e.stopPropagation()
                        }
                    >


                        {/* HEADER */}

                        <div className="history-modal-header">

                            <div>

                                <h4 className="modal-order-title">

                                    Commande #
                                    {selectedOrder.id}

                                </h4>

                                <div className="mt-2">

                                    <span
                                        className={getStatusClass(
                                            selectedOrder.status
                                        )}
                                    >

                                        <span className="status-circle" />

                                        {getStatusLabel(
                                            selectedOrder.status
                                        )}

                                    </span>

                                </div>

                            </div>


                            <div className="d-flex gap-2 ms-auto me-2">
                                <button className="refresh-button" onClick={() => exportOrderPdf(selectedOrder, { admin: true })}>
                                    Bon PDF
                                </button>
                                {selectedOrder.status !== "ANNULEE" && (
                                    <button className="refresh-button" onClick={() => exportInvoicePdf(selectedOrder)}>
                                        Facture
                                    </button>
                                )}
                            </div>

                            <button
                                className="modal-close"
                                onClick={closeDetails}
                            >
                                ×
                            </button>

                        </div>


                        {/* BODY */}

                        <div className="history-modal-body">


                            {/* CLIENT */}

                            <div className="detail-section">

                                <div className="detail-section-title">
                                    Informations client
                                </div>


                                <div className="detail-grid">

                                    <div className="detail-item">

                                        <div className="detail-label">
                                            Nom complet
                                        </div>

                                        <div className="detail-value">

                                            {selectedOrder.nom || "-"}
                                            {" "}
                                            {selectedOrder.prenom || ""}

                                        </div>

                                    </div>


                                    <div className="detail-item">

                                        <div className="detail-label">
                                            Téléphone
                                        </div>

                                        <div className="detail-value">

                                            {selectedOrder.telephone || "-"}

                                        </div>

                                    </div>


                                    <div className="detail-item">

                                        <div className="detail-label">
                                            Email
                                        </div>

                                        <div className="detail-value">

                                            {selectedOrder.email || "-"}

                                        </div>

                                    </div>


                                    <div className="detail-item">

                                        <div className="detail-label">
                                            Adresse
                                        </div>

                                        <div className="detail-value">

                                            {selectedOrder.adresseLivraison || "-"}

                                        </div>

                                    </div>

                                </div>

                            </div>


                            {/* DATES */}

                            <div className="detail-section">

                                <div className="detail-section-title">
                                    Informations commande
                                </div>


                                <div className="detail-grid">

                                    <div className="detail-item">

                                        <div className="detail-label">
                                            Date de commande
                                        </div>

                                        <div className="detail-value">

                                            {formatDateTime(
                                                selectedOrder.dateCommande
                                            )}

                                        </div>

                                    </div>


                                    <div className="detail-item">

                                        <div className="detail-label">

                                            {
                                                selectedOrder.status ===
                                                "ANNULEE"
                                                    ? "Date d'annulation"
                                                    : "Date de livraison"
                                            }

                                        </div>

                                        <div className="detail-value">

                                            {formatDateTime(
                                                selectedOrder.completedDate
                                            )}

                                        </div>

                                    </div>


                                    <div className="detail-item">

                                        <div className="detail-label">
                                            Admin responsable
                                        </div>

                                        <div className="detail-value">

                                            {selectedOrder.admin
                                                ?.username || "-"}

                                        </div>

                                    </div>


                                    <div className="detail-item">

                                        <div className="detail-label">
                                            Statut
                                        </div>

                                        <div className="detail-value">

                                            {getStatusLabel(
                                                selectedOrder.status
                                            )}

                                        </div>

                                    </div>

                                </div>

                            </div>


                            {/* CANCELLATION */}

                            {selectedOrder.status === "ANNULEE" && (

                                <div className="detail-section">

                                    <div className="cancellation-box">

                                        <div className="cancellation-title">
                                            Motif de l'annulation
                                        </div>

                                        <div className="cancellation-reason">

                                            {selectedOrder.cancellationReason ||
                                                "Aucune raison renseignée."}

                                        </div>

                                    </div>

                                </div>

                            )}


                            {/* DELIVERY */}

                            {selectedOrder.status === "LIVREE" && (

                                <div className="detail-section">

                                    <div className="delivery-box">

                                        <strong>
                                            ✓ Commande livrée
                                        </strong>

                                        <div className="mt-1">

                                            La commande a été
                                            enregistrée comme livrée
                                            le{" "}

                                            {formatDateTime(
                                                selectedOrder.completedDate
                                            )}

                                        </div>

                                    </div>

                                </div>

                            )}


                            {/* PRODUCTS */}

                            <div className="detail-section">

                                <div className="detail-section-title">
                                    Produits commandés
                                </div>


                                {selectedOrder.items?.map(
                                    (item) => (

                                        <div
                                            className="modal-product"
                                            key={item.id}
                                        >

                                            <div>

                                                <div className="modal-product-name">

                                                    {item.product?.name ||
                                                        "Produit"}

                                                </div>

                                                <div className="modal-product-quantity">

                                                    Quantité :
                                                    {" "}
                                                    {item.quantity}

                                                </div>

                                            </div>


                                            <div className="modal-product-price">

                                                {(
                                                    Number(
                                                        item.product?.price ||
                                                        0
                                                    ) *
                                                    Number(
                                                        item.quantity || 0
                                                    )
                                                ).toFixed(2)}

                                                {" DT"}

                                            </div>

                                        </div>

                                    )
                                )}


                                <div className="total-box">

                                    <span>
                                        Total commande
                                    </span>

                                    <span className="total-value">

                                        {Number(
                                            selectedOrder.total || 0
                                        ).toFixed(2)}

                                        {" DT"}

                                    </span>

                                </div>

                            </div>

                        </div>

                    </div>

                </div>

            )}

        </div>

    );

}

export default OrderHistory;