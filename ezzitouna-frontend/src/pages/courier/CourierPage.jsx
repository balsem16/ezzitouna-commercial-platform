import { useCallback, useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { toast } from "react-toastify";
import { FaCheck, FaExclamationTriangle, FaMapMarkerAlt, FaMotorcycle, FaPhoneAlt, FaSyncAlt } from "react-icons/fa";
import api from "../../api/axios";
import { OliveLeaf } from "../../components/Brand";
import { apiErrorMessage, formatDate, formatDT } from "../../utils/orders";
import "./CourierPage.css";

/** Page du livreur (lien secret, pensée pour le téléphone). */
function CourierPage() {

    const { token } = useParams();
    const [data, setData] = useState(null);
    const [error, setError] = useState("");
    const [busy, setBusy] = useState(null);
    const [problemFor, setProblemFor] = useState(null);
    const [problem, setProblem] = useState("");

    const load = useCallback(() => api.get(`/delivery/${token}`)
        .then(r => { setData(r.data); setError(""); })
        .catch(err => setError(apiErrorMessage(err, "Lien invalide."))), [token]);

    useEffect(() => {
        let alive = true;
        api.get(`/delivery/${token}`)
            .then(r => { if (alive) setData(r.data); })
            .catch(err => { if (alive) setError(apiErrorMessage(err, "Lien invalide.")); });
        const t = setInterval(() => { if (!document.hidden) load(); }, 60000);
        return () => { alive = false; clearInterval(t); };
    }, [token, load]);

    const delivered = async (o) => {
        if (!window.confirm(`Confirmer la livraison de ${o.reference} et l'encaissement de ${formatDT(o.total)} ?`)) return;
        setBusy(o.id);
        try {
            await api.post(`/delivery/${token}/orders/${o.id}/delivered`);
            toast.success("Livraison confirmée. Merci !");
            load();
        } catch (err) {
            toast.error(apiErrorMessage(err, "Action impossible"));
        } finally {
            setBusy(null);
        }
    };

    const sendProblem = async (e) => {
        e.preventDefault();
        setBusy(problemFor.id);
        try {
            await api.post(`/delivery/${token}/orders/${problemFor.id}/problem`, { problem });
            toast.success("Problème signalé à l'équipe");
            setProblemFor(null);
            setProblem("");
        } catch (err) {
            toast.error(apiErrorMessage(err, "Envoi impossible"));
        } finally {
            setBusy(null);
        }
    };

    if (error) {
        return (
            <main className="cp-page">
                <div className="cp-empty">
                    <OliveLeaf size={40} />
                    <h1>Lien non valide</h1>
                    <p>{error} Demandez un nouveau lien à l'équipe Ezzitouna.</p>
                </div>
            </main>
        );
    }

    if (!data) return <main className="cp-page"><div className="ez-skeleton" style={{ height: 300 }} /></main>;

    const cashTotal = data.todo.reduce((s, o) => s + Number(o.total || 0), 0);

    return (
        <main className="cp-page">
            <header className="cp-head">
                <span className="cp-icon"><FaMotorcycle /></span>
                <div>
                    <small>Ezzitouna · livreur</small>
                    <h1>Bonjour {data.courier}</h1>
                </div>
                <button className="cp-refresh" onClick={load} aria-label="Actualiser"><FaSyncAlt /></button>
            </header>

            <section className="cp-summary">
                <div><strong>{data.todo.length}</strong><span>à livrer</span></div>
                <div><strong>{formatDT(cashTotal)}</strong><span>à encaisser</span></div>
            </section>

            {data.todo.length === 0 && (
                <p className="cp-none">Aucune livraison en attente pour le moment.</p>
            )}

            {data.todo.map(o => {
                const maps = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent([o.adresse, o.ville, "Tunisie"].filter(Boolean).join(", "))}`;
                return (
                    <article key={o.id} className="cp-card">
                        <div className="cp-card-top">
                            <span className="cp-ref">{o.reference}</span>
                            <span className="cp-total">{formatDT(o.total)}</span>
                        </div>
                        <h2>{o.client}</h2>
                        <p className="cp-addr"><FaMapMarkerAlt /> {o.adresse}{o.ville ? `, ${o.ville}` : ""}</p>
                        {o.notes && <p className="cp-notes">« {o.notes} »</p>}
                        <ul className="cp-items">
                            {o.items.map((i, k) => <li key={k}>{i.quantity} × {i.name}</li>)}
                        </ul>
                        <div className="cp-buttons">
                            <a className="btn btn-outline-success" href={`tel:${o.telephone}`}><FaPhoneAlt className="me-2" />Appeler</a>
                            <a className="btn btn-outline-success" href={maps} target="_blank" rel="noreferrer"><FaMapMarkerAlt className="me-2" />Itinéraire</a>
                        </div>
                        <button className="btn btn-success btn-lg w-100" onClick={() => delivered(o)} disabled={busy === o.id}>
                            <FaCheck className="me-2" /> Livrée et payée
                        </button>
                        <button className="cp-problem" onClick={() => { setProblemFor(o); setProblem(""); }}>
                            <FaExclamationTriangle className="me-1" /> Signaler un problème
                        </button>
                    </article>
                );
            })}

            {data.doneRecently.length > 0 && (
                <section className="cp-done">
                    <h2>Livrées récemment</h2>
                    {data.doneRecently.map(o => (
                        <div key={o.id}><span>{o.reference} · {o.client}</span><small>{formatDate(o.completedDate)}</small></div>
                    ))}
                </section>
            )}

            {problemFor && (
                <div className="modal d-block" onClick={() => setProblemFor(null)}>
                    <div className="modal-dialog modal-dialog-centered" onClick={e => e.stopPropagation()}>
                        <form className="modal-content" onSubmit={sendProblem}>
                            <div className="modal-header">
                                <h5 className="modal-title">Problème : {problemFor.reference}</h5>
                                <button type="button" className="btn-close" onClick={() => setProblemFor(null)} aria-label="Fermer" />
                            </div>
                            <div className="modal-body d-grid gap-2">
                                {["Client absent", "Client ne répond pas", "Adresse introuvable", "Client refuse la commande"].map(p => (
                                    <button type="button" key={p} className={`btn btn-sm ${problem === p ? "btn-success" : "btn-outline-success"}`} onClick={() => setProblem(p)}>{p}</button>
                                ))}
                                <textarea className="form-control" rows={2} value={problem} onChange={e => setProblem(e.target.value)} placeholder="Ou décrivez le problème…" maxLength={300} />
                            </div>
                            <div className="modal-footer">
                                <button className="btn btn-success w-100" disabled={problem.trim().length < 3 || busy}>Envoyer à l'équipe</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </main>
    );
}

export default CourierPage;
