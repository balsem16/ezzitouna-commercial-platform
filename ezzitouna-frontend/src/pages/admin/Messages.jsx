import { useEffect, useMemo, useState } from "react";
import { toast } from "react-toastify";
import {
    FaEnvelope,
    FaEnvelopeOpen,
    FaPaperPlane,
    FaPhoneAlt,
    FaSearch,
    FaTrash,
    FaWhatsapp
} from "react-icons/fa";
import api from "../../api/axios";
import useCustomization from "../../hooks/useCustomization";
import { shippingLabel, shippingSettings } from "../../utils/shipping";
import { formatDate } from "../../utils/orders";
import "./Messages.css";

const FILTERS = [
    { key: "all", label: "Tous" },
    { key: "unread", label: "Non lus" },
    { key: "read", label: "Traités" }
];

const waLink = (phone, text) => {
    const d = String(phone || "").replace(/\D/g, "");
    if (d.length < 8) return null;
    const base = `https://wa.me/${d.length === 8 ? "216" + d : d}`;
    return text ? `${base}?text=${encodeURIComponent(text)}` : base;
};

// Réponses rapides : un clic remplit la zone de réponse
const TEMPLATES = [
    {
        label: "Produit disponible",
        text: "Le produit est bien disponible. Vous pouvez commander directement sur notre site : la livraison prend 24 à 72 h et le paiement se fait à la réception."
    },
    {
        label: "Commande en gros",
        text: "Merci pour votre intérêt. Pour les quantités professionnelles, nous proposons des prix adaptés. Pouvez-vous nous préciser les produits, les quantités et votre ville ? Nous vous enverrons une offre."
    },
    {
        label: "Livraison",
        text: "Nous livrons dans les 24 gouvernorats. Frais de livraison : {FEE}. Délai : {DELAY} selon votre ville."
    },
    {
        label: "Suivi de commande",
        text: "Vous pouvez suivre votre commande sur notre site, page « Suivi », avec votre référence et votre numéro de téléphone. Nous vérifions aussi de notre côté et revenons vers vous."
    }
];

const MAIL_STATUS = {
    ENVOI: { label: "Envoi en cours…", cls: "sending" },
    ENVOYE: { label: "Email envoyé", cls: "ok" },
    ECHEC: { label: "Échec de l'envoi", cls: "fail" },
    NON_CONFIGURE: { label: "Enregistrée, email non envoyé", cls: "fail" }
};

// Statuts déjà annoncés (pour ne pas répéter les toasts)
const sentNotified = new Set();

