import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { FaSearch, FaCheck, FaTimes, FaBoxOpen, FaClock, FaTruck, FaHome, FaFilePdf } from "react-icons/fa";
import { toast } from "react-toastify";
import api from "../../api/axios";
import {
    apiErrorMessage,
    formatDate,
    formatDT,
    productImageUrl,
    statusLabel,
    TRACKING_STEPS
} from "../../utils/orders";
import "./TrackOrder.css";
import { exportOrderPdf } from "../../utils/pdf";
import ReturnSection from "../../components/ReturnSection";


const STEP_ICONS = {
    EN_ATTENTE: <FaClock />,
    EN_PREPARATION: <FaBoxOpen />,
    EXPEDIEE: <FaTruck />,
    LIVREE: <FaHome />
};

const STEP_TEXT = {
    EN_ATTENTE: "Commande reçue, en attente de confirmation.",
    EN_PREPARATION: "Commande confirmée, en cours de préparation.",
    EXPEDIEE: "Votre colis est en route.",
    LIVREE: "Commande livrée. Merci !"
};


function TrackOrder() {

    const [params] = useSearchParams();

    const [reference, setReference] = useState(params.get("ref") || "");
    const [telephone, setTelephone] = useState("");

    const [order, setOrder] = useState(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    // Annulation par le client
    const [showCancel, setShowCancel] = useState(false);
    const [cancelReason, setCancelReason] = useState("");
    const [cancelling, setCancelling] = useState(false);
    const [searchedPhone, setSearchedPhone] = useState("");


    const search = async (e) => {

        e.preventDefault();

        if (!reference.trim() || !telephone.trim()) {
            setError("Saisissez la référence et le numéro de téléphone.");
            return;
        }

        try {

            setLoading(true);
            setError("");
            setOrder(null);

            const { data } = await api.get("/orders/track", {
                params: {
                    reference: reference.trim(),
                    telephone: telephone.trim()
                }
            });

            setOrder(data);
            setSearchedPhone(telephone.trim());
            setShowCancel(false);

        } catch (err) {

            setError(apiErrorMessage(err, "Commande introuvable."));

        } finally {

            setLoading(false);
        }
    };


    const cancelOrder = async () => {

        try {

            setCancelling(true);

            const { data } = await api.post("/orders/track/cancel", {
                reference: order.reference,
                telephone: searchedPhone,
                reason: cancelReason.trim()
            });

            setOrder(data);
            setShowCancel(false);
            toast.success("Votre commande a été annulée.");

        } catch (err) {

            toast.error(apiErrorMessage(err, "Annulation impossible."));

        } finally {

            setCancelling(false);
        }
    };


    const cancelled = order?.status === "ANNULEE";
    const currentIndex = order ? TRACKING_STEPS.indexOf(order.status) : -1;


    return (

        <div className="track-page">

            <div className="container py-5">

                <div className="track-header">
                    <h1>Suivre ma commande</h1>
                    <p>Entrez la référence reçue après votre commande et votre numéro de téléphone.</p>
                </div>

                <form className="track-form" onSubmit={search}>

                    <input
                        className="form-control"
                        placeholder="Référence (ex : EZ-261209-7KQ2M)"
                        value={reference}
                        onChange={e => setReference(e.target.value.toUpperCase())}
                    />

                    <input
                        className="form-control"
                        type="tel"
                        placeholder="Téléphone"
                        value={telephone}
                        onChange={e => setTelephone(e.target.value)}
                    />

                    <button className="btn btn-success" disabled={loading}>
                        <FaSearch className="me-2" />
                        {loading ? "Recherche..." : "Rechercher"}
                    </button>

                </form>

                {error && (
                    <div className="alert alert-danger track-alert">{error}</div>
                )}

                {order && (

                    <div className="track-card">

                        <div className="track-card-head">

                            <div>
                                <small>Référence</small>
                                <h3>{order.reference}</h3>
                                <small>Passée le {formatDate(order.dateCommande)}</small>
                            </div>

                            <span className={`track-status ${order.status}`}>
                                {statusLabel(order.status)}
                            </span>

                        </div>

                        {/* TIMELINE */}

                        {cancelled ? (

                            <div className="track-cancelled">
                                <FaTimes />
                                <div>
                                    <strong>Commande annulée</strong>
                                    {order.cancellationReason && (
                                        <p>Motif : {order.cancellationReason}</p>
                                    )}
                                </div>
                            </div>

                        ) : (

                            <div className="track-timeline">

                                {TRACKING_STEPS.map((step, index) => {

                                    const done = index < currentIndex || order.status === "LIVREE";
                                    const active = index === currentIndex;

                                    return (

                                        <div
                                            key={step}
                                            className={`track-step ${done ? "done" : ""} ${active ? "active" : ""}`}
                                        >
                                            <div className="track-dot">
                                                {done ? <FaCheck /> : STEP_ICONS[step]}
                                            </div>
                                            <strong>{statusLabel(step)}</strong>
                                            {active && <small>{STEP_TEXT[step]}</small>}
                                        </div>

                                    );
                                })}

                            </div>

                        )}

                        {/* PRODUITS */}

                        <div className="track-items">

                            {order.items.map((item, i) => (

                                <div key={i} className="track-item">

                                    <img src={productImageUrl(item.image)} alt={item.productName} />

                                    <div className="flex-grow-1">
                                        <strong>{item.productName}</strong>
                                        <small>{item.quantity} × {formatDT(item.unitPrice)}</small>
                                    </div>

                                    <span>{formatDT(item.lineTotal)}</span>

                                </div>

                            ))}

                        </div>

                        <div className="track-totals">

                            <div><span>Sous-total</span><span>{formatDT(order.subtotal)}</span></div>
                            {order.discount > 0 && <div><span>Remise</span><span>-{formatDT(order.discount)}</span></div>}
                            <div><span>Livraison</span><span>{formatDT(order.shippingFee)}</span></div>
                            <div className="total"><span>Total</span><span>{formatDT(order.total)}</span></div>

                        </div>

                        <p className="track-address">
                            Livraison à : {order.adresseLivraison}
                            {order.ville ? `, ${order.ville}` : ""}
                        </p>

                        <button className="btn btn-outline-success btn-sm mb-3" onClick={() => exportOrderPdf(order)}>
                            <FaFilePdf className="me-2" /> Télécharger le bon de commande (PDF)
                        </button>

                        {order.status === "LIVREE" && (
                            <ReturnSection key={order.reference} reference={order.reference} telephone={searchedPhone} />
                        )}

                        {order.status === "EN_ATTENTE" && (

                            <div className="track-cancel">

                                {!showCancel ? (

                                    <button
                                        className="btn btn-outline-danger btn-sm"
                                        onClick={() => setShowCancel(true)}
                                    >
                                        Annuler ma commande
                                    </button>

                                ) : (

                                    <div className="track-cancel-box">

                                        <p className="mb-2">
                                            Vous pouvez annuler tant que la commande n'est pas confirmée.
                                        </p>

                                        <textarea
                                            className="form-control mb-2"
                                            rows="2"
                                            maxLength={500}
                                            placeholder="Raison (optionnel)"
                                            value={cancelReason}
                                            onChange={e => setCancelReason(e.target.value)}
                                        />

                                        <div className="d-flex gap-2">
                                            <button
                                                className="btn btn-danger btn-sm"
                                                disabled={cancelling}
                                                onClick={cancelOrder}
                                            >
                                                {cancelling ? "Annulation..." : "Confirmer l'annulation"}
                                            </button>
                                            <button
                                                className="btn btn-light btn-sm"
                                                onClick={() => setShowCancel(false)}
                                            >
                                                Garder ma commande
                                            </button>
                                        </div>

                                    </div>

                                )}

                            </div>

                        )}

                    </div>

                )}

            </div>

        </div>

    );
}

export default TrackOrder;
