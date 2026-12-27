import { useEffect, useState } from "react";
import { toast } from "react-toastify";
import { FaPlus, FaTicketAlt, FaTrash } from "react-icons/fa";
import api from "../../api/axios";
import { apiErrorMessage, formatDate, formatDT } from "../../utils/orders";
import "./Coupons.css";

const EMPTY = { code: "", type: "PERCENT", value: 10, minSubtotal: 0, maxUses: 0, startsAt: "", endsAt: "", active: true, description: "" };

// <input type="datetime-local"> <-> LocalDateTime
const toInput = (v) => (v ? String(v).slice(0, 16) : "");
const fromInput = (v) => (v ? `${v}:00` : null);

const statusOf = (c) => {
    const now = new Date();
    if (!c.active) return { label: "Désactivé", cls: "off" };
    if (c.endsAt && new Date(c.endsAt) < now) return { label: "Expiré", cls: "off" };
    if (c.startsAt && new Date(c.startsAt) > now) return { label: "Programmé", cls: "soon" };
    if (c.maxUses > 0 && c.usedCount >= c.maxUses) return { label: "Épuisé", cls: "off" };
    return { label: "Actif", cls: "on" };
};

function Coupons() {

    const [coupons, setCoupons] = useState([]);
    const [form, setForm] = useState(null);
    const [saving, setSaving] = useState(false);

    const load = () => api.get("/coupons").then(r => setCoupons(Array.isArray(r.data) ? r.data : [])).catch(() => toast.error("Impossible de charger les codes promo"));

    useEffect(() => {
        let alive = true;
        api.get("/coupons").then(r => { if (alive) setCoupons(Array.isArray(r.data) ? r.data : []); })
            .catch(() => toast.error("Impossible de charger les codes promo"));
        return () => { alive = false; };
    }, []);

    const set = (k) => (e) => setForm(f => ({ ...f, [k]: e.target.type === "checkbox" ? e.target.checked : e.target.value }));

    const save = async (e) => {
        e.preventDefault();
        setSaving(true);
        try {
            const body = {
                ...form,
                code: form.code.trim().toUpperCase(),
                value: Number(form.value),
                minSubtotal: Number(form.minSubtotal || 0),
                maxUses: Number(form.maxUses || 0),
                startsAt: fromInput(form.startsAt),
                endsAt: fromInput(form.endsAt)
            };
            if (form.id) await api.put(`/coupons/${form.id}`, body);
            else await api.post("/coupons", body);
            toast.success(form.id ? "Code promo modifié" : "Code promo créé");
            setForm(null);
            load();
        } catch (err) {
            toast.error(apiErrorMessage(err, "Enregistrement impossible"));
        } finally {
            setSaving(false);
        }
    };

    const remove = async (c) => {
        if (!window.confirm(`Supprimer le code ${c.code} ?`)) return;
        try {
            await api.delete(`/coupons/${c.id}`);
            toast.success("Code supprimé");
            load();
        } catch (err) {
            toast.error(apiErrorMessage(err, "Suppression impossible"));
        }
    };

    return (
        <div className="adm">
            <div className="adm-head">
                <div>
                    <h1>Codes promo</h1>
                    <p>Le client saisit le code au moment de commander ; la remise est calculée par le serveur.</p>
                </div>
                <button className="btn btn-success" onClick={() => setForm({ ...EMPTY })}>
                    <FaPlus className="me-2" /> Nouveau code
                </button>
            </div>

            <div className="table-responsive">
                <table className="table align-middle">
                    <thead>
                        <tr>
                            <th>Code</th>
                            <th>Remise</th>
                            <th>Conditions</th>
                            <th>Validité</th>
                            <th className="text-center">Utilisations</th>
                            <th>Statut</th>
                            <th />
                        </tr>
                    </thead>
                    <tbody>
                        {coupons.length === 0 && (
                            <tr><td colSpan="7" className="text-center text-muted py-5">
                                <FaTicketAlt className="d-block mx-auto mb-2 fs-3" />
                                Aucun code promo. Créez-en un pour une fête (Aïd, Ramadan…) ou pour vos clients fidèles.
                            </td></tr>
                        )}
                        {coupons.map(c => {
                            const st = statusOf(c);
                            return (
                                <tr key={c.id}>
                                    <td>
                                        <span className="cp-code">{c.code}</span>
                                        {c.description && <small className="d-block text-muted">{c.description}</small>}
                                    </td>
                                    <td className="fw-semibold">{c.type === "FIXED" ? `-${formatDT(c.value)}` : `-${c.value} %`}</td>
                                    <td className="small">{c.minSubtotal > 0 ? `Dès ${formatDT(c.minSubtotal)}` : "Sans minimum"}</td>
                                    <td className="small">
                                        {c.startsAt ? `Du ${formatDate(c.startsAt, false)}` : "Dès maintenant"}
                                        <br />
                                        {c.endsAt ? `au ${formatDate(c.endsAt, false)}` : "sans fin"}
                                    </td>
                                    <td className="text-center">{c.usedCount}{c.maxUses > 0 ? ` / ${c.maxUses}` : ""}</td>
                                    <td><span className={`cp-status ${st.cls}`}>{st.label}</span></td>
                                    <td className="text-end text-nowrap">
                                        <button className="btn btn-sm btn-outline-success me-2"
                                            onClick={() => setForm({ ...c, startsAt: toInput(c.startsAt), endsAt: toInput(c.endsAt), description: c.description || "" })}>
                                            Modifier
                                        </button>
                                        <button className="btn btn-sm btn-outline-danger" onClick={() => remove(c)} aria-label={`Supprimer ${c.code}`}>
                                            <FaTrash />
                                        </button>
                                    </td>
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
            </div>

            {form && (
                <div className="modal d-block" onClick={() => setForm(null)}>
                    <div className="modal-dialog modal-dialog-centered" onClick={e => e.stopPropagation()}>
                        <form className="modal-content" onSubmit={save}>
                            <div className="modal-header">
                                <h5 className="modal-title">{form.id ? `Modifier ${form.code}` : "Nouveau code promo"}</h5>
                                <button type="button" className="btn-close" onClick={() => setForm(null)} aria-label="Fermer" />
                            </div>
                            <div className="modal-body cp-form">
                                <div>
                                    <label className="form-label" htmlFor="cp-code">Code</label>
                                    <input id="cp-code" className="form-control text-uppercase" value={form.code} onChange={set("code")} placeholder="AID2026" required maxLength={40} />
                                </div>
                                <div className="cp-row">
                                    <div>
                                        <label className="form-label" htmlFor="cp-type">Type</label>
                                        <select id="cp-type" className="form-select" value={form.type} onChange={set("type")}>
                                            <option value="PERCENT">Pourcentage</option>
                                            <option value="FIXED">Montant fixe (DT)</option>
                                        </select>
                                    </div>
                                    <div>
                                        <label className="form-label" htmlFor="cp-value">{form.type === "FIXED" ? "Montant (DT)" : "Remise (%)"}</label>
                                        <input id="cp-value" type="number" step="0.001" min="0" className="form-control" value={form.value} onChange={set("value")} required />
                                    </div>
                                </div>
                                <div className="cp-row">
                                    <div>
                                        <label className="form-label" htmlFor="cp-min">Achat minimum (DT)</label>
                                        <input id="cp-min" type="number" step="0.001" min="0" className="form-control" value={form.minSubtotal} onChange={set("minSubtotal")} />
                                    </div>
                                    <div>
                                        <label className="form-label" htmlFor="cp-max">Utilisations max (0 = illimité)</label>
                                        <input id="cp-max" type="number" min="0" className="form-control" value={form.maxUses} onChange={set("maxUses")} />
                                    </div>
                                </div>
                                <div className="cp-row">
                                    <div>
                                        <label className="form-label" htmlFor="cp-start">Début</label>
                                        <input id="cp-start" type="datetime-local" className="form-control" value={form.startsAt} onChange={set("startsAt")} />
                                    </div>
                                    <div>
                                        <label className="form-label" htmlFor="cp-end">Fin</label>
                                        <input id="cp-end" type="datetime-local" className="form-control" value={form.endsAt} onChange={set("endsAt")} />
                                    </div>
                                </div>
                                <div>
                                    <label className="form-label" htmlFor="cp-desc">Note (interne)</label>
                                    <input id="cp-desc" className="form-control" value={form.description} onChange={set("description")} maxLength={200} placeholder="Ex : offre Aïd pour les clients fidèles" />
                                </div>
                                <div className="form-check form-switch">
                                    <input id="cp-active" type="checkbox" className="form-check-input" checked={form.active} onChange={set("active")} />
                                    <label htmlFor="cp-active" className="form-check-label">Code actif</label>
                                </div>
                            </div>
                            <div className="modal-footer">
                                <button type="button" className="btn btn-secondary" onClick={() => setForm(null)}>Annuler</button>
                                <button className="btn btn-success" disabled={saving}>
                                    {saving && <span className="spinner-border spinner-border-sm me-2" />}
                                    Enregistrer
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}

export default Coupons;
