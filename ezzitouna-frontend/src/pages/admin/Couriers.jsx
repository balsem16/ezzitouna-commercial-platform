import { useEffect, useState } from "react";
import { toast } from "react-toastify";
import { FaCopy, FaMotorcycle, FaPlus, FaSyncAlt, FaTrash, FaWhatsapp } from "react-icons/fa";
import api from "../../api/axios";
import { apiErrorMessage } from "../../utils/orders";
import "./Couriers.css";

const EMPTY = { name: "", phone: "", zone: "", active: true };

const linkOf = (c) => `${window.location.origin}/livreur/${c.token}`;

const waShare = (c) => {
    const d = String(c.phone || "").replace(/\D/g, "");
    if (d.length < 8) return null;
    const text = `Bonjour ${c.name}, voici votre lien Ezzitouna pour voir vos livraisons et les confirmer : ${linkOf(c)}`;
    return `https://wa.me/${d.length === 8 ? "216" + d : d}?text=${encodeURIComponent(text)}`;
};

function Couriers() {

    const [couriers, setCouriers] = useState([]);
    const [form, setForm] = useState(null);

    const load = () => api.get("/couriers").then(r => setCouriers(Array.isArray(r.data) ? r.data : [])).catch(() => toast.error("Impossible de charger les livreurs"));

    useEffect(() => {
        let alive = true;
        api.get("/couriers").then(r => { if (alive) setCouriers(Array.isArray(r.data) ? r.data : []); })
            .catch(() => toast.error("Impossible de charger les livreurs"));
        return () => { alive = false; };
    }, []);

    const set = (k) => (e) => setForm(f => ({ ...f, [k]: e.target.type === "checkbox" ? e.target.checked : e.target.value }));

    const save = async (e) => {
        e.preventDefault();
        try {
            if (form.id) await api.put(`/couriers/${form.id}`, form);
            else await api.post("/couriers", form);
            toast.success(form.id ? "Livreur modifié" : "Livreur ajouté");
            setForm(null);
            load();
        } catch (err) {
            toast.error(apiErrorMessage(err, "Enregistrement impossible"));
        }
    };

    const copy = async (c) => {
        try {
            await navigator.clipboard.writeText(linkOf(c));
            toast.success("Lien copié");
        } catch {
            window.prompt("Copiez le lien :", linkOf(c));
        }
    };

    const newLink = async (c) => {
        if (!window.confirm(`Créer un nouveau lien pour ${c.name} ? L'ancien lien ne marchera plus.`)) return;
        try {
            await api.post(`/couriers/${c.id}/new-link`);
            toast.success("Nouveau lien créé");
            load();
        } catch (err) {
            toast.error(apiErrorMessage(err, "Action impossible"));
        }
    };

    const remove = async (c) => {
        if (!window.confirm(`Supprimer ${c.name} ?`)) return;
        try {
            await api.delete(`/couriers/${c.id}`);
            toast.success("Livreur supprimé");
            load();
        } catch (err) {
            toast.error(apiErrorMessage(err, "Suppression impossible"));
        }
    };

    return (
        <div className="adm">
            <div className="adm-head">
                <div>
                    <h1>Livreurs</h1>
                    <p>
                        Chaque livreur reçoit un lien personnel (sans mot de passe) : il y voit ses livraisons,
                        appelle le client et confirme « Livrée » sur place. Affectez les commandes depuis la page Commandes.
                    </p>
                </div>
                <button className="btn btn-success" onClick={() => setForm({ ...EMPTY })}>
                    <FaPlus className="me-2" /> Ajouter un livreur
                </button>
            </div>

            {couriers.length === 0 ? (
                <div className="adm-card adm-card-pad text-center text-muted">
                    <FaMotorcycle className="fs-2 mb-2" />
                    <p className="mb-0">Aucun livreur pour l'instant.</p>
                </div>
            ) : (
                <div className="cr-grid">
                    {couriers.map(c => (
                        <article key={c.id} className={`adm-card cr-card ${c.active ? "" : "off"}`}>
                            <header>
                                <span className="cr-avatar"><FaMotorcycle /></span>
                                <div>
                                    <h2>{c.name}</h2>
                                    <small>{[c.phone, c.zone].filter(Boolean).join(" · ") || "—"}</small>
                                </div>
                                {!c.active && <span className="cr-off">Désactivé</span>}
                            </header>
                            <dl className="cr-stats">
                                <div><dt>{c.activeDeliveries}</dt><dd>en cours</dd></div>
                                <div><dt>{c.delivered}</dt><dd>livrées</dd></div>
                            </dl>
                            <div className="cr-link">
                                <code title={linkOf(c)}>{linkOf(c)}</code>
                                <button onClick={() => copy(c)} aria-label="Copier le lien"><FaCopy /></button>
                            </div>
                            <div className="cr-actions">
                                {waShare(c) && (
                                    <a className="btn btn-sm btn-outline-success" href={waShare(c)} target="_blank" rel="noreferrer">
                                        <FaWhatsapp className="me-1" /> Envoyer le lien
                                    </a>
                                )}
                                <button className="btn btn-sm btn-outline-secondary" onClick={() => newLink(c)} title="L'ancien lien ne marchera plus">
                                    <FaSyncAlt className="me-1" /> Nouveau lien
                                </button>
                                <button className="btn btn-sm btn-outline-success" onClick={() => setForm({ ...c, phone: c.phone || "", zone: c.zone || "" })}>Modifier</button>
                                <button className="btn btn-sm btn-outline-danger" onClick={() => remove(c)} aria-label={`Supprimer ${c.name}`}><FaTrash /></button>
                            </div>
                        </article>
                    ))}
                </div>
            )}

            {form && (
                <div className="modal d-block" onClick={() => setForm(null)}>
                    <div className="modal-dialog modal-dialog-centered" onClick={e => e.stopPropagation()}>
                        <form className="modal-content" onSubmit={save}>
                            <div className="modal-header">
                                <h5 className="modal-title">{form.id ? `Modifier ${form.name}` : "Nouveau livreur"}</h5>
                                <button type="button" className="btn-close" onClick={() => setForm(null)} aria-label="Fermer" />
                            </div>
                            <div className="modal-body d-grid gap-3">
                                <div>
                                    <label className="form-label" htmlFor="cr-name">Nom</label>
                                    <input id="cr-name" className="form-control" value={form.name} onChange={set("name")} required maxLength={120} />
                                </div>
                                <div>
                                    <label className="form-label" htmlFor="cr-phone">Téléphone</label>
                                    <input id="cr-phone" className="form-control" value={form.phone} onChange={set("phone")} placeholder="98 123 456" />
                                </div>
                                <div>
                                    <label className="form-label" htmlFor="cr-zone">Zone</label>
                                    <input id="cr-zone" className="form-control" value={form.zone} onChange={set("zone")} placeholder="Bizerte, Grand Tunis…" maxLength={120} />
                                </div>
                                <div className="form-check form-switch">
                                    <input id="cr-active" type="checkbox" className="form-check-input" checked={form.active} onChange={set("active")} />
                                    <label htmlFor="cr-active" className="form-check-label">Actif (un livreur désactivé ne peut plus ouvrir son lien)</label>
                                </div>
                            </div>
                            <div className="modal-footer">
                                <button type="button" className="btn btn-secondary" onClick={() => setForm(null)}>Annuler</button>
                                <button className="btn btn-success">Enregistrer</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}

export default Couriers;
