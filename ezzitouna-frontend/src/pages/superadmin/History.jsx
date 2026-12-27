import { useEffect, useState } from "react";
import api from "../../api/axios";

function History() {

    const [orders, setOrders] = useState([]);
    const [search, setSearch] = useState("");
    const [loading, setLoading] = useState(true);
    const [selectedOrder, setSelectedOrder] = useState(null);

    // =========================
    // LOAD HISTORY
    // =========================

    const loadHistory = async (keyword = "") => {

        try {

            setLoading(true);

            const response = await api.get(
                "/orders/history",
                {
                    params: {
                        search: keyword
                    }
                }
            );

            setOrders(response.data || []);

        } catch (error) {

            console.error(
                "Erreur chargement historique :",
                error
            );

            setOrders([]);

        } finally {

            setLoading(false);

        }

    };


    // =========================
    // INITIAL LOAD
    // =========================



    // =========================
    // SEARCH
    // =========================

    const handleSearch = (e) => {

        const value = e.target.value;

        setSearch(value);

        loadHistory(value);

    };


    // =========================
    // STATUS
    // =========================

    const getStatusClass = (status) => {

        if (status === "LIVREE") {
            return "bg-success";
        }

        if (status === "ANNULEE") {
            return "bg-danger";
        }

        return "bg-secondary";

    };


    // =========================
    // FORMAT DATE
    // =========================

    const formatDate = (date) => {

        if (!date) {
            return "-";
        }

        return new Date(date).toLocaleString(
            "fr-FR"
        );

    };


    // =========================
    // CLIENT NAME
    // =========================

    const getClientName = (order) => {

        return `${order.nom || ""} ${order.prenom || ""}`.trim();

    };


    // =========================
    // TOTAL ITEMS
    // =========================

    const getItemsCount = (order) => {

        if (!order.items) {
            return 0;
        }

        return order.items.reduce(
            (total, item) =>
                total + (item.quantity || 0),
            0
        );

    };


    // Chargement initial, lancé juste après le premier affichage
    useEffect(() => {
        const timer = setTimeout(() => { loadHistory(); }, 0);
        return () => clearTimeout(timer);
    }, []);

    return (

        <div>

            {/* =========================================
                HEADER
            ========================================= */}

            <div className="d-flex justify-content-between align-items-center mb-4">

                <div>

                    <h2 className="fw-bold mb-1">
                        Historique des commandes
                    </h2>

                    <p className="text-muted mb-0">
                        Commandes livrées et annulées
                    </p>

                </div>


                <div>

                    <span className="badge bg-dark fs-6 px-3 py-2">

                        {orders.length} commande
                        {orders.length !== 1 ? "s" : ""}

                    </span>

                </div>

            </div>


            {/* =========================================
                SEARCH
            ========================================= */}

            <div className="card shadow-sm border-0 mb-4">

                <div className="card-body">

                    <div className="row align-items-center">

                        <div className="col-md-8">

                            <label className="form-label fw-semibold">

                                Rechercher un client

                            </label>

                            <div className="input-group">

                                <span className="input-group-text">
                                    🔎
                                </span>

                                <input
                                    type="text"
                                    className="form-control"
                                    placeholder="Nom ou prénom du client..."
                                    value={search}
                                    onChange={handleSearch}
                                />

                            </div>

                        </div>


                        <div className="col-md-4 mt-3 mt-md-0">

                            <div className="d-flex gap-2">

                                <div className="flex-fill">

                                    <div className="card bg-success bg-opacity-10 border-0">

                                        <div className="card-body py-2">

                                            <small className="text-muted">
                                                Livrées
                                            </small>

                                            <h5 className="mb-0 text-success">

                                                {
                                                    orders.filter(
                                                        order =>
                                                            order.status ===
                                                            "LIVREE"
                                                    ).length
                                                }

                                            </h5>

                                        </div>

                                    </div>

                                </div>


                                <div className="flex-fill">

                                    <div className="card bg-danger bg-opacity-10 border-0">

                                        <div className="card-body py-2">

                                            <small className="text-muted">
                                                Annulées
                                            </small>

                                            <h5 className="mb-0 text-danger">

                                                {
                                                    orders.filter(
                                                        order =>
                                                            order.status ===
                                                            "ANNULEE"
                                                    ).length
                                                }

                                            </h5>

                                        </div>

                                    </div>

                                </div>

                            </div>

                        </div>

                    </div>

                </div>

            </div>


            {/* =========================================
                TABLE
            ========================================= */}

            <div className="card shadow-sm border-0">

                <div className="card-body p-0">

                    <div className="table-responsive">

                        <table className="table table-hover align-middle mb-0">

                            <thead className="table-dark">

                                <tr>

                                    <th className="px-3">
                                        ID
                                    </th>

                                    <th>
                                        Client
                                    </th>

                                    <th>
                                        Téléphone
                                    </th>

                                    <th>
                                        Date commande
                                    </th>

                                    <th>
                                        Date fin
                                    </th>

                                    <th>
                                        Produits
                                    </th>

                                    <th>
                                        Total
                                    </th>

                                    <th>
                                        Statut
                                    </th>

                                    <th>
                                        Action
                                    </th>

                                </tr>

                            </thead>


                            <tbody>

                                {loading ? (

                                    <tr>

                                        <td
                                            colSpan="9"
                                            className="text-center py-5"
                                        >

                                            <div
                                                className="spinner-border"
                                                role="status"
                                            />

                                            <div className="mt-2 text-muted">
                                                Chargement de l'historique...
                                            </div>

                                        </td>

                                    </tr>

                                ) : orders.length === 0 ? (

                                    <tr>

                                        <td
                                            colSpan="9"
                                            className="text-center py-5"
                                        >

                                            <div className="fs-1">
                                                📭
                                            </div>

                                            <h5 className="mt-2">
                                                Aucun historique
                                            </h5>

                                            <p className="text-muted mb-0">

                                                Aucune commande livrée
                                                ou annulée trouvée.

                                            </p>

                                        </td>

                                    </tr>

                                ) : (

                                    orders.map((order) => (

                                        <tr key={order.id}>

                                            {/* ID */}

                                            <td className="px-3">

                                                <strong>
                                                    #{order.id}
                                                </strong>

                                            </td>


                                            {/* CLIENT */}

                                            <td>

                                                <div className="fw-semibold">

                                                    {getClientName(order)}

                                                </div>

                                                <small className="text-muted">

                                                    {order.email || "-"}

                                                </small>

                                            </td>


                                            {/* PHONE */}

                                            <td>

                                                {order.telephone || "-"}

                                            </td>


                                            {/* DATE COMMANDE */}

                                            <td>

                                                {formatDate(
                                                    order.dateCommande
                                                )}

                                            </td>


                                            {/* DATE FIN */}

                                            <td>

                                                {formatDate(
                                                    order.completedDate
                                                )}

                                            </td>


                                            {/* PRODUCTS */}

                                            <td>

                                                <span className="badge bg-secondary">

                                                    {getItemsCount(order)}
                                                    {" "}
                                                    article
                                                    {getItemsCount(order) !== 1
                                                        ? "s"
                                                        : ""}

                                                </span>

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


                                            {/* STATUS */}

                                            <td>

                                                <span
                                                    className={
                                                        `badge ${getStatusClass(
                                                            order.status
                                                        )}`
                                                    }
                                                >

                                                    {order.status === "LIVREE"
                                                        ? "LIVRÉE"
                                                        : "ANNULÉE"}

                                                </span>

                                            </td>


                                            {/* ACTION */}

                                            <td>

                                                <button
                                                    className="btn btn-outline-primary btn-sm"
                                                    onClick={() =>
                                                        setSelectedOrder(
                                                            order
                                                        )
                                                    }
                                                >

                                                    Voir détails

                                                </button>

                                            </td>

                                        </tr>

                                    ))

                                )}

                            </tbody>

                        </table>

                    </div>

                </div>

            </div>


            {/* =========================================
                DETAILS MODAL
            ========================================= */}

            {selectedOrder && (

                <div
                    className="modal d-block"
                    style={{
                        backgroundColor:
                            "rgba(0,0,0,0.55)"
                    }}
                >

                    <div className="modal-dialog modal-lg modal-dialog-centered">

                        <div className="modal-content border-0 shadow-lg">


                            {/* HEADER */}

                            <div className="modal-header">

                                <div>

                                    <h5 className="modal-title fw-bold">

                                        Commande #
                                        {selectedOrder.id}

                                    </h5>

                                    <small className="text-muted">

                                        Historique de la commande

                                    </small>

                                </div>


                                <button
                                    type="button"
                                    className="btn-close"
                                    onClick={() =>
                                        setSelectedOrder(null)
                                    }
                                />

                            </div>


                            {/* BODY */}

                            <div className="modal-body">


                                {/* STATUS */}

                                <div className="text-center mb-4">

                                    <span
                                        className={
                                            `badge fs-6 px-4 py-2 ${
                                                getStatusClass(
                                                    selectedOrder.status
                                                )
                                            }`
                                        }
                                    >

                                        {selectedOrder.status === "LIVREE"
                                            ? "✓ COMMANDE LIVRÉE"
                                            : "✕ COMMANDE ANNULÉE"}

                                    </span>

                                </div>


                                {/* CLIENT */}

                                <div className="card border-0 bg-light mb-3">

                                    <div className="card-body">

                                        <h6 className="fw-bold mb-3">

                                            👤 Informations client

                                        </h6>


                                        <div className="row">

                                            <div className="col-md-6">

                                                <strong>
                                                    Nom :
                                                </strong>

                                                <div>
                                                    {getClientName(
                                                        selectedOrder
                                                    )}
                                                </div>

                                            </div>


                                            <div className="col-md-6">

                                                <strong>
                                                    Téléphone :
                                                </strong>

                                                <div>
                                                    {selectedOrder.telephone ||
                                                        "-"}
                                                </div>

                                            </div>


                                            <div className="col-md-6 mt-3">

                                                <strong>
                                                    Email :
                                                </strong>

                                                <div>
                                                    {selectedOrder.email ||
                                                        "-"}
                                                </div>

                                            </div>


                                            <div className="col-md-6 mt-3">

                                                <strong>
                                                    Adresse :
                                                </strong>

                                                <div>
                                                    {selectedOrder.adresseLivraison ||
                                                        "-"}
                                                </div>

                                            </div>

                                        </div>

                                    </div>

                                </div>


                                {/* DATES */}

                                <div className="row mb-3">

                                    <div className="col-md-6">

                                        <div className="card border-0 bg-light">

                                            <div className="card-body">

                                                <small className="text-muted">
                                                    Date de commande
                                                </small>

                                                <div className="fw-semibold">

                                                    {formatDate(
                                                        selectedOrder.dateCommande
                                                    )}

                                                </div>

                                            </div>

                                        </div>

                                    </div>


                                    <div className="col-md-6 mt-3 mt-md-0">

                                        <div className="card border-0 bg-light">

                                            <div className="card-body">

                                                <small className="text-muted">
                                                    Date de fin
                                                </small>

                                                <div className="fw-semibold">

                                                    {formatDate(
                                                        selectedOrder.completedDate
                                                    )}

                                                </div>

                                            </div>

                                        </div>

                                    </div>

                                </div>


                                {/* CANCELLATION REASON */}

                                {selectedOrder.status === "ANNULEE" && (

                                    <div className="alert alert-danger">

                                        <h6 className="fw-bold">

                                            Motif de l'annulation

                                        </h6>

                                        <p className="mb-0">

                                            {selectedOrder.cancellationReason ||
                                                "Aucune raison renseignée."}

                                        </p>

                                    </div>

                                )}


                                {/* ADMIN */}

                                <div className="mb-3">

                                    <h6 className="fw-bold">

                                        👨‍💼 Admin responsable

                                    </h6>

                                    {selectedOrder.admin ? (

                                        <div>

                                            <span className="badge bg-primary">

                                                {
                                                    selectedOrder.admin
                                                        .username
                                                }

                                            </span>

                                        </div>

                                    ) : (

                                        <span className="text-muted">
                                            Aucun admin
                                        </span>

                                    )}

                                </div>


                                {/* PRODUCTS */}

                                <div>

                                    <h6 className="fw-bold mb-3">

                                        🛒 Produits

                                    </h6>


                                    <div className="table-responsive">

                                        <table className="table table-bordered">

                                            <thead>

                                                <tr>

                                                    <th>
                                                        Produit
                                                    </th>

                                                    <th>
                                                        Quantité
                                                    </th>

                                                    <th>
                                                        Prix
                                                    </th>

                                                    <th>
                                                        Sous-total
                                                    </th>

                                                </tr>

                                            </thead>


                                            <tbody>

                                                {selectedOrder.items?.map(
                                                    (item) => {

                                                        const price =
                                                            item.product?.price ||
                                                            0;

                                                        const quantity =
                                                            item.quantity ||
                                                            0;

                                                        const subtotal =
                                                            price *
                                                            quantity;

                                                        return (

                                                            <tr
                                                                key={item.id}
                                                            >

                                                                <td>

                                                                    {
                                                                        item
                                                                            .product
                                                                            ?.name ||
                                                                        "-"
                                                                    }

                                                                </td>

                                                                <td>

                                                                    {quantity}

                                                                </td>

                                                                <td>

                                                                    {
                                                                        Number(
                                                                            price
                                                                        ).toFixed(
                                                                            2
                                                                        )
                                                                    }
                                                                    {" DT"}

                                                                </td>

                                                                <td>

                                                                    <strong>

                                                                        {
                                                                            Number(
                                                                                subtotal
                                                                            ).toFixed(
                                                                                2
                                                                            )
                                                                        }
                                                                        {" DT"}

                                                                    </strong>

                                                                </td>

                                                            </tr>

                                                        );

                                                    }
                                                )}

                                            </tbody>

                                        </table>

                                    </div>

                                </div>


                                {/* TOTAL */}

                                <div className="text-end mt-3">

                                    <span className="text-muted me-2">

                                        Total :

                                    </span>

                                    <strong className="fs-4">

                                        {Number(
                                            selectedOrder.total || 0
                                        ).toFixed(2)}

                                        {" DT"}

                                    </strong>

                                </div>

                            </div>


                            {/* FOOTER */}

                            <div className="modal-footer">

                                <button
                                    className="btn btn-secondary"
                                    onClick={() =>
                                        setSelectedOrder(null)
                                    }
                                >

                                    Fermer

                                </button>

                            </div>

                        </div>

                    </div>

                </div>

            )}

        </div>

    );

}

export default History;
