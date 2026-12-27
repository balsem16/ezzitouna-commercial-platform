import { useEffect, useMemo, useState } from "react";
import { toast } from "react-toastify";
import { FaCheck, FaEnvelope, FaPhone, FaPlus, FaSearch, FaTimes, FaUndoAlt, FaBoxOpen } from "react-icons/fa";
import api from "../../api/axios";
import { apiErrorMessage, formatDate, formatDT } from "../../utils/orders";
import { mostReturned, reasonBreakdown, RETURN_RESOLUTION, RETURN_STATUS } from "../../utils/returns";
import "./Returns.css";

const FILTERS = [
    ["OPEN", "À traiter"],
    ["DEMANDE", "À examiner"],
    ["ACCEPTE", "Colis attendu"],
    ["RECU", "Colis reçu"],
    ["CLOTURE", "Clôturés"],
    ["REFUSE", "Refusés"],
    ["ALL", "Tous"]
];
const OPEN = ["DEMANDE", "ACCEPTE", "RECU"];

/** Retours clients : examen, réception du colis (remise en stock), remboursement / échange / avoir. */
function Returns() {

    const [data, setData] = useState(null);
    const [filter, setFilter] = useState("OPEN");
    const [query, setQuery] = useState("");
    const [selectedId, setSelectedId] = useState(null);
    const [mode, setMode] = useState(null); // refuse | receive | close
    const [note, setNote] = useState("");
    const [restock, setRestock] = useState({});
    const [closeForm, setCloseForm] = useState({ resolution: "REMBOURSEMENT", refundAmount: "" });
    const [busy, setBusy] = useState(false);
    const [creator, setCreator] = useState(null);

    useEffect(() => {
        let alive = true;
        api.get("/admin/returns")
            .then(r => { if (alive) setData(r.data); })
            .catch(err => {
                if (!alive) return;
                setData({ returns: [], reasons: {} });
                toast.error(apiErrorMessage(err, "Impossible de charger les retours"));
            });
        return () => { alive = false; };
    }, []);

    const reload = () => api.get("/admin/returns").then(r => setData(r.data)).catch(() => { /* garde l'affichage */ });

    const list = useMemo(() => data?.returns || [], [data]);
    const selected = list.find(r => r.id === selectedId) || null;

    const visible = useMemo(() => {
        const q = query.trim().toLowerCase();
        return list.filter(r =>
            (filter === "ALL" || (filter === "OPEN" ? OPEN.includes(r.status) : r.status === filter))
            && (!q || [r.reference, r.orderReference, r.customerName, r.customerPhone, ...r.lines.map(l => l.productName)]
                .some(v => String(v || "").toLowerCase().includes(q)))
        );
    }, [list, filter, query]);

    const counts = useMemo(() => {
        const c = { ALL: list.length, OPEN: 0 };
        list.forEach(r => { c[r.status] = (c[r.status] || 0) + 1; if (OPEN.includes(r.status)) c.OPEN++; });
        return c;
    }, [list]);

    const [monthStart] = useState(() => { const d = new Date(); d.setDate(1); d.setHours(0, 0, 0, 0); return d.getTime(); });
    const refundedThisMonth = list
        .filter(r => r.status === "CLOTURE" && r.refundAmount && new Date(r.closedAt).getTime() >= monthStart)
        .reduce((s, r) => s + Number(r.refundAmount), 0);
    const restockedUnits = list.reduce((s, r) => s + r.lines.filter(l => l.restocked).reduce((a, l) => a + l.quantity, 0), 0);
    const top = mostReturned(list);
    const reasons = reasonBreakdown(list.filter(r => r.status !== "REFUSE"));

    const open = (r) => {
        setSelectedId(r.id);
        setMode(null);
        setNote("");
    };

    const startMode = (m, r) => {
        setMode(m);
        setNote("");
        if (m === "receive") setRestock(Object.fromEntries(r.lines.map(l => [l.id, true])));
        if (m === "close") setCloseForm({ resolution: "REMBOURSEMENT", refundAmount: String(r.value ?? "") });
    };

    const call = async (path, body, success) => {
        setBusy(true);
        try {
            await api.post(`/admin/returns/${selected.id}/${path}`, body);
            toast.success(success);
            setMode(null);
            setNote("");
            await reload();
        } catch (err) {
            toast.error(apiErrorMessage(err, "Action impossible"));
        } finally {
            setBusy(false);
        }
    };

    const accept = () => call("accept", { note }, "Retour accepté : le client est prévenu");
    const refuse = () => {
        if (!note.trim()) return toast.error("Expliquez au client pourquoi le retour est refusé.");
        call("refuse", { note }, "Retour refusé : le client est prévenu");
    };
    const receive = () => {
        const lines = selected.lines.map(l => ({ id: l.id, restock: !!restock[l.id] }));
        const n = selected.lines.filter(l => restock[l.id]).reduce((s, l) => s + l.quantity, 0);
        call("receive", { lines, note }, n ? `Colis reçu : +${n} au stock` : "Colis reçu (rien remis en stock)");
    };
    const close = () => call("close", { ...closeForm, note }, "Retour clôturé : le client est prévenu");

    return (
        <div className="adm">

            <div className="adm-head">
                <div>
                    <h1>Retours</h1>
                    <p>Les clients demandent un retour depuis « Suivi de commande », jusqu'à {data?.windowDays ?? 14} jours après la livraison. Chaque étape leur est envoyée par email.</p>
                </div>
                <button className="btn btn-success" onClick={() => setCreator({ reference: "", telephone: "", info: null, qty: {}, reason: "", comment: "" })}>
                    <FaPlus className="me-2" />Saisir un retour
                </button>
            </div>

            <div className="rt-kpis">
                <div className={counts.DEMANDE ? "warn" : ""}><strong>{counts.DEMANDE || 0}</strong><span>à examiner</span></div>
                <div><strong>{counts.ACCEPTE || 0}</strong><span>colis attendus</span></div>
                <div><strong>{formatDT(refundedThisMonth)}</strong><span>remboursé ou en avoir ce mois</span></div>
                <div><strong>{restockedUnits}</strong><span>unités remises en stock</span></div>
            </div>

            {list.length > 0 && (
                <div className="rt-analysis">
                    <section className="adm-card adm-card-pad">
                        <h2>Produits les plus retournés</h2>
                        <ol>
                            {top.map(p => (
                                <li key={p.name}><span>{p.name}</span><b>{p.quantity} unité{p.quantity > 1 ? "s" : ""}</b></li>
                            ))}
                        </ol>
                    </section>
                    <section className="adm-card adm-card-pad">
                        <h2>Raisons</h2>
                        <ul className="rt-bars">
                            {reasons.map(r => (
                                <li key={r.reason}>
                                    <span>{r.label}</span>
                                    <div className="rt-bar"><i style={{ width: `${Math.round(r.share * 100)}%` }} /></div>
                                    <b>{Math.round(r.share * 100)} %</b>
                                </li>
                            ))}
                        </ul>
                    </section>
                </div>
            )}

            <div className="adm-toolbar">
                <div className="rt-filters">
                    {FILTERS.map(([k, label]) => (
                        <button key={k} className={filter === k ? "active" : ""} onClick={() => setFilter(k)}>
                            {label} <b>{counts[k] || 0}</b>
                        </button>
                    ))}
                </div>
                <label className="adm-search">
                    <FaSearch />
                    <input value={query} onChange={e => setQuery(e.target.value)} placeholder="Retour, commande, client, téléphone…" aria-label="Rechercher un retour" />
                </label>
            </div>

            {data === null ? <div className="ez-skeleton" style={{ height: 200 }} /> : visible.length === 0 ? (
                <div className="adm-card adm-card-pad rt-empty">
                    <FaUndoAlt />
                    <p className="mb-0">{list.length === 0 ? "Aucun retour pour l'instant." : filter === "OPEN" ? "Aucun retour à traiter. Tout est à jour." : "Aucun retour ne correspond à ce filtre."}</p>
                </div>
            ) : (
                <div className="table-responsive">
                    <table className="table align-middle rt-table">
                        <thead>
                            <tr>
                                <th>Retour</th>
                                <th>Client</th>
                                <th>Produits</th>
                                <th>Raison</th>
                                <th className="text-end">Valeur</th>
                                <th>Statut</th>
                            </tr>
                        </thead>
                        <tbody>
                            {visible.map(r => (
                                <tr key={r.id} onClick={() => open(r)} tabIndex={0} onKeyDown={e => { if (e.key === "Enter") open(r); }}>
                                    <td><strong>{r.reference}</strong><small className="d-block text-muted">{r.orderReference} · {formatDate(r.createdAt, false)}</small></td>
                                    <td>{r.customerName}<small className="d-block text-muted">{r.city}</small></td>
                                    <td className="small">{r.lines.map(l => `${l.productName} × ${l.quantity}`).join(", ")}</td>
                                    <td className="small">{r.reasonLabel}</td>
                                    <td className="text-end text-nowrap">{formatDT(r.value)}</td>
                                    <td><span className={`rt-badge ${RETURN_STATUS[r.status]?.cls}`}>{RETURN_STATUS[r.status]?.admin}</span></td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}

            {/* ================= DÉTAIL ================= */}
            {selected && (
                <div className="modal d-block rt-modal" onClick={() => setSelectedId(null)}>
                    <div className="modal-dialog modal-dialog-centered modal-lg modal-dialog-scrollable" onClick={e => e.stopPropagation()}>
                        <div className="modal-content">
                            <div className="modal-header">
                                <div>
                                    <h5 className="modal-title">Retour {selected.reference}</h5>
                                    <small className="text-muted">
                                        Commande {selected.orderReference} · livrée le {formatDate(selected.deliveredAt, false)} · demandé le {formatDate(selected.createdAt)}
                                        {selected.source === "ADMIN" ? " (saisi par l'équipe)" : ""}
                                    </small>
                                </div>
                                <span className={`rt-badge ${RETURN_STATUS[selected.status]?.cls} ms-3`}>{RETURN_STATUS[selected.status]?.admin}</span>
                                <button className="btn-close ms-auto" onClick={() => setSelectedId(null)} aria-label="Fermer" />
                            </div>
                            <div className="modal-body">
                                <div className="rt-detail-grid">
                                    <div>
                                        <h6>Client</h6>
                                        <p><strong>{selected.customerName}</strong>{selected.city ? ` · ${selected.city}` : ""}</p>
                                        {selected.customerPhone && <p><FaPhone className="me-2" /><a href={`tel:${selected.customerPhone}`}>{selected.customerPhone}</a></p>}
                                        {selected.customerEmail
                                            ? <p><FaEnvelope className="me-2" /><a href={`mailto:${selected.customerEmail}`}>{selected.customerEmail}</a></p>
                                            : <p className="text-muted small">Pas d'email : prévenez le client par téléphone.</p>}
                                    </div>
                                    <div>
                                        <h6>Raison</h6>
                                        <p><strong>{selected.reasonLabel}</strong></p>
                                        {selected.comment && <p className="rt-quote">« {selected.comment} »</p>}
                                    </div>
                                </div>

                                <table className="table align-middle mb-2">
                                    <thead>
                                        <tr>
                                            <th>Produit</th>
                                            <th className="text-end">Qté</th>
                                            <th className="text-end">Prix payé</th>
                                            <th>{mode === "receive" ? "Revendable ?" : "Stock"}</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {selected.lines.map(l => (
                                            <tr key={l.id}>
                                                <td>{l.productName}</td>
                                                <td className="text-end">{l.quantity}</td>
                                                <td className="text-end">{formatDT(l.unitPrice)}</td>
                                                <td>
                                                    {mode === "receive" ? (
                                                        <label className="form-check form-switch mb-0">
                                                            <input type="checkbox" className="form-check-input" checked={!!restock[l.id]}
                                                                onChange={e => setRestock(s => ({ ...s, [l.id]: e.target.checked }))} />
                                                            <span className="form-check-label small">{restock[l.id] ? "Remettre en stock" : "Abîmé, pas en stock"}</span>
                                                        </label>
                                                    ) : l.restocked == null ? <span className="text-muted small">—</span>
                                                        : l.restocked ? <span className="small text-success">Remis en stock</span>
                                                            : <span className="small text-danger">Non revendable</span>}
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                                <p className="rt-value">Valeur : <strong>{formatDT(selected.value)}</strong></p>

                                {selected.status === "CLOTURE" && (
                                    <p className="rt-closed">
                                        {RETURN_RESOLUTION[selected.resolution]}{selected.refundAmount != null ? ` : ${formatDT(selected.refundAmount)}` : ""} · le {formatDate(selected.closedAt)}{selected.handledBy ? ` par ${selected.handledBy}` : ""}
                                    </p>
                                )}
                                {selected.adminNote && !mode && <p className="rt-quote">Message au client : « {selected.adminNote} »</p>}

                                {mode === "close" && (
                                    <div className="rt-close-form">
                                        <div className="rt-reso" role="radiogroup" aria-label="Solution">
                                            {Object.entries(RETURN_RESOLUTION).map(([k, label]) => (
                                                <button type="button" key={k} role="radio" aria-checked={closeForm.resolution === k}
                                                    className={closeForm.resolution === k ? "active" : ""} onClick={() => setCloseForm(f => ({ ...f, resolution: k }))}>{label}</button>
                                            ))}
                                        </div>
                                        {closeForm.resolution !== "ECHANGE" && (
                                            <label className="d-block">
                                                <span className="form-label d-block">Montant (DT)</span>
                                                <input type="number" min="0" step="0.001" className="form-control" style={{ maxWidth: 200 }} value={closeForm.refundAmount}
                                                    onChange={e => setCloseForm(f => ({ ...f, refundAmount: e.target.value }))} />
                                            </label>
                                        )}
                                    </div>
                                )}

                                {mode && (
                                    <label className="d-block mt-3">
                                        <span className="form-label d-block">{mode === "refuse" ? "Motif du refus (envoyé au client)" : "Message au client (facultatif)"}</span>
                                        <textarea className="form-control" rows="2" maxLength={1000} value={note} onChange={e => setNote(e.target.value)} />
                                    </label>
                                )}
                            </div>

                            <div className="modal-footer rt-actions-bar">
                                {mode ? (
                                    <>
                                        <button className="btn btn-outline-secondary" onClick={() => setMode(null)}>Retour</button>
                                        {mode === "refuse" && <button className="btn btn-danger" disabled={busy} onClick={refuse}><FaTimes className="me-2" />Refuser le retour</button>}
                                        {mode === "receive" && <button className="btn btn-success" disabled={busy} onClick={receive}><FaBoxOpen className="me-2" />Valider la réception</button>}
                                        {mode === "close" && <button className="btn btn-success" disabled={busy} onClick={close}><FaCheck className="me-2" />Clôturer le retour</button>}
                                        {mode === "accept" && <button className="btn btn-success" disabled={busy} onClick={accept}><FaCheck className="me-2" />Accepter</button>}
                                    </>
                                ) : (
                                    <>
                                        {(selected.status === "DEMANDE" || selected.status === "ACCEPTE") && (
                                            <button className="btn btn-outline-danger" onClick={() => startMode("refuse", selected)}>Refuser</button>
                                        )}
                                        <span className="ms-auto" />
                                        {selected.status === "DEMANDE" && <button className="btn btn-outline-success" onClick={() => startMode("accept", selected)}>Accepter</button>}
                                        {(selected.status === "DEMANDE" || selected.status === "ACCEPTE") && (
                                            <button className="btn btn-success" onClick={() => startMode("receive", selected)}><FaBoxOpen className="me-2" />Colis reçu</button>
                                        )}
                                        {selected.status === "RECU" && <button className="btn btn-success" onClick={() => startMode("close", selected)}><FaCheck className="me-2" />Rembourser / échanger</button>}
                                        {selected.status === "ACCEPTE" && <button className="btn btn-outline-success" onClick={() => startMode("close", selected)}>Échange direct</button>}
                                    </>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {creator && <ReturnCreator state={creator} setState={setCreator} onCreated={async (r) => { await reload(); setCreator(null); setSelectedId(r.id); }} />}
        </div>
    );
}


/** Saisie d'un retour par l'équipe (client au téléphone). */
function ReturnCreator({ state, setState, onCreated }) {

    const [busy, setBusy] = useState(false);
    const set = (patch) => setState(s => ({ ...s, ...patch }));

    const find = async (e) => {
        e.preventDefault();
        setBusy(true);
        try {
            const { data } = await api.get("/returns/track", { params: { reference: state.reference.trim(), telephone: state.telephone.trim() } });
            set({ info: data, qty: {} });
        } catch (err) {
            toast.error(apiErrorMessage(err, "Commande introuvable"));
        } finally {
            setBusy(false);
        }
    };

    const create = async () => {
        const lines = (state.info?.returnable || []).filter(p => Number(state.qty[p.productId]) > 0)
            .map(p => ({ productId: p.productId, quantity: Number(state.qty[p.productId]) }));
        if (!lines.length) return toast.error("Choisissez au moins un produit.");
        if (!state.reason) return toast.error("Choisissez la raison.");
        setBusy(true);
        try {
            const { data } = await api.post("/admin/returns", { orderReference: state.reference.trim(), reason: state.reason, comment: state.comment, lines });
            toast.success(`Retour ${data.reference} créé`);
            onCreated(data);
        } catch (err) {
            toast.error(apiErrorMessage(err, "Création impossible"));
        } finally {
            setBusy(false);
        }
    };

    return (
        <div className="modal d-block rt-modal" onClick={() => setState(null)}>
            <div className="modal-dialog modal-dialog-centered" onClick={e => e.stopPropagation()}>
                <div className="modal-content">
                    <div className="modal-header">
                        <h5 className="modal-title">Saisir un retour</h5>
                        <button className="btn-close" onClick={() => setState(null)} aria-label="Fermer" />
                    </div>
                    <div className="modal-body">
                        <form className="rt-find" onSubmit={find}>
                            <input className="form-control" placeholder="Référence (EZ-…)" value={state.reference} onChange={e => set({ reference: e.target.value, info: null })} aria-label="Référence de la commande" required />
                            <input className="form-control" placeholder="Téléphone du client" value={state.telephone} onChange={e => set({ telephone: e.target.value, info: null })} aria-label="Téléphone du client" required />
                            <button className="btn btn-outline-success" disabled={busy}>Chercher</button>
                        </form>

                        {state.info && (
                            !state.info.returnable.some(p => p.maxQuantity > 0) ? (
                                <p className="text-muted mt-3 mb-0">Tous les produits de cette commande ont déjà été retournés.</p>
                            ) : (
                                <div className="mt-3 rt-create">
                                    {!state.info.eligible && <p className="rt-warn">{state.info.reasonNotEligible} Vous pouvez quand même saisir le retour.</p>}
                                    {state.info.returnable.filter(p => p.maxQuantity > 0).map(p => (
                                        <label key={p.productId} className="rt-product-row">
                                            <span>{p.productName}</span>
                                            <select className="form-select form-select-sm" value={state.qty[p.productId] || "0"}
                                                onChange={e => set({ qty: { ...state.qty, [p.productId]: e.target.value } })} aria-label={`Quantité : ${p.productName}`}>
                                                {Array.from({ length: p.maxQuantity + 1 }).map((_, i) => <option key={i} value={i}>{i}</option>)}
                                            </select>
                                        </label>
                                    ))}
                                    <select className="form-select mt-2" value={state.reason} onChange={e => set({ reason: e.target.value })} aria-label="Raison">
                                        <option value="">Raison du retour…</option>
                                        {Object.entries(state.info.reasons).map(([k, label]) => <option key={k} value={k}>{label}</option>)}
                                    </select>
                                    <textarea className="form-control mt-2" rows="2" placeholder="Précisions" value={state.comment} onChange={e => set({ comment: e.target.value })} aria-label="Précisions" />
                                </div>
                            )
                        )}
                    </div>
                    <div className="modal-footer">
                        <button className="btn btn-outline-secondary" onClick={() => setState(null)}>Annuler</button>
                        <button className="btn btn-success" disabled={busy || !state.info} onClick={create}>Créer le retour (accepté)</button>
                    </div>
                </div>
            </div>
        </div>
    );
}

export default Returns;
