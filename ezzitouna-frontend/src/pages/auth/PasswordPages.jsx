import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { FaCheckCircle } from "react-icons/fa";
import api from "../../api/axios";
import Brand, { OliveLeaf } from "../../components/Brand";
import { apiErrorMessage } from "../../utils/orders";
import "./Login.css";

function Shell({ title, sub, children }) {
    return (
        <div className="login">
            <div className="login-art" aria-hidden="true">
                <div className="login-arch"><OliveLeaf size={150} /></div>
                <p className="login-quote" lang="ar">الزيتونة</p>
            </div>
            <div className="login-panel">
                <div className="login-box">
                    <Brand />
                    <h1>{title}</h1>
                    <p className="login-sub">{sub}</p>
                    {children}
                    <Link to="/login" className="login-back">Retour à la connexion</Link>
                </div>
            </div>
        </div>
    );
}

/** /forgot-password : demande du lien par email */
export function ForgotPassword() {

    const [email, setEmail] = useState("");
    const [sent, setSent] = useState("");
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    const submit = async (e) => {
        e.preventDefault();
        setLoading(true);
        setError("");
        try {
            const { data } = await api.post("/auth/forgot", { email: email.trim() });
            setSent(data?.message || "Si un compte existe, un lien vient d'être envoyé.");
        } catch (err) {
            setError(apiErrorMessage(err, "Demande impossible pour le moment."));
        } finally {
            setLoading(false);
        }
    };

    return (
        <Shell title="Mot de passe oublié" sub="Indiquez l'email de votre compte administrateur : vous recevrez un lien valable 30 minutes.">
            {sent ? (
                <div className="alert alert-success"><FaCheckCircle className="me-2" />{sent}</div>
            ) : (
                <form onSubmit={submit}>
                    {error && <div className="alert alert-danger" role="alert">{error}</div>}
                    <label className="form-label" htmlFor="fp-email">Email</label>
                    <input id="fp-email" type="email" className="form-control mb-4" value={email} onChange={e => setEmail(e.target.value)} required autoFocus autoComplete="username" />
                    <button className="btn btn-success w-100 login-submit" disabled={loading}>
                        {loading ? "Envoi…" : "Recevoir le lien"}
                    </button>
                </form>
            )}
        </Shell>
    );
}

/** /reset-password?token=... : choix du nouveau mot de passe */
export function ResetPassword() {

    const [params] = useSearchParams();
    const token = params.get("token") || "";
    const [password, setPassword] = useState("");
    const [confirm, setConfirm] = useState("");
    const [done, setDone] = useState(false);
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    const submit = async (e) => {
        e.preventDefault();
        if (password.length < 8 || !/[a-z]/i.test(password) || !/\d/.test(password)) {
            setError("8 caractères minimum, avec des lettres et des chiffres.");
            return;
        }
        if (password !== confirm) {
            setError("Les deux mots de passe ne sont pas identiques.");
            return;
        }
        setLoading(true);
        setError("");
        try {
            await api.post("/auth/reset", { token, password });
            setDone(true);
        } catch (err) {
            setError(apiErrorMessage(err, "Lien invalide ou expiré."));
        } finally {
            setLoading(false);
        }
    };

    if (!token) {
        return (
            <Shell title="Lien incomplet" sub="Ouvrez le lien reçu par email, ou refaites une demande.">
                <Link to="/forgot-password" className="btn btn-success w-100">Refaire une demande</Link>
            </Shell>
        );
    }

    return (
        <Shell title="Nouveau mot de passe" sub="Choisissez un mot de passe que vous n'utilisez nulle part ailleurs.">
            {done ? (
                <>
                    <div className="alert alert-success"><FaCheckCircle className="me-2" />Mot de passe modifié.</div>
                    <Link to="/login" className="btn btn-success w-100">Se connecter</Link>
                </>
            ) : (
                <form onSubmit={submit}>
                    {error && <div className="alert alert-danger" role="alert">{error}</div>}
                    <label className="form-label" htmlFor="rp-pass">Nouveau mot de passe</label>
                    <input id="rp-pass" type="password" className="form-control mb-3" value={password} onChange={e => setPassword(e.target.value)} required autoComplete="new-password" autoFocus />
                    <label className="form-label" htmlFor="rp-conf">Confirmer</label>
                    <input id="rp-conf" type="password" className="form-control mb-4" value={confirm} onChange={e => setConfirm(e.target.value)} required autoComplete="new-password" />
                    <button className="btn btn-success w-100 login-submit" disabled={loading}>
                        {loading ? "Enregistrement…" : "Enregistrer"}
                    </button>
                </form>
            )}
        </Shell>
    );
}
