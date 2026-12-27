import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "react-toastify";
import { FaEye, FaEyeSlash, FaSearch, FaStar, FaTrash } from "react-icons/fa";
import api from "../../api/axios";
import { apiErrorMessage, formatDate } from "../../utils/orders";
import "./Reviews.css";

const FILTERS = [
    { key: "all", label: "Tous" },
    { key: "visible", label: "Visibles" },
    { key: "hidden", label: "Masqués" },
    { key: "negative", label: "Négatifs" }
];

const SENTIMENT = {
    POSITIF: { label: "Positif", cls: "pos" },
    NEUTRE: { label: "Neutre", cls: "neu" },
    NEGATIF: { label: "Négatif", cls: "neg" }
};

function Stars({ value }) {
    return (
        <span className="rv-stars" aria-label={`${value} sur 5`}>
            {[1, 2, 3, 4, 5].map(i => <FaStar key={i} className={i <= value ? "on" : ""} />)}
        </span>
    );
}

/** Modération des avis clients : afficher, masquer, supprimer. */
function Reviews() {

    const [reviews, setReviews] = useState(null);
    const [filter, setFilter] = useState("all");
    const [query, setQuery] = useState("");
    const [busy, setBusy] = useState(null);

    useEffect(() => {
        let alive = true;
        api.get("/admin/reviews")
            .then(r => { if (alive) setReviews(Array.isArray(r.data) ? r.data : []); })
            .catch(err => { if (alive) { setReviews([]); toast.error(apiErrorMessage(err, "Impossible de charger les avis")); } });
        return () => { alive = false; };
    }, []);

    const list = useMemo(() => reviews || [], [reviews]);

    const visible = useMemo(() => {
        const q = query.trim().toLowerCase();
        return list.filter(r =>
            (filter === "all"
                || (filter === "visible" && r.approved)
                || (filter === "hidden" && !r.approved)
                || (filter === "negative" && (r.sentiment === "NEGATIF" || r.rating <= 2)))
            && (!q || [r.clientName, r.comment, r.productName].some(v => String(v || "").toLowerCase().includes(q)))
        );
    }, [list, filter, query]);

    const avg = list.length ? (list.reduce((s, r) => s + Number(r.rating || 0), 0) / list.length).toFixed(1) : "—";
    const hiddenCount = list.filter(r => !r.approved).length;
    const negativeCount = list.filter(r => r.sentiment === "NEGATIF" || r.rating <= 2).length;

    const toggle = async (r) => {
        setBusy(r.id);
        try {
            await api.put(`/admin/reviews/${r.id}/approved`, { approved: !r.approved });
            setReviews(rs => rs.map(x => x.id === r.id ? { ...x, approved: !r.approved } : x));
            toast.success(r.approved ? "Avis masqué du site" : "Avis affiché sur le site");
        } catch (err) {
            toast.error(apiErrorMessage(err, "Action impossible"));
        } finally {
            setBusy(null);
        }
    };

    const remove = async (r) => {
        if (!window.confirm(`Supprimer définitivement l'avis de ${r.clientName} ?`)) return;
        setBusy(r.id);
        try {
            await api.delete(`/admin/reviews/${r.id}`);
            setReviews(rs => rs.filter(x => x.id !== r.id));
            toast.success("Avis supprimé");
        } catch (err) {
            toast.error(apiErrorMessage(err, "Suppression impossible"));
        } finally {
            setBusy(null);
        }
    };

    return (
        <div className="adm">
            <div className="adm-head">
                <div>
                    <h1>Avis clients</h1>
                    <p>Les avis laissés sur les fiches produits. Un avis masqué n'apparaît plus sur le site.</p>
                </div>
                <Link to="/insights" className="btn btn-outline-success">Analyse des sentiments</Link>
            </div>

            <div className="rv-kpis">
                <div><strong>{list.length}</strong><span>avis</span></div>
                <div><strong>{avg}<small>/5</small></strong><span>note moyenne</span></div>
                <div><strong>{negativeCount}</strong><span>négatifs</span></div>
                <div><strong>{hiddenCount}</strong><span>masqués</span></div>
            </div>

            <div className="adm-toolbar">
                <div className="adm-tabs" role="tablist">
                    {FILTERS.map(f => (
                        <button key={f.key} role="tab" aria-selected={filter === f.key} className={filter === f.key ? "active" : ""} onClick={() => setFilter(f.key)}>
                            {f.label}
                        </button>
                    ))}
                </div>
                <label className="adm-search">
                    <FaSearch />
                    <input value={query} onChange={e => setQuery(e.target.value)} placeholder="Client, produit, texte…" aria-label="Rechercher un avis" />
                </label>
            </div>

            {reviews === null && <div className="ez-skeleton" style={{ height: 200 }} />}

            {reviews !== null && visible.length === 0 && (
                <div className="adm-card adm-card-pad text-center text-muted">
                    {list.length === 0 ? "Aucun avis pour l'instant : ils arrivent depuis les fiches produits." : "Aucun avis ne correspond à ce filtre."}
                </div>
            )}

            <div className="rv-list">
                {visible.map(r => (
                    <article key={r.id} className={`adm-card rv-card ${r.approved ? "" : "hidden"}`}>
                        <header>
                            <span className="rv-avatar">{(r.clientName || "?").charAt(0).toUpperCase()}</span>
                            <div>
                                <strong>{r.clientName}</strong>
                                <small>{formatDate(r.createdAt)}</small>
                            </div>
                            <Stars value={Number(r.rating || 0)} />
                        </header>
                        <p className="rv-comment">{r.comment}</p>
                        <footer>
                            {r.productId && <Link to={`/product/${r.productId}`} target="_blank" className="rv-product">{r.productName}</Link>}
                            {SENTIMENT[r.sentiment] && <span className={`rv-sent ${SENTIMENT[r.sentiment].cls}`}>{SENTIMENT[r.sentiment].label}</span>}
                            {!r.approved && <span className="rv-sent hid">Masqué</span>}
                            <div className="rv-actions">
                                <button className="btn btn-sm btn-outline-secondary" disabled={busy === r.id} onClick={() => toggle(r)}>
                                    {r.approved ? <><FaEyeSlash className="me-1" /> Masquer</> : <><FaEye className="me-1" /> Afficher</>}
                                </button>
                                <button className="btn btn-sm btn-outline-danger" disabled={busy === r.id} onClick={() => remove(r)} aria-label="Supprimer l'avis">
                                    <FaTrash />
                                </button>
                            </div>
                        </footer>
                    </article>
                ))}
            </div>
        </div>
    );
}

export default Reviews;
