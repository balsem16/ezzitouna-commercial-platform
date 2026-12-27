import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { toast } from "react-toastify";
import { FaArrowDown, FaArrowUp, FaBalanceScale, FaBell, FaFileCsv, FaPlus, FaSearch, FaTimes, FaTrash } from "react-icons/fa";
import api from "../../api/axios";
import { apiErrorMessage, downloadCsv, formatDate } from "../../utils/orders";
import "./StockMovement.css";

const TYPES = {
    ADDED: { label: "Entrée (réception)", short: "Entrée", sign: "+", cls: "in", help: "Marchandise reçue : le stock augmente." },
    RETURNED: { label: "Retour client", short: "Retour", sign: "+", cls: "in", help: "Produit revenu en stock." },
    SOLD: { label: "Vente hors site", short: "Vente", sign: "-", cls: "out", help: "Vente en magasin ou par téléphone (les commandes du site sont déjà déduites)." },
    DAMAGED: { label: "Casse / perte", short: "Casse", sign: "-", cls: "bad", help: "Produit abîmé ou perdu." },
    ADJUSTED: { label: "Inventaire (stock compté)", short: "Inventaire", sign: "=", cls: "adj", help: "Saisissez le stock réellement compté : l'écart est calculé." }
};

const EMPTY = { productId: "", type: "ADDED", quantity: "", reason: "" };

