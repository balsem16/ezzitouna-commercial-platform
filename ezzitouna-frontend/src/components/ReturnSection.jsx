import { useEffect, useState } from "react";
import { FaUndoAlt } from "react-icons/fa";
import api from "../api/axios";
import { apiErrorMessage, formatDate, formatDT } from "../utils/orders";
import { RETURN_RESOLUTION as RESOLUTION, RETURN_STATUS } from "../utils/returns";
import "./ReturnSection.css";

/** Retours sur une commande livrée (page Suivi de commande). */
function ReturnSection({ reference, telephone }) {

    const [info, setInfo] = useState(null);
    const [open, setOpen] = useState(false);
    const [qty, setQty] = useState({});
    const [reason, setReason] = useState("");
    const [comment, setComment] = useState("");
    const [sending, setSending] = useState(false);
    const [error, setError] = useState("");
    const [done, setDone] = useState("");

    const load = () => api.get("/returns/track", { params: { reference, telephone } });

    useEffect(() => {
        let alive = true;
        load().then(r => { if (alive) setInfo(r.data); }).catch(() => { if (alive) setInfo(false); });
        return () => { alive = false; };
    }, [reference, telephone]); // eslint-disable-line react-hooks/exhaustive-deps

    if (!info) return null;

    const returnable = info.returnable.filter(p => p.maxQuantity > 0);
    const canReturn = info.eligible && returnable.length > 0;
    const chosen = returnable.filter(p => Number(qty[p.productId]) > 0);
    const value = chosen.reduce((s, p) => s + Number(qty[p.productId]) * Number(p.unitPrice || 0), 0);

    const submit = async (e) => {
        e.preventDefault();
        setError("");
        if (!chosen.length) return setError("Choisissez au moins un produit.");
        if (!reason) return setError("Choisissez la raison du retour.");
        if (reason === "AUTRE" && !comment.trim()) return setError("Expliquez la raison du retour.");
        setSending(true);
        try {
            const { data } = await api.post("/returns", {
                reference, telephone, reason, comment,
                lines: chosen.map(p => ({ productId: p.productId, quantity: Number(qty[p.productId]) }))
            });
            setDone(`Demande ${data.reference} envoyée. Nous vous répondons sous 48 h.`);
            setOpen(false);
            setQty({});
            setReason("");
            setComment("");
            const r = await load();
            setInfo(r.data);
        } catch (err) {
            setError(apiErrorMessage(err, "Envoi impossible."));
        } finally {
            setSending(false);
        }
    };

    return (
        <section className="rt-section" aria-labelledby="rt-title">
            <h4 id="rt-title"><FaUndoAlt /> Retours</h4>

            {done && <p className="rt-done" role="status">{done}</p>}

            {info.returns.map(r => (
                <div key={r.id} className="rt-item">
                    <div className="rt-item-head">
                        <strong>{r.reference}</strong>
                        <span className={`rt-badge ${RETURN_STATUS[r.status]?.cls}`}>{RETURN_STATUS[r.status]?.label || r.status}</span>
                    </div>
                    <p className="rt-lines">{r.lines.map(l => `${l.productName} × ${l.quantity}`).join(", ")} · {r.reasonLabel}</p>
                    {r.status === "CLOTURE" && r.resolution && (
                        <p className="rt-result">
                            {RESOLUTION[r.resolution]}{r.refundAmount != null ? ` : ${formatDT(r.refundAmount)}` : ""}
                        </p>
                    )}
                    {r.adminNote && <p className="rt-note">« {r.adminNote} »</p>}
                    <small>Demandé le {formatDate(r.createdAt)}</small>
                </div>
            ))}

            {canReturn && !open && (
                <div className="rt-cta">
                    <p>Un produit ne vous convient pas ? Vous pouvez le retourner jusqu'au <strong>{formatDate(info.deadline, false)}</strong>.</p>
                    <button className="btn btn-outline-success btn-sm" onClick={() => setOpen(true)}>Retourner un article</button>
                </div>
            )}

            {!info.eligible && info.returns.length === 0 && info.reasonNotEligible && (
                <p className="rt-muted">{info.reasonNotEligible}</p>
            )}

            {open && (
                <form className="rt-form" onSubmit={submit} noValidate>
                    <p className="rt-step">Quels produits ?</p>
                    {returnable.map(p => (
                        <label key={p.productId} className="rt-product">
                            <span>{p.productName}<small>{formatDT(p.unitPrice)} / unité</small></span>
                            <select className="form-select form-select-sm" value={qty[p.productId] || "0"}
                                onChange={e => setQty(q => ({ ...q, [p.productId]: e.target.value }))} aria-label={`Quantité à retourner : ${p.productName}`}>
                                {Array.from({ length: p.maxQuantity + 1 }).map((_, i) => <option key={i} value={i}>{i}</option>)}
                            </select>
                        </label>
                    ))}

                    <p className="rt-step">Pourquoi ?</p>
                    <div className="rt-reasons" role="radiogroup" aria-label="Raison du retour">
                        {Object.entries(info.reasons).map(([k, label]) => (
                            <button type="button" key={k} role="radio" aria-checked={reason === k}
                                className={reason === k ? "active" : ""} onClick={() => setReason(k)}>{label}</button>
                        ))}
                    </div>
                    <textarea className="form-control mt-2" rows="2" maxLength={1000} value={comment} onChange={e => setComment(e.target.value)}
                        placeholder={reason === "AUTRE" ? "Expliquez la raison" : "Précisions (facultatif)"} aria-label="Précisions" />

                    {error && <p className="rt-error" role="alert">{error}</p>}

                    <div className="rt-actions">
                        {value > 0 && <span>Valeur des produits : <strong>{formatDT(value)}</strong></span>}
                        <button type="button" className="btn btn-light btn-sm" onClick={() => { setOpen(false); setError(""); }}>Annuler</button>
                        <button className="btn btn-success btn-sm" disabled={sending}>{sending ? "Envoi…" : "Envoyer la demande"}</button>
                    </div>
                </form>
            )}
        </section>
    );
}

export default ReturnSection;
