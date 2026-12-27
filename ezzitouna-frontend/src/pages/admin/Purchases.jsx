import { useEffect, useMemo, useState } from "react";
import { toast } from "react-toastify";
import {
    FaBoxOpen, FaCheck, FaEdit, FaEnvelope, FaFilePdf, FaMagic, FaPaperPlane,
    FaPhone, FaPlus, FaSearch, FaTimes, FaTrash, FaTruckLoading
} from "react-icons/fa";
import api from "../../api/axios";
import { apiErrorMessage, formatDate, formatDT } from "../../utils/orders";
import "./Purchases.css";

const STATUS = {
    BROUILLON: { label: "Brouillon", cls: "draft" },
    ENVOYE: { label: "Envoyé", cls: "sent" },
    RECU: { label: "Reçu", cls: "done" },
    ANNULE: { label: "Annulé", cls: "cancel" }
};

const STOCK_STATUS = {
    RUPTURE: "Rupture", CRITIQUE: "Critique", ATTENTION: "À surveiller", OK: "OK", DORMANT: "Dormant"
};

const TABS = [
    { key: "orders", label: "Bons d'achat" },
    { key: "suggestions", label: "À commander" },
    { key: "suppliers", label: "Fournisseurs" }
];

const EMPTY_SUPPLIER = { name: "", contactName: "", phone: "", email: "", address: "", leadTimeDays: "", notes: "", active: true };
const emptyLine = () => ({ key: Math.random().toString(36).slice(2), productId: "", quantity: "", unitCost: "" });

const toDateInput = (d) => (d ? String(d).slice(0, 10) : "");

