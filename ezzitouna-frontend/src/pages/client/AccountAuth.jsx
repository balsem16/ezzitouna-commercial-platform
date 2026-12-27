import { useState } from "react";
import { Link, Navigate, useNavigate, useSearchParams } from "react-router-dom";
import { FaBoxOpen, FaHeart, FaRedo } from "react-icons/fa";
import clientApi from "../../api/clientApi";
import CustomerAuth from "../../services/CustomerAuth";
import { apiErrorMessage } from "../../utils/orders";
import "./Account.css";

/** /compte/connexion : connexion ou création de compte client. */
function AccountAuth() {

    const navigate = useNavigate();
    const [params] = useSearchParams();
    const next = params.get("next") || "/compte";
    const [mode, setMode] = useState(params.get("mode") === "inscription" ? "register" : "login");
    const [form, setForm] = useState({ prenom: "", nom: "", email: "", telephone: "", password: "" });
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    if (CustomerAuth.getToken()) return <Navigate to={next} replace />;

    const set = (k) => (e) => { setForm(f => ({ ...f, [k]: e.target.value })); setError(""); };

    const submit = async (e) => {
        e.preventDefault();
        setLoading(true);
        setError("");
        try {
            const { data } = mode === "login"
                ? await clientApi.post("/customer/auth/login", { email: form.email.trim(), password: form.password })
                : await clientApi.post("/customer/auth/register", { ...form, email: form.email.trim() });
            CustomerAuth.save(data.token, data.customer);
            navigate(next, { replace: true });
        } catch (err) {
            setError(apiErrorMessage(err, "Action impossible pour le moment."));
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="acct-auth">
            <section className="acct-auth-card">
                <div className="adm-tabs acct-tabs" role="tablist">
                    <button role="tab" aria-selected={mode === "login"} className={mode === "login" ? "active" : ""} onClick={() => setMode("login")}>Connexion</button>
                    <button role="tab" aria-selected={mode === "register"} className={mode === "register" ? "active" : ""} onClick={() => setMode("register")}>Créer un compte</button>
                </div>

                <h1>{mode === "login" ? "Bon retour parmi nous" : "Votre compte Ezzitouna"}</h1>

                {params.get("expired") && <div className="alert alert-warning">Votre session a expiré, reconnectez-vous.</div>}
                {error && <div className="alert alert-danger" role="alert">{error}</div>}

                <form onSubmit={submit} className="acct-form">
                    {mode === "register" && (
                        <div className="acct-row">
                            <div>
                                <label className="form-label" htmlFor="ac-prenom">Prénom</label>
                                <input id="ac-prenom" className="form-control" value={form.prenom} onChange={set("prenom")} required autoComplete="given-name" />
                            </div>
                            <div>
                                <label className="form-label" htmlFor="ac-nom">Nom</label>
                                <input id="ac-nom" className="form-control" value={form.nom} onChange={set("nom")} required autoComplete="family-name" />
                            </div>
                        </div>
                    )}
                    <div>
                        <label className="form-label" htmlFor="ac-email">Email</label>
                        <input id="ac-email" type="email" className="form-control" value={form.email} onChange={set("email")} required autoComplete="email" />
                    </div>
                    {mode === "register" && (
                        <div>
                            <label className="form-label" htmlFor="ac-tel">Téléphone</label>
                            <input id="ac-tel" type="tel" className="form-control" value={form.telephone} onChange={set("telephone")} required placeholder="98 123 456" autoComplete="tel" />
                        </div>
                    )}
                    <div>
                        <label className="form-label" htmlFor="ac-pass">Mot de passe</label>
                        <input id="ac-pass" type="password" className="form-control" value={form.password} onChange={set("password")} required
                            autoComplete={mode === "login" ? "current-password" : "new-password"} />
                        {mode === "register" && <small className="text-muted">8 caractères minimum, avec des lettres et des chiffres.</small>}
                    </div>
                    <button className="btn btn-success btn-lg" disabled={loading}>
                        {loading && <span className="spinner-border spinner-border-sm me-2" />}
                        {mode === "login" ? "Se connecter" : "Créer mon compte"}
                    </button>
                </form>

                {mode === "login" && (
                    <p className="acct-help">Mot de passe oublié ? <Link to="/contact">Écrivez-nous</Link>, nous vous aidons.</p>
                )}
            </section>

            <aside className="acct-why">
                <h2>Pourquoi un compte ?</h2>
                <ul>
                    <li><FaBoxOpen /> Toutes vos commandes et leur suivi au même endroit</li>
                    <li><FaRedo /> Recommander en un clic</li>
                    <li><FaHeart /> Vos coordonnées remplies automatiquement</li>
                </ul>
                <p>Le compte reste facultatif : vous pouvez toujours commander sans compte.</p>
            </aside>
        </div>
    );
}

export default AccountAuth;