/** Mouvements de stock : entrées, sorties, inventaire et historique. */
function StockMovement() {

    const [movements, setMovements] = useState(null);
    const [products, setProducts] = useState([]);
    const [form, setForm] = useState(EMPTY);
    const [showForm, setShowForm] = useState(false);
    const [saving, setSaving] = useState(false);
    const [filters, setFilters] = useState({ q: "", type: "", product: "" });
    const [since30] = useState(() => Date.now() - 30 * 864e5);
    const [waiting, setWaiting] = useState({});

    // Lien direct depuis la recherche rapide : /stock?product=12
    const [params] = useSearchParams();
    const linkedProduct = params.get("product") || "";
    const [lastLinked, setLastLinked] = useState("");
    if (linkedProduct && linkedProduct !== lastLinked) {
        setLastLinked(linkedProduct);
        setFilters(f => ({ ...f, product: linkedProduct }));
        setForm({ ...EMPTY, productId: linkedProduct });
        setShowForm(true);
    }

    const load = async () => {
        try {
            const [m, p] = await Promise.all([api.get("/stock/history"), api.get("/products")]);
            setMovements(Array.isArray(m.data) ? m.data : []);
            setProducts(Array.isArray(p.data) ? p.data : []);
        } catch (err) {
            setMovements([]);
            toast.error(apiErrorMessage(err, "Impossible de charger le stock"));
        }
    };

    useEffect(() => {
        let alive = true;
        Promise.all([api.get("/stock/history"), api.get("/products")])
            .then(([m, p]) => {
                if (!alive) return;
                setMovements(Array.isArray(m.data) ? m.data : []);
                setProducts(Array.isArray(p.data) ? p.data : []);
            })
            .catch(err => {
                if (!alive) return;
                setMovements([]);
                toast.error(apiErrorMessage(err, "Impossible de charger le stock"));
            });
        // Clients qui attendent un retour en stock (« Prévenez-moi »)
        api.get("/admin/stock-alerts")
            .then(r => { if (alive) setWaiting(r.data?.byProduct || {}); })
            .catch(() => { /* information facultative */ });
        return () => { alive = false; };
    }, []);

    const selected = products.find(p => String(p.id) === String(form.productId));
    const qty = Number(form.quantity);
    const preview = selected && form.quantity !== "" && !isNaN(qty)
        ? (form.type === "ADJUSTED" ? qty : (selected.quantity || 0) + (TYPES[form.type].sign === "+" ? qty : -qty))
        : null;

    const set = (k) => (e) => setForm(f => ({ ...f, [k]: e.target.value }));

    const submit = async (e) => {
        e.preventDefault();
        if (!form.productId) return toast.error("Choisissez un produit.");
        if (form.quantity === "" || qty < 0 || (qty === 0 && form.type !== "ADJUSTED")) return toast.error("Quantité invalide.");
        if (preview !== null && preview < 0) return toast.error(`Stock insuffisant : il reste ${selected.quantity}.`);
        setSaving(true);
        try {
            const params = { productId: form.productId, type: form.type, quantity: qty };
            if (form.reason.trim()) params.reason = form.reason.trim();
            await api.post("/stock/movement", null, { params });
            toast.success(`Stock de « ${selected?.name} » : ${preview}`);
            setForm(EMPTY);
            setShowForm(false);
            load();
        } catch (err) {
            toast.error(apiErrorMessage(err, "Enregistrement impossible"));
        } finally {
            setSaving(false);
        }
    };

    const remove = async (m) => {
        if (!window.confirm("Supprimer cette ligne de l'historique ? (le stock du produit ne change pas)")) return;
        try {
            await api.delete(`/stock/movement/${m.id}`);
            setMovements(list => list.filter(x => x.id !== m.id));
            toast.success("Ligne supprimée");
        } catch (err) {
            toast.error(apiErrorMessage(err, "Suppression impossible"));
        }
    };

    const list = useMemo(() => {
        const q = filters.q.trim().toLowerCase();
        return (movements || []).filter(m =>
            (!filters.type || m.type === filters.type)
            && (!filters.product || String(m.productId) === filters.product)
            && (!q || [m.productName, m.productReference, m.reason, m.adminName].some(v => String(v || "").toLowerCase().includes(q)))
        );
    }, [movements, filters]);

    const waitingFor = (id) => Number(waiting[id] || waiting[String(id)] || 0);
    // Produits à 5 ou moins ; ceux que des clients attendent passent en premier
    const lowStock = products.filter(p => Number(p.quantity) <= 5)
        .sort((a, b) => waitingFor(b.id) - waitingFor(a.id) || a.quantity - b.quantity);
    const in30 = (movements || []).filter(m => m.quantity > 0 && new Date(m.movementDate).getTime() >= since30).reduce((s, m) => s + m.quantity, 0);
    const out30 = (movements || []).filter(m => m.quantity < 0 && new Date(m.movementDate).getTime() >= since30).reduce((s, m) => s - m.quantity, 0);

    const exportCsv = () => downloadCsv(`stock-${new Date().toISOString().slice(0, 10)}.csv`,
        ["Date", "Produit", "Référence", "Type", "Quantité", "Stock après", "Motif", "Par"],
        list.map(m => [formatDate(m.movementDate), m.productName, m.productReference || "", TYPES[m.type]?.short || m.type, m.quantity, m.stockAfter, m.reason || "", m.adminName || ""])
    );

    const startFor = (p, type = "ADDED") => {
        setForm({ ...EMPTY, productId: String(p.id), type });
        setShowForm(true);
        window.scrollTo({ top: 0, behavior: "smooth" });
    };

    return (
        <div className="adm">

            <div className="adm-head">
                <div>
                    <h1>Stock</h1>
                    <p>Réceptions, retours, casse et inventaire. Les ventes du site sont déduites automatiquement à la confirmation des commandes.</p>
                </div>
                <div className="adm-head-actions">
                    <button className="btn btn-outline-secondary" onClick={exportCsv} disabled={!list.length}><FaFileCsv className="me-2" />Excel</button>
                    <button className="btn btn-success" onClick={() => setShowForm(s => !s)}>
                        {showForm ? <><FaTimes className="me-2" />Fermer</> : <><FaPlus className="me-2" />Mouvement de stock</>}
                    </button>
                </div>
            </div>

            <div className="sm-kpis">
                <div><strong>{products.reduce((s, p) => s + Number(p.quantity || 0), 0)}</strong><span>unités en stock</span></div>
                <div className="in"><strong><FaArrowUp /> {in30}</strong><span>entrées (30 j)</span></div>
                <div className="out"><strong><FaArrowDown /> {out30}</strong><span>sorties (30 j)</span></div>
                <div className={lowStock.length ? "warn" : ""}><strong>{lowStock.length}</strong><span>produits à 5 ou moins</span></div>
            </div>

            {showForm && (
                <form className="adm-card adm-card-pad sm-form" onSubmit={submit}>
                    <h2>Nouveau mouvement</h2>
                    <div className="sm-types" role="radiogroup" aria-label="Type de mouvement">
                        {Object.entries(TYPES).map(([k, t]) => (
                            <button type="button" key={k} role="radio" aria-checked={form.type === k}
                                className={`sm-type ${t.cls} ${form.type === k ? "active" : ""}`} onClick={() => setForm(f => ({ ...f, type: k }))}>
                                <b>{t.sign}</b>{t.label}
                            </button>
                        ))}
                    </div>
                    <p className="cz-help mb-0">{TYPES[form.type].help}</p>
                    <div className="sm-grid">
                        <div>
                            <label className="form-label" htmlFor="sm-product">Produit</label>
                            <select id="sm-product" className="form-select" value={form.productId} onChange={set("productId")} required>
                                <option value="">Choisir un produit…</option>
                                {products.map(p => <option key={p.id} value={p.id}>{p.name}{p.reference ? ` (${p.reference})` : ""} · stock {p.quantity ?? 0}</option>)}
                            </select>
                        </div>
                        <div>
                            <label className="form-label" htmlFor="sm-qty">{form.type === "ADJUSTED" ? "Stock compté" : "Quantité"}</label>
                            <input id="sm-qty" type="number" min={form.type === "ADJUSTED" ? 0 : 1} className="form-control" value={form.quantity} onChange={set("quantity")} required />
                        </div>
                        <div className="sm-wide">
                            <label className="form-label" htmlFor="sm-reason">Motif (facultatif)</label>
                            <input id="sm-reason" className="form-control" value={form.reason} onChange={set("reason")} maxLength={500} placeholder="Ex : livraison fournisseur n° 1245" />
                        </div>
                    </div>
                    {preview !== null && (
                        <p className={`sm-preview ${preview < 0 ? "bad" : ""}`}>
                            <FaBalanceScale className="me-2" />
                            Stock de « {selected.name} » : {selected.quantity ?? 0} → <strong>{preview}</strong>
                            {preview < 0 && " (impossible : stock insuffisant)"}
                        </p>
                    )}
                    <button className="btn btn-success" disabled={saving || (preview !== null && preview < 0)}>
                        {saving && <span className="spinner-border spinner-border-sm me-2" />}Enregistrer
                    </button>
                </form>
            )}

            {lowStock.length > 0 && (
                <section className="adm-card adm-card-pad">
                    <h2 className="h5 mb-3">À réapprovisionner</h2>
                    <div className="sm-low">
                        {lowStock.slice(0, 8).map(p => (
                            <button key={p.id} className={`sm-low-item ${Number(p.quantity) === 0 ? "zero" : ""}`} onClick={() => startFor(p)}>
                                <span>{p.name}</span>
                                <b>{Number(p.quantity) === 0 ? "Rupture" : `${p.quantity} restant${p.quantity > 1 ? "s" : ""}`}</b>
                                {waitingFor(p.id) > 0 && (
                                    <em><FaBell /> {waitingFor(p.id)} client{waitingFor(p.id) > 1 ? "s" : ""} en attente</em>
                                )}
                                <small>+ Entrée</small>
                            </button>
                        ))}
                    </div>
                </section>
            )}

            <div className="adm-toolbar">
                <label className="adm-search">
                    <FaSearch />
                    <input value={filters.q} onChange={e => setFilters(f => ({ ...f, q: e.target.value }))} placeholder="Produit, motif, admin…" aria-label="Rechercher" />
                </label>
                <div className="d-flex gap-2 flex-wrap">
                    <select className="form-select" value={filters.product} onChange={e => setFilters(f => ({ ...f, product: e.target.value }))} aria-label="Produit">
                        <option value="">Tous les produits</option>
                        {products.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                    </select>
                    <select className="form-select" value={filters.type} onChange={e => setFilters(f => ({ ...f, type: e.target.value }))} aria-label="Type">
                        <option value="">Tous les types</option>
                        {Object.entries(TYPES).map(([k, t]) => <option key={k} value={k}>{t.short}</option>)}
                    </select>
                </div>
            </div>

            <div className="table-responsive">
                <table className="table align-middle">
                    <thead>
                        <tr>
                            <th>Date</th>
                            <th>Produit</th>
                            <th>Type</th>
                            <th className="text-end">Quantité</th>
                            <th className="text-end">Stock après</th>
                            <th>Motif</th>
                            <th>Par</th>
                            <th />
                        </tr>
                    </thead>
                    <tbody>
                        {movements === null && <tr><td colSpan="8" className="text-center text-muted py-4">Chargement…</td></tr>}
                        {movements !== null && list.length === 0 && (
                            <tr><td colSpan="8" className="text-center text-muted py-4">
                                {movements.length === 0 ? "Aucun mouvement pour l'instant. Ajoutez une réception ou un inventaire." : "Aucun mouvement ne correspond aux filtres."}
                            </td></tr>
                        )}
                        {list.map(m => (
                            <tr key={m.id}>
                                <td className="text-nowrap small">{formatDate(m.movementDate)}</td>
                                <td><strong>{m.productName}</strong>{m.productReference && <small className="d-block text-muted">{m.productReference}</small>}</td>
                                <td><span className={`sm-badge ${TYPES[m.type]?.cls || ""}`}>{TYPES[m.type]?.short || m.type}</span></td>
                                <td className={`text-end fw-bold ${m.quantity >= 0 ? "text-success" : "text-danger"}`}>{m.quantity > 0 ? `+${m.quantity}` : m.quantity}</td>
                                <td className="text-end">{m.stockAfter}</td>
                                <td className="small">{m.reason || <span className="text-muted">—</span>}</td>
                                <td className="small">{m.adminName || <span className="text-muted">Système</span>}</td>
                                <td className="text-end">
                                    <button className="btn btn-sm btn-outline-danger" onClick={() => remove(m)} aria-label="Supprimer la ligne"><FaTrash /></button>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
}

export default StockMovement;