/** Fournisseurs, bons d'achat et réapprovisionnement proposé par l'IA. */
function Purchases() {

    const [tab, setTab] = useState("orders");
    const [orders, setOrders] = useState(null);
    const [suppliers, setSuppliers] = useState([]);
    const [products, setProducts] = useState([]);
    const [suggest, setSuggest] = useState(null);

    const [statusFilter, setStatusFilter] = useState("ALL");
    const [query, setQuery] = useState("");

    const [detailId, setDetailId] = useState(null);
    const [receiving, setReceiving] = useState(null); // { lineId: qty }
    const [editor, setEditor] = useState(null);
    const [supplierForm, setSupplierForm] = useState(null);
    const [picked, setPicked] = useState({}); // suggestions : { productId: qty }
    const [busy, setBusy] = useState(false);

    const fetchAll = () => Promise.all([
        api.get("/admin/purchases"),
        api.get("/admin/suppliers"),
        api.get("/products"),
        api.get("/admin/purchases/suggestions")
    ]);

    const apply = ([o, s, p, g]) => {
        setOrders(Array.isArray(o.data) ? o.data : []);
        setSuppliers(Array.isArray(s.data) ? s.data : []);
        setProducts(Array.isArray(p.data) ? p.data : []);
        setSuggest(g.data || { rows: [] });
    };

    useEffect(() => {
        let alive = true;
        fetchAll()
            .then(res => { if (alive) apply(res); })
            .catch(err => {
                if (!alive) return;
                setOrders([]);
                setSuggest({ rows: [] });
                toast.error(apiErrorMessage(err, "Impossible de charger les achats"));
            });
        return () => { alive = false; };
    }, []);

    const reload = () => fetchAll().then(apply).catch(() => { /* les données restent affichées */ });

    const list = useMemo(() => orders || [], [orders]);
    const detail = list.find(o => o.id === detailId) || null;
    const activeSuppliers = suppliers.filter(s => s.active);

    const visible = useMemo(() => {
        const q = query.trim().toLowerCase();
        return list.filter(o =>
            (statusFilter === "ALL" || (statusFilter === "LATE" ? o.late : o.status === statusFilter))
            && (!q || [o.reference, o.supplierName, ...o.lines.map(l => l.productName)].some(v => String(v || "").toLowerCase().includes(q)))
        );
    }, [list, statusFilter, query]);

    const counts = useMemo(() => {
        const c = { ALL: list.length, BROUILLON: 0, ENVOYE: 0, RECU: 0, ANNULE: 0, LATE: 0 };
        list.forEach(o => { c[o.status]++; if (o.late) c.LATE++; });
        return c;
    }, [list]);

    const [monthStart] = useState(() => { const d = new Date(); d.setDate(1); d.setHours(0, 0, 0, 0); return d.getTime(); });
    const receivedThisMonth = list
        .filter(o => o.status === "RECU" && new Date(o.receivedAt).getTime() >= monthStart)
        .reduce((s, o) => s + Number(o.receivedTotal || 0), 0);
    const incomingUnits = list.filter(o => o.status === "ENVOYE").reduce((s, o) => s + o.units, 0);

    // ------------------------------------------------------------------
    // Actions sur un bon
    // ------------------------------------------------------------------

    const act = async (fn, success) => {
        setBusy(true);
        try {
            await fn();
            if (success) toast.success(success);
            await reload();
            return true;
        } catch (err) {
            toast.error(apiErrorMessage(err, "Action impossible"));
            return false;
        } finally {
            setBusy(false);
        }
    };

    const markSent = (po) => act(() => api.post(`/admin/purchases/${po.id}/send`), `${po.reference} marqué comme envoyé`);

    const cancel = (po) => {
        if (!window.confirm(`Annuler le bon ${po.reference} ?`)) return;
        act(() => api.post(`/admin/purchases/${po.id}/cancel`), "Bon annulé");
    };

    const remove = async (po) => {
        if (!window.confirm(`Supprimer définitivement le bon ${po.reference} ?`)) return;
        if (await act(() => api.delete(`/admin/purchases/${po.id}`), "Bon supprimé")) setDetailId(null);
    };

    const startReceive = (po) => {
        setReceiving(Object.fromEntries(po.lines.map(l => [l.id, String(l.quantity)])));
    };

    const confirmReceive = async (po) => {
        const lines = po.lines.map(l => ({ id: l.id, receivedQuantity: Number(receiving[l.id] || 0) }));
        if (lines.some(l => isNaN(l.receivedQuantity) || l.receivedQuantity < 0)) {
            toast.error("Quantité reçue invalide.");
            return;
        }
        const units = lines.reduce((s, l) => s + l.receivedQuantity, 0);
        if (await act(() => api.post(`/admin/purchases/${po.id}/receive`, { lines }), `Réception enregistrée : +${units} unités au stock`)) {
            setReceiving(null);
        }
    };

    const downloadPdf = async (po) => {
        try {
            const { exportPurchaseOrderPdf } = await import("../../utils/pdf");
            await exportPurchaseOrderPdf(po);
        } catch {
            toast.error("Export PDF impossible (lancez « npm install » si jspdf manque).");
        }
    };

    const mailTo = (po) => {
        const body = [
            "Bonjour,",
            "",
            `Veuillez trouver ci-dessous notre bon d'achat ${po.reference} :`,
            "",
            ...po.lines.map(l => `- ${l.productName}${l.productReference ? ` (${l.productReference})` : ""} : ${l.quantity}`),
            "",
            po.expectedDate ? `Livraison souhaitée le ${formatDate(po.expectedDate, false)}.` : "",
            "Merci de nous confirmer la disponibilité et le délai.",
            "",
            "Cordialement,",
            "Ezzitouna Commercial"
        ].join("\n");
        return `mailto:${po.supplierEmail}?subject=${encodeURIComponent(`Bon d'achat ${po.reference}`)}&body=${encodeURIComponent(body)}`;
    };

    // ------------------------------------------------------------------
    // Éditeur de bon
    // ------------------------------------------------------------------

    const openNew = (prefill) => {
        setEditor(prefill || { supplierId: "", expectedDate: "", notes: "", lines: [emptyLine()] });
    };

    const openEdit = (po) => {
        setDetailId(null);
        setEditor({
            id: po.id,
            reference: po.reference,
            supplierId: String(po.supplierId),
            expectedDate: toDateInput(po.expectedDate),
            notes: po.notes || "",
            lines: po.lines.map(l => ({ key: String(l.id), productId: String(l.productId), quantity: String(l.quantity), unitCost: l.unitCost ?? "" }))
        });
    };

    const setLine = (key, field, value) => setEditor(e => ({
        ...e, lines: e.lines.map(l => (l.key === key ? { ...l, [field]: value } : l))
    }));

    const editorTotal = editor ? editor.lines.reduce((s, l) => s + (Number(l.quantity) || 0) * (Number(l.unitCost) || 0), 0) : 0;

    const saveEditor = async (e) => {
        e.preventDefault();
        const lines = editor.lines.filter(l => l.productId || l.quantity);
        if (!editor.supplierId) return toast.error("Choisissez un fournisseur.");
        if (!lines.length) return toast.error("Ajoutez au moins un produit.");
        if (lines.some(l => !l.productId || !(Number(l.quantity) >= 1))) return toast.error("Chaque ligne doit avoir un produit et une quantité.");
        const payload = {
            supplierId: Number(editor.supplierId),
            expectedDate: editor.expectedDate || null,
            notes: editor.notes,
            lines: lines.map(l => ({ productId: Number(l.productId), quantity: Number(l.quantity), unitCost: l.unitCost === "" ? null : Number(l.unitCost) }))
        };
        setBusy(true);
        try {
            const { data } = editor.id
                ? await api.put(`/admin/purchases/${editor.id}`, payload)
                : await api.post("/admin/purchases", payload);
            toast.success(editor.id ? "Bon modifié" : `Bon ${data.reference} créé`);
            setEditor(null);
            setTab("orders");
            await reload();
            setDetailId(data.id);
        } catch (err) {
            toast.error(apiErrorMessage(err, "Enregistrement impossible"));
        } finally {
            setBusy(false);
        }
    };

    // ------------------------------------------------------------------
    // Suggestions
    // ------------------------------------------------------------------

    const rows = suggest?.rows || [];
    const pickedIds = Object.keys(picked);

    const togglePick = (r) => setPicked(p => {
        const next = { ...p };
        if (next[r.productId] != null) delete next[r.productId];
        else next[r.productId] = String(r.suggestedQuantity);
        return next;
    });

    const createFromSuggestions = () => {
        const chosen = rows.filter(r => picked[r.productId] != null);
        // Fournisseur le plus fréquent parmi les derniers fournisseurs connus
        const tally = {};
        chosen.forEach(r => { if (r.lastSupplierId) tally[r.lastSupplierId] = (tally[r.lastSupplierId] || 0) + 1; });
        const best = Object.entries(tally).sort((a, b) => b[1] - a[1])[0]?.[0] || "";
        openNew({
            supplierId: best && activeSuppliers.some(s => String(s.id) === best) ? best : "",
            expectedDate: "",
            notes: "",
            lines: chosen.map(r => ({ key: String(r.productId), productId: String(r.productId), quantity: picked[r.productId], unitCost: r.lastUnitCost ?? "" }))
        });
        setPicked({});
    };

    // ------------------------------------------------------------------
    // Fournisseurs
    // ------------------------------------------------------------------

    const saveSupplier = async (e) => {
        e.preventDefault();
        if (!supplierForm.name.trim()) return toast.error("Le nom est obligatoire.");
        setBusy(true);
        try {
            const payload = { ...supplierForm, leadTimeDays: supplierForm.leadTimeDays === "" ? null : Number(supplierForm.leadTimeDays) };
            const { data } = supplierForm.id
                ? await api.put(`/admin/suppliers/${supplierForm.id}`, payload)
                : await api.post("/admin/suppliers", payload);
            toast.success(supplierForm.id ? "Fournisseur modifié" : "Fournisseur ajouté");
            setSupplierForm(null);
            await reload();
            // Création depuis l'éditeur de bon : on le sélectionne
            if (editor && !supplierForm.id) setEditor(ed => ({ ...ed, supplierId: String(data.id) }));
        } catch (err) {
            toast.error(apiErrorMessage(err, "Enregistrement impossible"));
        } finally {
            setBusy(false);
        }
    };

    const removeSupplier = (s) => {
        if (!window.confirm(`Supprimer le fournisseur ${s.name} ?`)) return;
        act(() => api.delete(`/admin/suppliers/${s.id}`), "Fournisseur supprimé");
    };

    // ------------------------------------------------------------------

    return (
        <div className="adm">

            <div className="adm-head">
                <div>
                    <h1>Achats</h1>
                    <p>Bons d'achat aux fournisseurs. À la réception, le stock augmente tout seul et l'historique du stock garde la référence du bon.</p>
                </div>
                <div className="adm-head-actions">
                    <button className="btn btn-outline-secondary" onClick={() => setSupplierForm({ ...EMPTY_SUPPLIER })}>
                        <FaPlus className="me-2" />Fournisseur
                    </button>
                    <button className="btn btn-success" onClick={() => openNew()} disabled={!activeSuppliers.length} title={activeSuppliers.length ? "" : "Ajoutez d'abord un fournisseur"}>
                        <FaPlus className="me-2" />Bon d'achat
                    </button>
                </div>
            </div>

            <div className="pu-kpis">
                <div><strong>{counts.ENVOYE}</strong><span>bons en attente de livraison</span><small>{incomingUnits} unités attendues</small></div>
                <div className={counts.LATE ? "warn" : ""}><strong>{counts.LATE}</strong><span>en retard</span><small>date prévue dépassée</small></div>
                <div><strong>{formatDT(receivedThisMonth)}</strong><span>reçus ce mois</span><small>montant HT des bons reçus</small></div>
                <button className="ai" onClick={() => setTab("suggestions")}>
                    <strong>{rows.length}</strong><span>produits à commander</span><small><FaMagic /> proposés par l'IA</small>
                </button>
            </div>

            <div className="adm-tabs pu-maintabs" role="tablist">
                {TABS.map(t => (
                    <button key={t.key} role="tab" aria-selected={tab === t.key} className={tab === t.key ? "active" : ""} onClick={() => setTab(t.key)}>
                        {t.label}
                        {t.key === "suggestions" && rows.length > 0 && <span>{rows.length}</span>}
                    </button>
                ))}
            </div>

            {/* ================= BONS ================= */}
            {tab === "orders" && (
                <>
                    <div className="adm-toolbar">
                        <div className="pu-filters">
                            {[["ALL", "Tous"], ["BROUILLON", "Brouillons"], ["ENVOYE", "Envoyés"], ["LATE", "En retard"], ["RECU", "Reçus"], ["ANNULE", "Annulés"]].map(([k, label]) => (
                                <button key={k} className={statusFilter === k ? "active" : ""} onClick={() => setStatusFilter(k)}>
                                    {label} <b>{counts[k]}</b>
                                </button>
                            ))}
                        </div>
                        <label className="adm-search">
                            <FaSearch />
                            <input value={query} onChange={e => setQuery(e.target.value)} placeholder="Référence, fournisseur, produit…" aria-label="Rechercher un bon" />
                        </label>
                    </div>

                    {orders === null ? (
                        <div className="ez-skeleton" style={{ height: 220 }} />
                    ) : visible.length === 0 ? (
                        <div className="adm-card adm-card-pad pu-empty">
                            <FaBoxOpen />
                            {list.length === 0 ? (
                                <>
                                    <h3>Aucun bon d'achat</h3>
                                    <p>{suppliers.length ? "Créez votre premier bon, ou partez des produits proposés par l'IA." : "Commencez par ajouter un fournisseur."}</p>
                                    {suppliers.length
                                        ? <button className="btn btn-success" onClick={() => setTab("suggestions")}><FaMagic className="me-2" />Voir les produits à commander</button>
                                        : <button className="btn btn-success" onClick={() => setSupplierForm({ ...EMPTY_SUPPLIER })}><FaPlus className="me-2" />Ajouter un fournisseur</button>}
                                </>
                            ) : <p className="mb-0">Aucun bon ne correspond à ce filtre.</p>}
                        </div>
                    ) : (
                        <div className="table-responsive">
                            <table className="table align-middle pu-table">
                                <thead>
                                    <tr>
                                        <th>Référence</th>
                                        <th>Fournisseur</th>
                                        <th>Produits</th>
                                        <th>Livraison prévue</th>
                                        <th className="text-end">Total HT</th>
                                        <th>Statut</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {visible.map(o => (
                                        <tr key={o.id} onClick={() => { setDetailId(o.id); setReceiving(null); }} tabIndex={0}
                                            onKeyDown={e => { if (e.key === "Enter") setDetailId(o.id); }}>
                                            <td><strong>{o.reference}</strong><small className="d-block text-muted">{formatDate(o.createdAt, false)}</small></td>
                                            <td>{o.supplierName}</td>
                                            <td className="small">
                                                {o.lines.slice(0, 2).map(l => `${l.productName} × ${l.quantity}`).join(", ")}
                                                {o.lines.length > 2 && <span className="text-muted"> et {o.lines.length - 2} autre{o.lines.length > 3 ? "s" : ""}</span>}
                                            </td>
                                            <td className="text-nowrap">
                                                {o.expectedDate ? formatDate(o.expectedDate, false) : <span className="text-muted">—</span>}
                                                {o.late && <span className="pu-late">En retard</span>}
                                            </td>
                                            <td className="text-end text-nowrap">{o.total ? formatDT(o.total) : <span className="text-muted">—</span>}</td>
                                            <td><span className={`pu-status ${STATUS[o.status]?.cls}`}>{STATUS[o.status]?.label || o.status}</span></td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </>
            )}

            {/* ================= SUGGESTIONS ================= */}
            {tab === "suggestions" && (
                <section className="adm-card adm-card-pad">
                    <div className="pu-sugg-head">
                        <div>
                            <h2><FaMagic className="me-2" />Produits à commander</h2>
                            <p>{suggest?.model}. Cochez des produits, ajustez les quantités, puis créez le bon en un clic.</p>
                        </div>
                        <button className="btn btn-success" disabled={!pickedIds.length || !activeSuppliers.length} onClick={createFromSuggestions}>
                            {pickedIds.length ? `Créer un bon (${pickedIds.length} produit${pickedIds.length > 1 ? "s" : ""})` : "Cochez des produits"}
                        </button>
                    </div>

                    {suggest === null ? <div className="ez-skeleton" style={{ height: 160 }} /> : rows.length === 0 ? (
                        <p className="text-muted mb-0">Rien à commander pour l'instant : le stock couvre les ventes prévues.</p>
                    ) : (
                        <div className="table-responsive">
                            <table className="table align-middle pu-sugg">
                                <thead>
                                    <tr>
                                        <th>
                                            <input type="checkbox" aria-label="Tout sélectionner"
                                                checked={pickedIds.length === rows.length}
                                                onChange={e => setPicked(e.target.checked ? Object.fromEntries(rows.map(r => [r.productId, String(r.suggestedQuantity)])) : {})} />
                                        </th>
                                        <th>Produit</th>
                                        <th>Pourquoi</th>
                                        <th className="text-end">Stock</th>
                                        <th>Dernier fournisseur</th>
                                        <th className="text-end">À commander</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {rows.map(r => {
                                        const on = picked[r.productId] != null;
                                        return (
                                            <tr key={r.productId} className={on ? "on" : ""}>
                                                <td><input type="checkbox" checked={on} onChange={() => togglePick(r)} aria-label={`Sélectionner ${r.productName}`} /></td>
                                                <td>
                                                    <strong>{r.productName}</strong>
                                                    <span className={`pu-stock ${String(r.status).toLowerCase()}`}>{STOCK_STATUS[r.status] || r.status}</span>
                                                </td>
                                                <td><div className="pu-reasons">{r.reasons.map(x => <span key={x}>{x}</span>)}</div></td>
                                                <td className="text-end">{r.stock}</td>
                                                <td className="small">
                                                    {r.lastSupplierName || <span className="text-muted">—</span>}
                                                    {r.lastUnitCost != null && <small className="d-block text-muted">{formatDT(r.lastUnitCost)} / unité</small>}
                                                </td>
                                                <td className="text-end">
                                                    {on ? (
                                                        <input type="number" min="1" className="form-control form-control-sm pu-qty" value={picked[r.productId]}
                                                            onChange={e => setPicked(p => ({ ...p, [r.productId]: e.target.value }))} aria-label={`Quantité pour ${r.productName}`} />
                                                    ) : <strong>{r.suggestedQuantity}</strong>}
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>
                    )}
                </section>
            )}

            {/* ================= FOURNISSEURS ================= */}
            {tab === "suppliers" && (
                suppliers.length === 0 ? (
                    <div className="adm-card adm-card-pad pu-empty">
                        <FaTruckLoading />
                        <h3>Aucun fournisseur</h3>
                        <p>Ajoutez vos fournisseurs pour leur préparer des bons d'achat.</p>
                        <button className="btn btn-success" onClick={() => setSupplierForm({ ...EMPTY_SUPPLIER })}><FaPlus className="me-2" />Ajouter un fournisseur</button>
                    </div>
                ) : (
                    <div className="pu-suppliers">
                        {suppliers.map(s => (
                            <article key={s.id} className={`adm-card pu-supplier ${s.active ? "" : "off"}`}>
                                <header>
                                    <h3>{s.name}</h3>
                                    {!s.active && <span className="pu-status cancel">Désactivé</span>}
                                </header>
                                {s.contactName && <p className="pu-contact">{s.contactName}</p>}
                                <ul>
                                    {s.phone && <li><FaPhone /><a href={`tel:${s.phone}`}>{s.phone}</a></li>}
                                    {s.email && <li><FaEnvelope /><a href={`mailto:${s.email}`}>{s.email}</a></li>}
                                    {s.leadTimeDays != null && <li><FaTruckLoading />Livre en {s.leadTimeDays} jour{s.leadTimeDays > 1 ? "s" : ""}</li>}
                                </ul>
                                <div className="pu-supplier-stats">
                                    <span><b>{s.orderCount}</b> bon{s.orderCount > 1 ? "s" : ""}</span>
                                    <span><b>{formatDT(s.totalSpent)}</b> reçus</span>
                                </div>
                                <footer>
                                    <button className="btn btn-sm btn-outline-secondary" onClick={() => setSupplierForm({ ...EMPTY_SUPPLIER, ...s, leadTimeDays: s.leadTimeDays ?? "" })}><FaEdit className="me-1" />Modifier</button>
                                    {s.active && <button className="btn btn-sm btn-outline-success" onClick={() => openNew({ supplierId: String(s.id), expectedDate: "", notes: "", lines: [emptyLine()] })}><FaPlus className="me-1" />Bon</button>}
                                    {s.orderCount === 0 && <button className="btn btn-sm btn-outline-danger ms-auto" onClick={() => removeSupplier(s)} aria-label={`Supprimer ${s.name}`}><FaTrash /></button>}
                                </footer>
                            </article>
                        ))}
                    </div>
                )
            )}

            {/* ================= DÉTAIL D'UN BON ================= */}
            {detail && (
                <div className="modal d-block pu-modal" onClick={() => { setDetailId(null); setReceiving(null); }}>
                    <div className="modal-dialog modal-dialog-centered modal-lg modal-dialog-scrollable" onClick={e => e.stopPropagation()}>
                        <div className="modal-content">
                            <div className="modal-header">
                                <div>
                                    <h5 className="modal-title">{detail.reference}</h5>
                                    <small className="text-muted">Créé le {formatDate(detail.createdAt)}{detail.createdBy ? ` par ${detail.createdBy}` : ""}</small>
                                </div>
                                <span className={`pu-status ${STATUS[detail.status]?.cls} ms-3`}>{STATUS[detail.status]?.label}</span>
                                <button className="btn-close ms-auto" onClick={() => { setDetailId(null); setReceiving(null); }} aria-label="Fermer" />
                            </div>
                            <div className="modal-body">
                                <div className="pu-detail-grid">
                                    <div>
                                        <h6>Fournisseur</h6>
                                        <p><strong>{detail.supplierName}</strong></p>
                                        {detail.supplierPhone && <p><a href={`tel:${detail.supplierPhone}`}>{detail.supplierPhone}</a></p>}
                                        {detail.supplierEmail && <p><a href={`mailto:${detail.supplierEmail}`}>{detail.supplierEmail}</a></p>}
                                    </div>
                                    <div>
                                        <h6>Livraison</h6>
                                        <p>{detail.expectedDate ? `Prévue le ${formatDate(detail.expectedDate, false)}` : "Date non précisée"}{detail.late && <span className="pu-late">En retard</span>}</p>
                                        {detail.sentAt && <p className="text-muted small">Envoyé le {formatDate(detail.sentAt)}</p>}
                                        {detail.receivedAt && <p className="text-muted small">Reçu le {formatDate(detail.receivedAt)}{detail.receivedBy ? ` par ${detail.receivedBy}` : ""}</p>}
                                    </div>
                                </div>

                                {receiving && (
                                    <p className="pu-receive-help">
                                        Indiquez ce qui est <strong>réellement arrivé</strong>. Chaque quantité sera ajoutée au stock avec la référence {detail.reference}.
                                    </p>
                                )}

                                <table className="table align-middle mb-2">
                                    <thead>
                                        <tr>
                                            <th>Produit</th>
                                            <th className="text-end">Commandé</th>
                                            {(receiving || detail.status === "RECU") && <th className="text-end">Reçu</th>}
                                            <th className="text-end">Prix HT</th>
                                            <th className="text-end">Total HT</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {detail.lines.map(l => (
                                            <tr key={l.id}>
                                                <td>
                                                    {l.productName}
                                                    <small className="d-block text-muted">{l.productReference ? `${l.productReference} · ` : ""}stock actuel {l.currentStock ?? 0}</small>
                                                </td>
                                                <td className="text-end">{l.quantity}</td>
                                                {receiving ? (
                                                    <td className="text-end">
                                                        <input type="number" min="0" className="form-control form-control-sm pu-qty" value={receiving[l.id]}
                                                            onChange={e => setReceiving(r => ({ ...r, [l.id]: e.target.value }))} aria-label={`Reçu pour ${l.productName}`} />
                                                    </td>
                                                ) : detail.status === "RECU" && (
                                                    <td className={`text-end ${l.receivedQuantity !== l.quantity ? "text-danger fw-bold" : ""}`}>{l.receivedQuantity}</td>
                                                )}
                                                <td className="text-end">{l.unitCost != null ? formatDT(l.unitCost) : "—"}</td>
                                                <td className="text-end">{l.lineTotal != null ? formatDT(l.lineTotal) : "—"}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                                <p className="pu-total">{detail.units} unités{detail.total ? <> · <strong>{formatDT(detail.total)} HT</strong></> : null}</p>
                                {detail.notes && <p className="pu-notes">{detail.notes}</p>}
                            </div>
                            <div className="modal-footer pu-actions">
                                {receiving ? (
                                    <>
                                        <button className="btn btn-outline-secondary" onClick={() => setReceiving(null)}>Retour</button>
                                        <button className="btn btn-success" disabled={busy} onClick={() => confirmReceive(detail)}>
                                            <FaCheck className="me-2" />Valider la réception (+{detail.lines.reduce((s, l) => s + (Number(receiving[l.id]) || 0), 0)} au stock)
                                        </button>
                                    </>
                                ) : (
                                    <>
                                        <button className="btn btn-outline-secondary" onClick={() => downloadPdf(detail)}><FaFilePdf className="me-2" />PDF</button>
                                        {detail.supplierEmail && detail.status !== "ANNULE" && detail.status !== "RECU" && (
                                            <a className="btn btn-outline-secondary" href={mailTo(detail)}><FaEnvelope className="me-2" />Email</a>
                                        )}
                                        {detail.status === "BROUILLON" && <button className="btn btn-outline-secondary" onClick={() => openEdit(detail)}><FaEdit className="me-2" />Modifier</button>}
                                        {(detail.status === "BROUILLON" || detail.status === "ANNULE") && (
                                            <button className="btn btn-outline-danger" disabled={busy} onClick={() => remove(detail)}><FaTrash className="me-2" />Supprimer</button>
                                        )}
                                        {(detail.status === "BROUILLON" || detail.status === "ENVOYE") && (
                                            <button className="btn btn-outline-danger" disabled={busy} onClick={() => cancel(detail)}><FaTimes className="me-2" />Annuler le bon</button>
                                        )}
                                        <span className="ms-auto" />
                                        {detail.status === "BROUILLON" && (
                                            <button className="btn btn-outline-success" disabled={busy} onClick={() => markSent(detail)}><FaPaperPlane className="me-2" />Marquer comme envoyé</button>
                                        )}
                                        {(detail.status === "BROUILLON" || detail.status === "ENVOYE") && (
                                            <button className="btn btn-success" onClick={() => startReceive(detail)}><FaTruckLoading className="me-2" />Réceptionner</button>
                                        )}
                                    </>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* ================= ÉDITEUR DE BON ================= */}
            {editor && (
                <div className="modal d-block pu-modal" onClick={() => setEditor(null)}>
                    <div className="modal-dialog modal-dialog-centered modal-lg modal-dialog-scrollable" onClick={e => e.stopPropagation()}>
                        <form className="modal-content" onSubmit={saveEditor}>
                            <div className="modal-header">
                                <h5 className="modal-title">{editor.id ? `Modifier ${editor.reference}` : "Nouveau bon d'achat"}</h5>
                                <button type="button" className="btn-close" onClick={() => setEditor(null)} aria-label="Fermer" />
                            </div>
                            <div className="modal-body">
                                <div className="pu-form-grid">
                                    <div>
                                        <label className="form-label" htmlFor="pu-supplier">Fournisseur</label>
                                        <div className="d-flex gap-2">
                                            <select id="pu-supplier" className="form-select" value={editor.supplierId} onChange={e => setEditor(ed => ({ ...ed, supplierId: e.target.value }))} required>
                                                <option value="">Choisir…</option>
                                                {activeSuppliers.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                                            </select>
                                            <button type="button" className="btn btn-outline-secondary" onClick={() => setSupplierForm({ ...EMPTY_SUPPLIER })} title="Nouveau fournisseur" aria-label="Nouveau fournisseur"><FaPlus /></button>
                                        </div>
                                    </div>
                                    <div>
                                        <label className="form-label" htmlFor="pu-date">Livraison souhaitée</label>
                                        <input id="pu-date" type="date" className="form-control" value={editor.expectedDate} onChange={e => setEditor(ed => ({ ...ed, expectedDate: e.target.value }))} />
                                        <small className="text-muted">Vide : calculée avec le délai du fournisseur.</small>
                                    </div>
                                </div>

                                <h6 className="mt-4">Produits</h6>
                                <div className="pu-lines">
                                    <div className="pu-line pu-line-head" aria-hidden="true">
                                        <span>Produit</span><span>Quantité</span><span>Prix HT unitaire</span><span />
                                    </div>
                                    {editor.lines.map(l => {
                                        const p = products.find(x => String(x.id) === String(l.productId));
                                        return (
                                            <div className="pu-line" key={l.key}>
                                                <select className="form-select" value={l.productId} onChange={e => setLine(l.key, "productId", e.target.value)} aria-label="Produit">
                                                    <option value="">Choisir un produit…</option>
                                                    {products.map(x => <option key={x.id} value={x.id}>{x.name} · stock {x.quantity ?? 0}</option>)}
                                                </select>
                                                <input type="number" min="1" className="form-control" value={l.quantity} onChange={e => setLine(l.key, "quantity", e.target.value)} aria-label="Quantité" placeholder="Qté" />
                                                <input type="number" min="0" step="0.001" className="form-control" value={l.unitCost} onChange={e => setLine(l.key, "unitCost", e.target.value)} aria-label="Prix d'achat unitaire" placeholder="facultatif" title={p?.price ? `Prix de vente : ${Number(p.price).toFixed(3)} DT` : undefined} />
                                                <button type="button" className="btn btn-outline-danger" onClick={() => setEditor(ed => ({ ...ed, lines: ed.lines.length > 1 ? ed.lines.filter(x => x.key !== l.key) : [emptyLine()] }))} aria-label="Retirer la ligne"><FaTrash /></button>
                                            </div>
                                        );
                                    })}
                                </div>
                                <button type="button" className="btn btn-sm btn-outline-success mt-2" onClick={() => setEditor(ed => ({ ...ed, lines: [...ed.lines, emptyLine()] }))}>
                                    <FaPlus className="me-1" />Ajouter un produit
                                </button>

                                <label className="form-label d-block mt-4" htmlFor="pu-notes">Remarques pour le fournisseur</label>
                                <textarea id="pu-notes" className="form-control" rows="2" maxLength={1000} value={editor.notes} onChange={e => setEditor(ed => ({ ...ed, notes: e.target.value }))} />
                            </div>
                            <div className="modal-footer">
                                {editorTotal > 0 && <span className="me-auto pu-total mb-0">Total HT : <strong>{formatDT(editorTotal)}</strong></span>}
                                <button type="button" className="btn btn-outline-secondary" onClick={() => setEditor(null)}>Annuler</button>
                                <button className="btn btn-success" disabled={busy}>{busy && <span className="spinner-border spinner-border-sm me-2" />}Enregistrer le brouillon</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* ================= FORMULAIRE FOURNISSEUR ================= */}
            {supplierForm && (
                <div className="modal d-block pu-modal pu-modal-top" onClick={() => setSupplierForm(null)}>
                    <div className="modal-dialog modal-dialog-centered" onClick={e => e.stopPropagation()}>
                        <form className="modal-content" onSubmit={saveSupplier}>
                            <div className="modal-header">
                                <h5 className="modal-title">{supplierForm.id ? `Modifier ${supplierForm.name}` : "Nouveau fournisseur"}</h5>
                                <button type="button" className="btn-close" onClick={() => setSupplierForm(null)} aria-label="Fermer" />
                            </div>
                            <div className="modal-body pu-form-grid">
                                {[
                                    ["name", "Nom", "text", true],
                                    ["contactName", "Personne à contacter", "text"],
                                    ["phone", "Téléphone", "tel"],
                                    ["email", "Email", "email"],
                                    ["address", "Adresse", "text"],
                                    ["leadTimeDays", "Délai de livraison (jours)", "number"]
                                ].map(([k, label, type, required]) => (
                                    <div key={k} className={k === "address" ? "pu-wide" : ""}>
                                        <label className="form-label" htmlFor={`sf-${k}`}>{label}</label>
                                        <input id={`sf-${k}`} type={type} className="form-control" required={required} min={type === "number" ? 0 : undefined} max={type === "number" ? 180 : undefined}
                                            value={supplierForm[k] ?? ""} onChange={e => setSupplierForm(f => ({ ...f, [k]: e.target.value }))} />
                                    </div>
                                ))}
                                <div className="pu-wide">
                                    <label className="form-label" htmlFor="sf-notes">Notes</label>
                                    <textarea id="sf-notes" className="form-control" rows="2" value={supplierForm.notes ?? ""} onChange={e => setSupplierForm(f => ({ ...f, notes: e.target.value }))} />
                                </div>
                                {supplierForm.id && (
                                    <label className="form-check pu-wide">
                                        <input type="checkbox" className="form-check-input" checked={supplierForm.active} onChange={e => setSupplierForm(f => ({ ...f, active: e.target.checked }))} />
                                        <span className="form-check-label">Actif (proposé dans les nouveaux bons)</span>
                                    </label>
                                )}
                            </div>
                            <div className="modal-footer">
                                <button type="button" className="btn btn-outline-secondary" onClick={() => setSupplierForm(null)}>Annuler</button>
                                <button className="btn btn-success" disabled={busy}>Enregistrer</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}

export default Purchases;
