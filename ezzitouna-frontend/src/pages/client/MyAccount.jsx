import { useEffect, useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import { FaBoxOpen, FaFilePdf, FaRedo, FaSignOutAlt, FaUser } from "react-icons/fa";
import clientApi from "../../api/clientApi";
import { useCart } from "../../context/CartContext";
import CustomerAuth, { useCustomer } from "../../services/CustomerAuth";
import { apiErrorMessage, formatDate, formatDT, productImageUrl, statusLabel } from "../../utils/orders";
import { exportOrderPdf } from "../../utils/pdf";
import "./Account.css";

const STEPS = ["EN_ATTENTE", "EN_PREPARATION", "EXPEDIEE", "LIVREE"];

/** /compte : commandes et profil du client connecté. */
function MyAccount() {

    const customer = useCustomer();
    const navigate = useNavigate();
    const { addToCart } = useCart();
    const [tab, setTab] = useState("orders");
    const [orders, setOrders] = useState(null);
    const [profile, setProfile] = useState(null);
    const [pw, setPw] = useState({ currentPassword: "", newPassword: "" });

    useEffect(() => {
        if (!customer) return;
        let alive = true;
        clientApi.get("/customer/orders").then(r => { if (alive) setOrders(r.data || []); }).catch(() => { if (alive) setOrders([]); });
        clientApi.get("/customer/me").then(r => { if (alive) setProfile(r.data); }).catch(() => {});
        return () => { alive = false; };
    }, [customer]);

    if (!customer) return <Navigate to="/compte/connexion" replace />;

    const reorder = (o) => {
        let n = 0;
        o.items.forEach(i => {
            if (!i.productId) return;
            addToCart({ id: i.productId, name: i.productName, image: i.image, price: i.unitPrice, quantity: 999 }, i.quantity);
            n++;
        });
        if (n) {
            toast.success("Produits ajoutés au panier (prix et stock vérifiés au moment de commander)");
            navigate("/cart");
        }
    };

    const cancel = async (o) => {
        const reason = window.prompt(`Pourquoi annuler ${o.reference} ?`, "J'ai changé d'avis");
        if (reason === null) return;
        try {
            await clientApi.post(`/customer/orders/${o.reference}/cancel`, { reason });
            toast.success("Commande annulée");
            const r = await clientApi.get("/customer/orders");
            setOrders(r.data || []);
        } catch (err) {
            toast.error(apiErrorMessage(err, "Annulation impossible"));
        }
    };

    const saveProfile = async (e) => {
        e.preventDefault();
        try {
            const { data } = await clientApi.put("/customer/me", profile);
            CustomerAuth.save(null, data);
            setProfile(data);
            toast.success("Profil enregistré");
        } catch (err) {
            toast.error(apiErrorMessage(err, "Enregistrement impossible"));
        }
    };

    const savePassword = async (e) => {
        e.preventDefault();
        try {
            await clientApi.put("/customer/password", pw);
            setPw({ currentPassword: "", newPassword: "" });
            toast.success("Mot de passe modifié");
        } catch (err) {
            toast.error(apiErrorMessage(err, "Modification impossible"));
        }
    };

    const logout = () => {
        CustomerAuth.logout();
        navigate("/home");
    };

    const set = (k) => (e) => setProfile(p => ({ ...p, [k]: e.target.value }));

    return (
        <div className="ez-page acct">
            <header className="acct-head">
                <div>
                    <p className="acct-hello" lang="ar">مرحبا</p>
                    <h1>Bonjour {customer.prenom}</h1>
                </div>
                <button className="btn btn-outline-secondary" onClick={logout}><FaSignOutAlt className="me-2" />Se déconnecter</button>
            </header>

            <div className="adm-tabs mb-4" role="tablist">
                <button role="tab" aria-selected={tab === "orders"} className={tab === "orders" ? "active" : ""} onClick={() => setTab("orders")}>
                    <FaBoxOpen /> Mes commandes {orders?.length ? <span>{orders.length}</span> : null}
                </button>
                <button role="tab" aria-selected={tab === "profile"} className={tab === "profile" ? "active" : ""} onClick={() => setTab("profile")}>
                    <FaUser /> Mon profil
                </button>
            </div>

            {tab === "orders" && (
                <section className="acct-orders">
                    {orders === null && <div className="ez-skeleton" style={{ height: 180 }} />}
                    {orders?.length === 0 && (
                        <div className="acct-empty">
                            <p>Pas encore de commande avec ce compte.</p>
                            <Link to="/collection" className="btn btn-success">Découvrir la collection</Link>
                        </div>
                    )}
                    {orders?.map(o => {
                        const step = STEPS.indexOf(o.status);
                        return (
                            <article key={o.id} className="acct-order">
                                <header>
                                    <div>
                                        <strong>{o.reference}</strong>
                                        <small>{formatDate(o.dateCommande)}</small>
                                    </div>
                                    <span className={`status-badge ${o.status}`}>{statusLabel(o.status)}</span>
                                    <span className="acct-total">{formatDT(o.total)}</span>
                                </header>

                                {o.status !== "ANNULEE" && (
                                    <ol className="acct-steps" aria-label="Avancement">
                                        {STEPS.map((s, i) => <li key={s} className={i <= step ? "done" : ""}>{statusLabel(s)}</li>)}
                                    </ol>
                                )}
                                {o.status === "ANNULEE" && o.cancellationReason && <p className="text-muted small mb-2">{o.cancellationReason}</p>}

                                <ul className="acct-items">
                                    {o.items.map((i, k) => (
                                        <li key={k}>
                                            <img src={productImageUrl(i.image)} alt="" />
                                            <span>{i.quantity} × {i.productName}</span>
                                            <b>{formatDT(i.lineTotal)}</b>
                                        </li>
                                    ))}
                                </ul>

                                <div className="acct-actions">
                                    <button className="btn btn-sm btn-success" onClick={() => reorder(o)}><FaRedo className="me-1" /> Recommander</button>
                                    <button className="btn btn-sm btn-outline-success" onClick={() => exportOrderPdf(o)}><FaFilePdf className="me-1" /> Bon PDF</button>
                                    {o.status === "EN_ATTENTE" && (
                                        <button className="btn btn-sm btn-outline-danger" onClick={() => cancel(o)}>Annuler</button>
                                    )}
                                </div>
                            </article>
                        );
                    })}
                </section>
            )}

            {tab === "profile" && profile && (
                <div className="acct-profile">
                    <form className="adm-card adm-card-pad acct-form" onSubmit={saveProfile}>
                        <h2>Coordonnées</h2>
                        <p className="text-muted small">Utilisées pour remplir automatiquement vos prochaines commandes.</p>
                        <div className="acct-row">
                            <div><label className="form-label" htmlFor="p-prenom">Prénom</label><input id="p-prenom" className="form-control" value={profile.prenom || ""} onChange={set("prenom")} required /></div>
                            <div><label className="form-label" htmlFor="p-nom">Nom</label><input id="p-nom" className="form-control" value={profile.nom || ""} onChange={set("nom")} required /></div>
                        </div>
                        <div><label className="form-label" htmlFor="p-tel">Téléphone</label><input id="p-tel" className="form-control" value={profile.telephone || ""} onChange={set("telephone")} required /></div>
                        <div><label className="form-label" htmlFor="p-email">Email</label><input id="p-email" className="form-control" value={profile.email || ""} disabled /></div>
                        <div><label className="form-label" htmlFor="p-ville">Gouvernorat</label><input id="p-ville" className="form-control" value={profile.ville || ""} onChange={set("ville")} /></div>
                        <div><label className="form-label" htmlFor="p-adr">Adresse de livraison</label><textarea id="p-adr" className="form-control" rows={2} value={profile.adresseLivraison || ""} onChange={set("adresseLivraison")} /></div>
                        <button className="btn btn-success">Enregistrer</button>
                    </form>

                    <form className="adm-card adm-card-pad acct-form" onSubmit={savePassword}>
                        <h2>Mot de passe</h2>
                        <div><label className="form-label" htmlFor="p-cur">Mot de passe actuel</label><input id="p-cur" type="password" className="form-control" value={pw.currentPassword} onChange={e => setPw(v => ({ ...v, currentPassword: e.target.value }))} required autoComplete="current-password" /></div>
                        <div><label className="form-label" htmlFor="p-new">Nouveau mot de passe</label><input id="p-new" type="password" className="form-control" value={pw.newPassword} onChange={e => setPw(v => ({ ...v, newPassword: e.target.value }))} required autoComplete="new-password" /><small className="text-muted">8 caractères minimum, lettres et chiffres.</small></div>
                        <button className="btn btn-outline-success">Changer le mot de passe</button>
                    </form>
                </div>
            )}
        </div>
    );
}

export default MyAccount;