function Messages() {

    const customization = useCustomization();

    const [messages, setMessages] = useState([]);
    const [loading, setLoading] = useState(true);
    const [filter, setFilter] = useState("all");
    const [query, setQuery] = useState("");
    const [selectedId, setSelectedId] = useState(null);
    const [draft, setDraft] = useState("");
    const [sending, setSending] = useState(false);
    const [mail, setMail] = useState({ configured: true });

    useEffect(() => {
        let alive = true;
        api.get("/contact")
            .then(({ data }) => { if (alive) setMessages(Array.isArray(data) ? data : []); })
            .catch(() => toast.error("Impossible de charger les messages"))
            .finally(() => { if (alive) setLoading(false); });
        api.get("/contact/mail-status").then(r => { if (alive) setMail(r.data || {}); }).catch(() => {});
        return () => { alive = false; };
    }, []);

    // Tant qu'un email part, on rafraîchit son statut toutes les 3 s
    const pending = messages.some(m => m.mailStatus === "ENVOI");
    useEffect(() => {
        if (!pending) return;
        const t = setInterval(() => {
            api.get("/contact").then(({ data }) => {
                if (!Array.isArray(data)) return;
                setMessages(data);
                data.filter(m => m.mailStatus === "ENVOYE").forEach(m => {
                    if (sentNotified.has(m.id)) return;
                    sentNotified.add(m.id);
                    toast.success(`Réponse envoyée à ${m.email}`);
                });
                data.filter(m => m.mailStatus === "ECHEC").forEach(m => {
                    if (sentNotified.has(m.id)) return;
                    sentNotified.add(m.id);
                    toast.error(m.mailError || "L'email n'a pas pu partir.");
                });
            }).catch(() => {});
        }, 3000);
        return () => clearInterval(t);
    }, [pending]);

    const visible = useMemo(() => {
        const q = query.trim().toLowerCase();
        return messages.filter(m =>
            (filter === "all" || (filter === "unread" ? !m.read : m.read)) &&
            (!q || [m.name, m.email, m.phone, m.subject, m.message].some(v => String(v || "").toLowerCase().includes(q)))
        );
    }, [messages, filter, query]);

    const selected = messages.find(m => m.id === selectedId) || null;
    const unread = messages.filter(m => !m.read).length;

    const setRead = async (m, read) => {
        try {
            const { data } = await api.put(`/contact/${m.id}/read`, { read });
            setMessages(list => list.map(x => x.id === m.id ? data : x));
            window.dispatchEvent(new Event("ez:counters"));
        } catch {
            toast.error("Mise à jour impossible");
        }
    };

    const open = (m) => {
        setSelectedId(m.id);
        setDraft("");
        if (!m.read) setRead(m, true);
    };

    const sendReply = async () => {
        if (!selected || draft.trim().length < 2) return;
        setSending(true);
        try {
            const { data } = await api.post(`/contact/${selected.id}/reply`, { message: draft.trim() });
            sentNotified.delete(data.id);
            setMessages(list => list.map(x => x.id === data.id ? data : x));
            setDraft("");
            window.dispatchEvent(new Event("ez:counters"));
            if (data.mailStatus === "NON_CONFIGURE") {
                toast.warning("Réponse enregistrée, mais l'email n'est pas configuré sur le serveur.");
            } else {
                toast.info("Réponse en cours d'envoi…");
            }
        } catch (err) {
            toast.error(err.response?.data?.message || "Envoi impossible");
        } finally {
            setSending(false);
        }
    };

    const greeting = selected ? `Bonjour ${selected.name},\n\n` : "";

    const remove = async (m) => {
        if (!window.confirm(`Supprimer le message de ${m.name} ?`)) return;
        try {
            await api.delete(`/contact/${m.id}`);
            setMessages(list => list.filter(x => x.id !== m.id));
            window.dispatchEvent(new Event("ez:counters"));
            if (selectedId === m.id) setSelectedId(null);
            toast.success("Message supprimé");
        } catch {
            toast.error("Suppression impossible");
        }
    };

    return (
        <div className="adm">

            <div className="adm-head">
                <div>
                    <h1>Messages</h1>
                    <p>
                        Les questions envoyées depuis le formulaire de contact du site.
                        {unread > 0 && <> <strong>{unread}</strong> à traiter.</>}
                    </p>
                </div>
            </div>

            <div className="adm-toolbar">
                <div className="adm-tabs" role="tablist">
                    {FILTERS.map(f => (
                        <button
                            key={f.key}
                            role="tab"
                            aria-selected={filter === f.key}
                            className={filter === f.key ? "active" : ""}
                            onClick={() => setFilter(f.key)}
                        >
                            {f.label}
                            {f.key === "unread" && unread > 0 && <span>{unread}</span>}
                        </button>
                    ))}
                </div>
                <label className="adm-search">
                    <FaSearch />
                    <input
                        value={query}
                        onChange={e => setQuery(e.target.value)}
                        placeholder="Nom, email, téléphone, texte…"
                        aria-label="Rechercher un message"
                    />
                </label>
            </div>

            <div className="msg-layout">

                <ul className="msg-list adm-card">
                    {loading && <li className="msg-empty">Chargement…</li>}
                    {!loading && visible.length === 0 && (
                        <li className="msg-empty">
                            {messages.length === 0
                                ? "Aucun message pour l'instant. Ils arrivent ici dès qu'un client utilise le formulaire de contact."
                                : "Aucun message ne correspond à ce filtre."}
                        </li>
                    )}
                    {visible.map(m => (
                        <li key={m.id}>
                            <button
                                className={`msg-row ${m.read ? "" : "unread"} ${selectedId === m.id ? "active" : ""}`}
                                onClick={() => open(m)}
                            >
                                <span className="msg-avatar">{(m.name || "?").charAt(0).toUpperCase()}</span>
                                <span className="msg-row-text">
                                    <span className="msg-row-top">
                                        <strong>{m.name}</strong>
                                        <small>{formatDate(m.createdAt)}</small>
                                    </span>
                                    <span className="msg-subject">{m.subject || "Question"}</span>
                                    <span className="msg-preview">{m.message}</span>
                                </span>
                            </button>
                        </li>
                    ))}
                </ul>

                <section className="msg-view adm-card" aria-live="polite">
                    {!selected ? (
                        <div className="msg-placeholder">
                            <FaEnvelopeOpen />
                            <p>Choisissez un message pour le lire et répondre.</p>
                        </div>
                    ) : (
                        <>
                            <header className="msg-view-head">
                                <div>
                                    <h2>{selected.subject || "Question"}</h2>
                                    <p>
                                        <strong>{selected.name}</strong> · {formatDate(selected.createdAt)}
                                        {selected.read && selected.handledBy && <> · traité par {selected.handledBy}</>}
                                    </p>
                                </div>
                                <div className="msg-view-tools">
                                    <button
                                        className="btn btn-sm btn-outline-success"
                                        onClick={() => setRead(selected, !selected.read)}
                                    >
                                        {selected.read ? <><FaEnvelope className="me-1" /> Marquer non lu</> : <><FaEnvelopeOpen className="me-1" /> Marquer traité</>}
                                    </button>
                                    <button className="btn btn-sm btn-outline-danger" onClick={() => remove(selected)} aria-label="Supprimer">
                                        <FaTrash />
                                    </button>
                                </div>
                            </header>

                            <p className="msg-body">{selected.message}</p>

                            {selected.reply && (
                                <div className="msg-reply-done">
                                    <div className="msg-reply-head">
                                        <strong>Votre réponse</strong>
                                        <span>{selected.repliedBy} · {formatDate(selected.repliedAt)}</span>
                                        {MAIL_STATUS[selected.mailStatus] && (
                                            <span className={`msg-mail ${MAIL_STATUS[selected.mailStatus].cls}`}>
                                                {MAIL_STATUS[selected.mailStatus].label}
                                            </span>
                                        )}
                                    </div>
                                    <p>{selected.reply}</p>
                                    {selected.mailStatus === "ECHEC" && selected.mailError && (
                                        <small className="text-danger">{selected.mailError}</small>
                                    )}
                                </div>
                            )}

                            {selected.email ? (
                                <div className="msg-compose">
                                    <label className="form-label" htmlFor="msg-reply">
                                        {selected.reply ? "Envoyer une autre réponse" : "Répondre"} à <strong>{selected.email}</strong>
                                    </label>

                                    {!mail.configured && (
                                        <div className="alert alert-warning py-2 small">
                                            L'envoi d'emails n'est pas encore configuré sur le serveur : la réponse sera
                                            enregistrée mais n'arrivera pas au client. Voir <code>CHANGEMENTS_COMMANDES.md</code>, section « Email ».
                                        </div>
                                    )}

                                    <div className="msg-templates">
                                        {TEMPLATES.map(t => (
                                            <button key={t.label} type="button" onClick={() => setDraft(greeting + t.text.replace("{FEE}", shippingLabel(customization)).replace("{DELAY}", shippingSettings(customization).delay))}>
                                                {t.label}
                                            </button>
                                        ))}
                                    </div>

                                    <textarea
                                        id="msg-reply"
                                        className="form-control"
                                        rows={5}
                                        maxLength={3000}
                                        value={draft}
                                        onChange={e => setDraft(e.target.value)}
                                        onKeyDown={e => { if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) sendReply(); }}
                                        placeholder={`Bonjour ${selected.name}, …`}
                                    />

                                    <div className="msg-compose-foot">
                                        <small className="text-muted">Ctrl + Entrée pour envoyer · signée avec votre nom</small>
                                        <button className="btn btn-success" onClick={sendReply} disabled={sending || draft.trim().length < 2}>
                                            {sending ? <span className="spinner-border spinner-border-sm me-2" /> : <FaPaperPlane className="me-2" />}
                                            Envoyer la réponse
                                        </button>
                                    </div>
                                </div>
                            ) : (
                                <p className="msg-noemail">Ce client n'a pas laissé d'email : répondez par téléphone ou WhatsApp.</p>
                            )}

                            <div className="msg-actions">
                                {selected.phone && (
                                    <a className="btn btn-outline-success" href={`tel:${selected.phone.replace(/\s/g, "")}`}>
                                        <FaPhoneAlt className="me-2" /> {selected.phone}
                                    </a>
                                )}
                                {waLink(selected.phone) && (
                                    <a
                                        className="btn btn-outline-success"
                                        href={waLink(selected.phone, draft.trim() || undefined)}
                                        target="_blank"
                                        rel="noreferrer"
                                        title={draft.trim() ? "Ouvre WhatsApp avec votre réponse déjà écrite" : "Ouvrir WhatsApp"}
                                    >
                                        <FaWhatsapp className="me-2" /> {draft.trim() ? "Envoyer sur WhatsApp" : "WhatsApp"}
                                    </a>
                                )}
                            </div>
                        </>
                    )}
                </section>
            </div>
        </div>
    );
}

export default Messages;
