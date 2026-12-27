import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { toast } from "react-toastify";
import {
    FaBoxOpen,
    FaClock,
    FaEye,
    FaFileCsv,
    FaFilePdf,
    FaStickyNote,
    FaHandPaper,
    FaHistory,
    FaPrint,
    FaSearch,
    FaSyncAlt,
    FaTrashAlt,
    FaTruck,
    FaUndo,
    FaUserSlash
} from "react-icons/fa";
import api from "../../api/axios";
import {
    apiErrorMessage,
    downloadCsv,
    formatDate,
    formatDT,
    getCurrentUser,
    NEXT_ACTION_LABELS,
    NEXT_STATUSES,
    ordersToCsv,
    statusLabel
} from "../../utils/orders";
import "./Orders.css";
import { exportInvoicePdf, exportOrderPdf, exportOrdersListPdf } from "../../utils/pdf";


const ACTIVE_STATUSES = ["EN_ATTENTE", "EN_PREPARATION", "EXPEDIEE"];

const REFRESH_MS = 30000;


// =========================================================
// FACTURE / BON DE LIVRAISON (impression)
// =========================================================

const escapeHtml = (value) =>
    String(value ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;");

const printOrder = (order) => {

    const rows = (order.items || []).map(item => `
        <tr>
            <td>${escapeHtml(item.productName || item.product?.name)}</td>
            <td>${escapeHtml(item.product?.reference || "-")}</td>
            <td class="r">${item.quantity}</td>
            <td class="r">${formatDT(item.unitPrice ?? item.product?.price)}</td>
            <td class="r">${formatDT(item.lineTotal)}</td>
        </tr>`).join("");

    const html = `<!DOCTYPE html>
<html lang="fr"><head><meta charset="utf-8">
<title>Bon de livraison ${escapeHtml(order.reference || order.id)}</title>
<style>
body{font-family:Arial,sans-serif;color:#222;margin:40px;}
h1{color:#0f5132;margin:0;}
.top{display:flex;justify-content:space-between;align-items:flex-start;border-bottom:3px solid #0f5132;padding-bottom:15px;}
.box{margin-top:25px;display:flex;gap:40px;}
.box div{flex:1;}
h3{font-size:14px;text-transform:uppercase;color:#0f5132;margin-bottom:6px;}
table{width:100%;border-collapse:collapse;margin-top:25px;}
th{background:#0f5132;color:#fff;text-align:left;padding:8px;}
td{border-bottom:1px solid #ddd;padding:8px;}
.r{text-align:right;}
.totals{width:300px;margin-left:auto;margin-top:15px;}
.totals div{display:flex;justify-content:space-between;padding:4px 0;}
.totals .t{font-weight:bold;font-size:18px;border-top:2px solid #0f5132;padding-top:8px;}
.sign{margin-top:60px;display:flex;justify-content:space-between;}
.sign div{width:40%;border-top:1px solid #999;padding-top:6px;text-align:center;color:#666;}
</style></head><body>
<div class="top">
  <div><h1>Ezzitouna Commercial</h1><small>Bon de livraison</small></div>
  <div style="text-align:right">
    <strong>${escapeHtml(order.reference || "#" + order.id)}</strong><br>
    ${escapeHtml(formatDate(order.dateCommande))}<br>
    Statut : ${escapeHtml(statusLabel(order.status))}
  </div>
</div>
<div class="box">
  <div><h3>Client</h3>
    ${escapeHtml(order.prenom)} ${escapeHtml(order.nom)}<br>
    Tél : ${escapeHtml(order.telephone)}<br>
    ${order.email ? escapeHtml(order.email) + "<br>" : ""}
  </div>
  <div><h3>Livraison</h3>
    ${escapeHtml(order.adresseLivraison)}${order.ville ? ", " + escapeHtml(order.ville) : ""}<br>
    ${order.notes ? "<em>Remarque : " + escapeHtml(order.notes) + "</em>" : ""}
  </div>
</div>
<table>
  <thead><tr><th>Produit</th><th>Réf.</th><th class="r">Qté</th><th class="r">P.U.</th><th class="r">Total</th></tr></thead>
  <tbody>${rows}</tbody>
</table>
<div class="totals">
  <div><span>Sous-total</span><span>${formatDT(order.subtotal ?? order.total)}</span></div>
  <div><span>Livraison</span><span>${formatDT(order.shippingFee)}</span></div>
  <div class="t"><span>Total à payer</span><span>${formatDT(order.total)}</span></div>
</div>
<p style="margin-top:20px">Mode de paiement : paiement à la livraison</p>
<div class="sign"><div>Signature livreur</div><div>Signature client</div></div>
<script>window.onload=function(){window.print();}</script>
</body></html>`;

    const win = window.open("", "_blank", "width=900,height=700");

    if (!win) {
        toast.error("Autorisez les fenêtres pop-up pour imprimer.");
        return;
    }

    win.document.write(html);
    win.document.close();
};


// =========================================================
// PAGE
// =========================================================

function Orders() {

    const me = useMemo(() => getCurrentUser(), []);
    const isSuperAdmin = me?.role === "SUPER_ADMIN";

    const [orders, setOrders] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const [statusFilter, setStatusFilter] = useState("TOUS");
    const [onlyMine, setOnlyMine] = useState(false);
    const [search, setSearch] = useState("");

    // On garde l'id : le modal affiche toujours la version à jour
    const [selectedId, setSelectedId] = useState(null);

    // Lien direct depuis la recherche rapide (Ctrl+K) : /orders?q=EZ-...&id=12
    const [params] = useSearchParams();
    const linkKey = params.toString();
    const [lastLink, setLastLink] = useState("");
    if (linkKey && linkKey !== lastLink) {
        setLastLink(linkKey);
        if (params.get("q") != null) setSearch(params.get("q"));
        if (params.get("id")) setSelectedId(Number(params.get("id")));
        setStatusFilter("TOUS");
        setOnlyMine(false);
    }
    const [cancelOrder, setCancelOrder] = useState(null);
    const [cancelReason, setCancelReason] = useState("");

    const [busyId, setBusyId] = useState(null);

    // Score de risque IA par commande { [id]: { score, level, reasons } }
    const [risk, setRisk] = useState({});
    const [riskMethod, setRiskMethod] = useState("");

    // Note interne en cours d'édition (null = pas en édition)
    const [noteDraft, setNoteDraft] = useState(null);


    // =========================
    // LOAD
    // =========================

    // Livreurs actifs (pour l'affectation)
    const [couriers, setCouriers] = useState([]);
    useEffect(() => {
        api.get("/couriers").then(r => setCouriers((r.data || []).filter(c => c.active))).catch(() => {});
    }, []);

    const assignCourier = (order, courierId) => runAction(
        order,
        () => api.put(`/orders/${order.id}/courier`, { courierId: courierId ? Number(courierId) : null }),
        courierId ? "Livreur affecté" : "Livreur retiré"
    );

    const loadOrders = useCallback(async (silent = false) => {

        try {

            if (!silent) setLoading(true);

            const { data } = await api.get("/orders");

            setOrders(Array.isArray(data) ? data : []);
            setError("");

            // Le score IA est optionnel : une erreur ici ne bloque pas la page
            api.get("/ai/orders/risk")
                .then(res => {
                    setRisk(res.data?.scores || {});
                    setRiskMethod(res.data?.method || "");
                })
                .catch(() => {});

        } catch (err) {

            setError(apiErrorMessage(err, "Impossible de charger les commandes."));

        } finally {

            setLoading(false);
        }

    }, []);


    useEffect(() => {

        // premier chargement : "loading" vaut déjà true
        // (les setState ont lieu après la réponse HTTP)
        // eslint-disable-next-line react-hooks/set-state-in-effect
        loadOrders(true);

        const timer = setInterval(() => loadOrders(true), REFRESH_MS);

        return () => clearInterval(timer);

    }, [loadOrders]);


    const selectedOrder = orders.find(o => o.id === selectedId) || null;

    const setSelectedOrder = (order) => {
        setNoteDraft(null);
        setSelectedId(order ? order.id : null);
    };


    // =========================
    // HELPERS
    // =========================

    const isMine = (order) =>
        !!order.admin && !!me && order.admin.email === me.email;

    const canManage = (order) =>
        isSuperAdmin || isMine(order);


    const runAction = async (order, request, successMessage) => {

        try {

            setBusyId(order.id);

            await request();

            toast.success(successMessage);

            await loadOrders(true);

            return true;

        } catch (err) {

            toast.error(apiErrorMessage(err, "Action impossible."));

            await loadOrders(true);

            return false;

        } finally {

            setBusyId(null);
        }
    };


    // =========================
    // ACTIONS
    // =========================

    const takeOrder = (order) =>
        runAction(
            order,
            () => api.put(`/orders/${order.id}/take`),
            `Commande ${order.reference || "#" + order.id} prise en charge`
        );

    const releaseOrder = (order) => {

        if (!window.confirm("Libérer cette commande ? Un autre admin pourra la prendre.")) return;

        runAction(
            order,
            () => api.put(`/orders/${order.id}/release`),
            "Commande libérée"
        );
    };

    const changeStatus = (order, status) => {

        if (status === "ANNULEE") {
            setCancelOrder(order);
            setCancelReason("");
            return;
        }

        if (status === "EN_PREPARATION"
            && !window.confirm("Confirmer la commande ? Le stock des produits sera déduit.")) {
            return;
        }

        runAction(
            order,
            () => api.put(`/orders/${order.id}/status`, { status }),
            `Statut : ${statusLabel(status)}`
        );
    };

    const confirmCancel = async () => {

        if (!cancelReason.trim()) {
            toast.warning("La raison de l'annulation est obligatoire.");
            return;
        }

        const ok = await runAction(
            cancelOrder,
            () => api.put(`/orders/${cancelOrder.id}/status`, {
                status: "ANNULEE",
                cancellationReason: cancelReason.trim()
            }),
            "Commande annulée"
        );

        if (ok) {
            setCancelOrder(null);
            if (selectedOrder?.id === cancelOrder.id) setSelectedOrder(null);
        }
    };

    const deleteOrder = (order) => {

        if (!window.confirm(
            `Supprimer définitivement la commande ${order.reference || "#" + order.id} ? Cette action est irréversible.`
        )) return;

        runAction(
            order,
            () => api.delete(`/orders/${order.id}`),
            "Commande supprimée"
        ).then(ok => {
            if (ok && selectedOrder?.id === order.id) setSelectedOrder(null);
        });
    };


    const saveNote = async (order) => {

        const ok = await runAction(
            order,
            () => api.put(`/orders/${order.id}/note`, { adminNote: noteDraft || "" }),
            "Note enregistrée"
        );

        if (ok) setNoteDraft(null);
    };


    // =========================
    // FILTRES & STATS
    // =========================

    const stats = useMemo(() => ({
        EN_ATTENTE: orders.filter(o => o.status === "EN_ATTENTE").length,
        EN_PREPARATION: orders.filter(o => o.status === "EN_PREPARATION").length,
        EXPEDIEE: orders.filter(o => o.status === "EXPEDIEE").length,
        unassigned: orders.filter(o => !o.admin).length,
        mine: orders.filter(isMine).length,
        amount: orders.reduce((sum, o) => sum + Number(o.total || 0), 0)
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }), [orders]);


    const filtered = useMemo(() => {

        const q = search.trim().toLowerCase();

        return orders.filter(order => {

            if (statusFilter === "NON_ASSIGNEES" && order.admin) return false;

            if (ACTIVE_STATUSES.includes(statusFilter) && order.status !== statusFilter) return false;

            if (onlyMine && !isMine(order)) return false;

            if (!q) return true;

            return [
                order.reference,
                order.nom,
                order.prenom,
                order.telephone,
                order.email,
                order.ville,
                String(order.id)
            ].some(v => String(v || "").toLowerCase().includes(q));
        });

        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [orders, statusFilter, onlyMine, search]);


    const exportCsv = () => {

        const { headers, rows } = ordersToCsv(filtered);

        const date = new Date().toISOString().slice(0, 10);

        downloadCsv(`commandes-en-cours-${date}.csv`, headers, rows);
    };


    // =========================
    // RENDER HELPERS
    // =========================

    const renderActions = (order, compact = true) => {

        const busy = busyId === order.id;
        const next = NEXT_STATUSES[order.status] || [];

        return (

            <div className={`order-actions ${compact ? "" : "order-actions-lg"}`}>

                {!order.admin && !isSuperAdmin && (
                    <button
                        className="btn btn-warning btn-sm"
                        disabled={busy}
                        onClick={() => takeOrder(order)}
                    >
                        <FaHandPaper className="me-1" /> Prendre
                    </button>
                )}

                {canManage(order) && next.filter(s => s !== "ANNULEE").map(status => (
                    <button
                        key={status}
                        className="btn btn-success btn-sm"
                        disabled={busy}
                        onClick={() => changeStatus(order, status)}
                    >
                        {NEXT_ACTION_LABELS[status]}
                    </button>
                ))}

                {canManage(order) && next.includes("ANNULEE") && (
                    <button
                        className="btn btn-outline-danger btn-sm"
                        disabled={busy}
                        onClick={() => changeStatus(order, "ANNULEE")}
                    >
                        Annuler
                    </button>
                )}

                {order.admin && order.status === "EN_ATTENTE" && canManage(order) && (
                    <button
                        className="btn btn-outline-secondary btn-sm"
                        title="Libérer la commande"
                        disabled={busy}
                        onClick={() => releaseOrder(order)}
                    >
                        <FaUndo />
                    </button>
                )}

            </div>
        );
    };


    // =========================
    // RENDER
    // =========================

    return (

        <div className="orders-page">

            {/* HEADER */}

            <div className="orders-header d-flex flex-wrap justify-content-between align-items-center gap-3">

                <div>
                    <p className="mb-0">
                        Commandes en cours — prenez une commande pour la traiter.
                        Actualisation automatique toutes les 30 s.
                    </p>
                </div>

                <div className="d-flex gap-2">

                    <button
                        className="btn btn-outline-secondary"
                        onClick={exportCsv}
                        disabled={filtered.length === 0}
                        title="Exporter la liste affichée (Excel)"
                    >
                        <FaFileCsv className="me-2" /> Excel
                    </button>

                    <button
                        className="btn btn-outline-secondary"
                        onClick={() => exportOrdersListPdf(filtered, { title: "Commandes en cours" })}
                        disabled={filtered.length === 0}
                        title="Exporter la liste affichée en PDF"
                    >
                        <FaFilePdf className="me-2" /> PDF
                    </button>

                    <Link to="/orders/history" className="btn btn-outline-success">
                        <FaHistory className="me-2" /> Historique
                    </Link>

                    <button
                        className="btn btn-success"
                        onClick={() => loadOrders()}
                        disabled={loading}
                    >
                        <FaSyncAlt className={`me-2 ${loading ? "spin" : ""}`} />
                        Actualiser
                    </button>

                </div>

            </div>

            {/* STATS */}

            <div className="order-stats">

                <div className="order-card">
                    <div><small>En attente</small><h3>{stats.EN_ATTENTE}</h3></div>
                    <FaClock />
                </div>

                <div className="order-card">
                    <div><small>En préparation</small><h3>{stats.EN_PREPARATION}</h3></div>
                    <FaBoxOpen />
                </div>

                <div className="order-card">
                    <div><small>Expédiées</small><h3>{stats.EXPEDIEE}</h3></div>
                    <FaTruck />
                </div>

                <div className="order-card">
                    <div><small>Non assignées</small><h3>{stats.unassigned}</h3></div>
                    <FaUserSlash />
                </div>

            </div>

            {/* FILTRES */}

            <div className="orders-toolbar">

                <div className="status-tabs">

                    {[
                        ["TOUS", `Toutes (${orders.length})`],
                        ["NON_ASSIGNEES", `Non assignées (${stats.unassigned})`],
                        ["EN_ATTENTE", `En attente (${stats.EN_ATTENTE})`],
                        ["EN_PREPARATION", `En préparation (${stats.EN_PREPARATION})`],
                        ["EXPEDIEE", `Expédiées (${stats.EXPEDIEE})`]
                    ].map(([value, label]) => (
                        <button
                            key={value}
                            className={statusFilter === value ? "active" : ""}
                            onClick={() => setStatusFilter(value)}
                        >
                            {label}
                        </button>
                    ))}

                </div>

                <div className="d-flex gap-3 align-items-center flex-wrap">

                    {!isSuperAdmin && (
                        <div className="form-check form-switch m-0">
                            <input
                                className="form-check-input"
                                type="checkbox"
                                id="onlyMine"
                                checked={onlyMine}
                                onChange={e => setOnlyMine(e.target.checked)}
                            />
                            <label className="form-check-label" htmlFor="onlyMine">
                                Mes commandes ({stats.mine})
                            </label>
                        </div>
                    )}

                    <div className="orders-search">
                        <FaSearch />
                        <input
                            className="form-control"
                            placeholder="Référence, client, téléphone..."
                            value={search}
                            onChange={e => setSearch(e.target.value)}
                        />
                    </div>

                </div>

            </div>

            {error && <div className="alert alert-danger">{error}</div>}

            {/* TABLE */}

            <div className="table-responsive orders-table-wrap">

                <table className="table orders-table align-middle mb-0">

                    <thead>
                        <tr>
                            <th>Commande</th>
                            <th>Client</th>
                            <th>Produits</th>
                            <th className="text-end">Total</th>
                            <th>Statut</th>
                            <th>Responsable</th>
                            <th>Actions</th>
                        </tr>
                    </thead>

                    <tbody>

                        {loading && orders.length === 0 ? (

                            <tr>
                                <td colSpan="7" className="text-center py-5">
                                    <div className="spinner-border text-success" role="status" />
                                </td>
                            </tr>

                        ) : filtered.length === 0 ? (

                            <tr>
                                <td colSpan="7" className="text-center py-5 text-muted">
                                    Aucune commande ne correspond à ces filtres.
                                </td>
                            </tr>

                        ) : filtered.map(order => (

                            <tr key={order.id} className={isMine(order) ? "row-mine" : ""}>

                                <td>
                                    <strong className="order-ref">{order.reference || `#${order.id}`}</strong>
                                    {order.adminNote && (
                                        <FaStickyNote
                                            className="ms-2 text-warning"
                                            title={`Note : ${order.adminNote}`}
                                        />
                                    )}
                                    <small className="d-block text-muted">{formatDate(order.dateCommande)}</small>
                                </td>

                                <td>
                                    <div className="client-box">
                                        <div className="client-avatar">
                                            {(order.prenom || order.nom || "?").charAt(0).toUpperCase()}
                                        </div>
                                        <div>
                                            <strong>{order.prenom} {order.nom}</strong>
                                            <small>{order.telephone}{order.ville ? ` · ${order.ville}` : ""}</small>
                                        </div>
                                    </div>
                                </td>

                                <td>
                                    {(order.items || []).slice(0, 2).map(item => (
                                        <span key={item.id} className="product-tag">
                                            {item.productName || item.product?.name} × {item.quantity}
                                        </span>
                                    ))}
                                    {(order.items || []).length > 2 && (
                                        <span className="product-tag more">
                                            +{order.items.length - 2}
                                        </span>
                                    )}
                                </td>

                                <td className="text-end fw-bold">{formatDT(order.total)}</td>

                                <td>
                                    <span className={`status-badge ${order.status}`}>
                                        {statusLabel(order.status)}
                                    </span>
                                    {risk[order.id] && (
                                        <span
                                            className={`risk-badge ${risk[order.id].level}`}
                                            title={`Risque d'annulation (IA) : ${risk[order.id].reasons.join(", ") || "aucun signal"}`}
                                        >
                                            Risque {risk[order.id].score}%
                                        </span>
                                    )}
                                </td>

                                <td>
                                    {order.courier && <small className="d-block text-muted mb-1">🛵 {order.courier.name}</small>}
                                    {order.admin ? (
                                        <span className={`admin-pill ${isMine(order) ? "mine" : ""}`}>
                                            {isMine(order) ? "Moi" : order.admin.username}
                                        </span>
                                    ) : (
                                        <span className="text-muted small">Non assignée</span>
                                    )}
                                </td>

                                <td>

                                    <div className="d-flex align-items-center gap-1 flex-wrap">

                                        {renderActions(order)}

                                        <button
                                            className="action-btn view"
                                            title="Détails"
                                            onClick={() => setSelectedOrder(order)}
                                        >
                                            <FaEye />
                                        </button>

                                        <button
                                            className="action-btn print"
                                            title="Imprimer le bon de livraison"
                                            onClick={() => printOrder(order)}
                                        >
                                            <FaPrint />
                                        </button>

                                        <button
                                            className="action-btn print"
                                            title="Télécharger le bon en PDF"
                                            onClick={() => exportOrderPdf(order, { admin: true })}
                                        >
                                            <FaFilePdf />
                                        </button>

                                        {isSuperAdmin && (
                                            <button
                                                className="action-btn delete"
                                                title="Supprimer"
                                                disabled={busyId === order.id}
                                                onClick={() => deleteOrder(order)}
                                            >
                                                <FaTrashAlt />
                                            </button>
                                        )}

                                    </div>

                                </td>

                            </tr>

                        ))}

                    </tbody>

                </table>

            </div>

            {/* =========================
                MODAL DETAILS
            ========================= */}

            {selectedOrder && (

                <div className="modal d-block orders-modal" onClick={() => setSelectedOrder(null)}>

                    <div className="modal-dialog modal-lg modal-dialog-scrollable" onClick={e => e.stopPropagation()}>

                        <div className="modal-content">

                            <div className="modal-header">

                                <div>
                                    <h5 className="mb-0">
                                        Commande {selectedOrder.reference || `#${selectedOrder.id}`}
                                    </h5>
                                    <small className="text-muted">
                                        Passée le {formatDate(selectedOrder.dateCommande)}
                                    </small>
                                </div>

                                <span className={`status-badge ${selectedOrder.status} ms-auto me-3`}>
                                    {statusLabel(selectedOrder.status)}
                                </span>

                                <button className="btn-close" onClick={() => setSelectedOrder(null)} />

                            </div>

                            <div className="modal-body">

                                <div className="row g-4">

                                    <div className="col-md-6">
                                        <h6 className="detail-title">Client</h6>
                                        <p className="mb-1"><strong>{selectedOrder.prenom} {selectedOrder.nom}</strong></p>
                                        <p className="mb-1">
                                            <a href={`tel:${selectedOrder.telephone}`}>{selectedOrder.telephone}</a>
                                        </p>
                                        {selectedOrder.email && (
                                            <p className="mb-1">
                                                <a href={`mailto:${selectedOrder.email}`}>{selectedOrder.email}</a>
                                            </p>
                                        )}
                                    </div>

                                    <div className="col-md-6">
                                        <h6 className="detail-title">Livraison</h6>
                                        <p className="mb-1">
                                            {selectedOrder.adresseLivraison}
                                            {selectedOrder.ville ? `, ${selectedOrder.ville}` : ""}
                                        </p>
                                        <p className="mb-1 text-muted small">Paiement à la livraison</p>
                                        {selectedOrder.notes && (
                                            <div className="alert alert-info py-2 small mb-0">
                                                <strong>Remarque :</strong> {selectedOrder.notes}
                                            </div>
                                        )}
                                    </div>

                                </div>

                                <h6 className="detail-title mt-4">Produits</h6>

                                <table className="table table-sm align-middle">
                                    <thead>
                                        <tr>
                                            <th>Produit</th>
                                            <th className="text-center">Qté</th>
                                            <th className="text-end">P.U.</th>
                                            <th className="text-end">Total</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {(selectedOrder.items || []).map(item => (
                                            <tr key={item.id}>
                                                <td>
                                                    {item.productName || item.product?.name}
                                                    {Number.isFinite(item.product?.quantity) && (
                                                        <small className={`d-block ${item.product.quantity < item.quantity ? "text-danger" : "text-muted"}`}>
                                                            Stock actuel : {item.product.quantity}
                                                        </small>
                                                    )}
                                                </td>
                                                <td className="text-center">{item.quantity}</td>
                                                <td className="text-end">{formatDT(item.unitPrice ?? item.product?.price)}</td>
                                                <td className="text-end">{formatDT(item.lineTotal)}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>

                                <div className="detail-totals">
                                    <div><span>Sous-total</span><span>{formatDT(selectedOrder.subtotal ?? selectedOrder.total)}</span></div>
                                    {selectedOrder.discount > 0 && (
                                        <div><span>Remise ({selectedOrder.couponCode})</span><span>-{formatDT(selectedOrder.discount)}</span></div>
                                    )}
                                    <div><span>Livraison</span><span>{formatDT(selectedOrder.shippingFee)}</span></div>
                                    <div className="t"><span>Total</span><span>{formatDT(selectedOrder.total)}</span></div>
                                </div>

                                {risk[selectedOrder.id] && (

                                    <div className={`risk-box ${risk[selectedOrder.id].level}`}>
                                        <div className="d-flex justify-content-between align-items-center">
                                            <strong>
                                                Risque d'annulation : {risk[selectedOrder.id].score} %
                                            </strong>
                                            <span className="ai-badge">IA · {riskMethod}</span>
                                        </div>
                                        {risk[selectedOrder.id].reasons.length > 0 ? (
                                            <small>Signaux : {risk[selectedOrder.id].reasons.join(" · ")}</small>
                                        ) : (
                                            <small>Aucun signal de risque particulier.</small>
                                        )}
                                        {risk[selectedOrder.id].level !== "FAIBLE" && (
                                            <small className="d-block mt-1">
                                                Conseil : appelez le client pour confirmer avant de préparer la commande.
                                            </small>
                                        )}
                                    </div>

                                )}

                                <h6 className="detail-title mt-4">Livreur</h6>
                                <div className="courier-assign">
                                    <select
                                        className="form-select"
                                        value={selectedOrder.courier?.id || ""}
                                        onChange={e => assignCourier(selectedOrder, e.target.value)}
                                        disabled={busyId === selectedOrder.id}
                                        aria-label="Livreur"
                                    >
                                        <option value="">Aucun livreur</option>
                                        {couriers.map(c => (
                                            <option key={c.id} value={c.id}>
                                                {c.name}{c.zone ? ` (${c.zone})` : ""} · {c.activeDeliveries} en cours
                                            </option>
                                        ))}
                                    </select>
                                    {couriers.length === 0 && (
                                        <small className="text-muted">Ajoutez vos livreurs dans <Link to="/couriers">Livreurs</Link>.</small>
                                    )}
                                </div>

                                <h6 className="detail-title mt-4">
                                    Note interne <small className="text-muted text-lowercase">(invisible pour le client)</small>
                                </h6>

                                {noteDraft === null ? (

                                    <div className="admin-note" onClick={() => setNoteDraft(selectedOrder.adminNote || "")}>
                                        {selectedOrder.adminNote
                                            ? selectedOrder.adminNote
                                            : <span className="text-muted">Ajouter une note (ex : client rappelé, livrer après 17h)…</span>}
                                    </div>

                                ) : (

                                    <div>
                                        <textarea
                                            className="form-control"
                                            rows="3"
                                            maxLength={2000}
                                            value={noteDraft}
                                            onChange={e => setNoteDraft(e.target.value)}
                                            autoFocus
                                        />
                                        <div className="d-flex gap-2 mt-2">
                                            <button
                                                className="btn btn-success btn-sm"
                                                disabled={busyId === selectedOrder.id}
                                                onClick={() => saveNote(selectedOrder)}
                                            >
                                                Enregistrer
                                            </button>
                                            <button className="btn btn-light btn-sm" onClick={() => setNoteDraft(null)}>
                                                Annuler
                                            </button>
                                        </div>
                                    </div>

                                )}

                                <h6 className="detail-title mt-4">Suivi</h6>

                                <p className="mb-1 small">
                                    Responsable :{" "}
                                    {selectedOrder.admin
                                        ? <strong>{selectedOrder.admin.username}</strong>
                                        : <span className="text-warning">non assignée</span>}
                                    {selectedOrder.takenAt && ` (depuis le ${formatDate(selectedOrder.takenAt)})`}
                                </p>
                                <p className="mb-1 small">
                                    Stock : {selectedOrder.stockDeducted ? "déduit" : "pas encore déduit (sera déduit à la confirmation)"}
                                </p>
                                {selectedOrder.updatedAt && (
                                    <p className="mb-0 small text-muted">
                                        Dernière mise à jour : {formatDate(selectedOrder.updatedAt)}
                                    </p>
                                )}

                            </div>

                            <div className="modal-footer justify-content-between">

                                {renderActions(selectedOrder, false)}

                                <div className="d-flex gap-2">
                                    <button className="btn btn-outline-dark" onClick={() => printOrder(selectedOrder)}>
                                        <FaPrint className="me-2" /> Imprimer
                                    </button>
                                    <button className="btn btn-outline-dark" onClick={() => exportOrderPdf(selectedOrder, { admin: true })}>
                                        <FaFilePdf className="me-2" /> Bon PDF
                                    </button>
                                    <button className="btn btn-outline-dark" onClick={() => exportInvoicePdf(selectedOrder)}>
                                        <FaFilePdf className="me-2" /> Facture
                                    </button>
                                    <button className="btn btn-secondary" onClick={() => setSelectedOrder(null)}>
                                        Fermer
                                    </button>
                                </div>

                            </div>

                        </div>

                    </div>

                </div>

            )}

            {/* =========================
                MODAL ANNULATION
            ========================= */}

            {cancelOrder && (

                <div className="modal d-block orders-modal" style={{ zIndex: 1060 }}>

                    <div className="modal-dialog">

                        <div className="modal-content">

                            <div className="modal-header">
                                <h5 className="mb-0">
                                    Annuler la commande {cancelOrder.reference || `#${cancelOrder.id}`}
                                </h5>
                                <button className="btn-close" onClick={() => setCancelOrder(null)} />
                            </div>

                            <div className="modal-body">

                                <label className="form-label" htmlFor="cancelReason">
                                    Raison de l'annulation *
                                </label>

                                <select
                                    className="form-select mb-2"
                                    value=""
                                    onChange={e => e.target.value && setCancelReason(e.target.value)}
                                >
                                    <option value="">Raisons fréquentes…</option>
                                    <option>Client injoignable</option>
                                    <option>Annulée à la demande du client</option>
                                    <option>Produit en rupture de stock</option>
                                    <option>Adresse de livraison invalide</option>
                                    <option>Commande en double</option>
                                    <option>Colis refusé à la livraison</option>
                                </select>

                                <textarea
                                    id="cancelReason"
                                    className="form-control"
                                    rows="3"
                                    maxLength={1000}
                                    value={cancelReason}
                                    onChange={e => setCancelReason(e.target.value)}
                                    placeholder="Expliquez la raison..."
                                    autoFocus
                                />

                                {cancelOrder.stockDeducted && (
                                    <small className="text-muted d-block mt-2">
                                        Le stock des produits sera remis automatiquement.
                                    </small>
                                )}

                            </div>

                            <div className="modal-footer">
                                <button className="btn btn-secondary" onClick={() => setCancelOrder(null)}>
                                    Retour
                                </button>
                                <button
                                    className="btn btn-danger"
                                    disabled={busyId === cancelOrder.id}
                                    onClick={confirmCancel}
                                >
                                    Confirmer l'annulation
                                </button>
                            </div>

                        </div>

                    </div>

                </div>

            )}

        </div>

    );
}

export default Orders;
