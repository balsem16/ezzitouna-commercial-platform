import { useEffect, useState } from "react";
import { toast } from "react-toastify";
import { FaEye, FaEyeSlash, FaKey, FaUserShield } from "react-icons/fa";
import api from "../../api/axios";
import "./Account.css";

const strength = (pw) => {
    let s = 0;
    if (pw.length >= 8) s++;
    if (pw.length >= 12) s++;
    if (/[a-z]/i.test(pw) && /\d/.test(pw)) s++;
    if (/[^a-z0-9]/i.test(pw)) s++;
    if (/[a-z]/.test(pw) && /[A-Z]/.test(pw)) s++;
    return Math.min(s, 4);
};

const LEVELS = ["Trop faible", "Faible", "Correct", "Bon", "Excellent"];

function Account() {

    const [me, setMe] = useState(null);
    const [form, setForm] = useState({ currentPassword: "", newPassword: "", confirm: "" });
    const [show, setShow] = useState(false);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");

    useEffect(() => {
        api.get("/account/me").then(r => setMe(r.data)).catch(() => {});
    }, []);

    const set = (k) => (e) => { setForm(f => ({ ...f, [k]: e.target.value })); setError(""); };

    const score = strength(form.newPassword);

    const submit = async (e) => {
        e.preventDefault();
        if (form.newPassword.length < 8 || !/[a-z]/i.test(form.newPassword) || !/\d/.test(form.newPassword)) {
            setError("Le nouveau mot de passe doit faire au moins 8 caractères, avec des lettres et des chiffres.");
            return;
        }
        if (form.newPassword !== form.confirm) {
            setError("Les deux nouveaux mots de passe ne sont pas identiques.");
            return;
        }
        setSaving(true);
        try {
            await api.put("/account/password", {
                currentPassword: form.currentPassword,
                newPassword: form.newPassword
            });
            toast.success("Mot de passe modifié");
            setForm({ currentPassword: "", newPassword: "", confirm: "" });
        } catch (err) {
            setError(err.response?.data?.message || "Modification impossible.");
        } finally {
            setSaving(false);
        }
    };

    const type = show ? "text" : "password";

    return (
        <div className="adm">

            <div className="adm-head">
                <div>
                    <h1>Mon compte</h1>
                    <p>Vos informations de connexion et la sécurité de votre accès.</p>
                </div>
            </div>

            <div className="acc-grid">

                <section className="adm-card adm-card-pad acc-id">
                    <div className="acc-avatar">{(me?.username || me?.email || "?").charAt(0).toUpperCase()}</div>
                    <h2>{me?.username || "…"}</h2>
                    <p>{me?.email}</p>
                    <span className="acc-role">
                        <FaUserShield className="me-2" />
                        {me?.role === "SUPER_ADMIN" ? "Super administrateur" : "Administrateur"}
                    </span>
                </section>

                <section className="adm-card adm-card-pad">
                    <h2><FaKey className="me-2" />Changer le mot de passe</h2>

                    <form className="acc-form" onSubmit={submit} noValidate>

                        <div>
                            <label className="form-label" htmlFor="acc-cur">Mot de passe actuel</label>
                            <input id="acc-cur" type={type} className="form-control" value={form.currentPassword} onChange={set("currentPassword")} autoComplete="current-password" required />
                        </div>

                        <div>
                            <label className="form-label" htmlFor="acc-new">Nouveau mot de passe</label>
                            <div className="input-group">
                                <input id="acc-new" type={type} className="form-control" value={form.newPassword} onChange={set("newPassword")} autoComplete="new-password" required />
                                <button type="button" className="btn btn-outline-success" onClick={() => setShow(s => !s)} aria-label={show ? "Masquer" : "Afficher"}>
                                    {show ? <FaEyeSlash /> : <FaEye />}
                                </button>
                            </div>
                            {form.newPassword && (
                                <div className="acc-meter" aria-live="polite">
                                    <div className="acc-bars">
                                        {[0, 1, 2, 3].map(i => <span key={i} className={i < score ? `on s${score}` : ""} />)}
                                    </div>
                                    <small>{LEVELS[score]}</small>
                                </div>
                            )}
                            <small className="text-muted">8 caractères minimum, avec des lettres et des chiffres. Un symbole le rend plus solide.</small>
                        </div>

                        <div>
                            <label className="form-label" htmlFor="acc-conf">Confirmer le nouveau mot de passe</label>
                            <input id="acc-conf" type={type} className="form-control" value={form.confirm} onChange={set("confirm")} autoComplete="new-password" required />
                        </div>

                        {error && <div className="alert alert-danger mb-0">{error}</div>}

                        <button className="btn btn-success" disabled={saving || !form.currentPassword}>
                            {saving && <span className="spinner-border spinner-border-sm me-2" />}
                            Enregistrer le mot de passe
                        </button>
                    </form>
                </section>
            </div>
        </div>
    );
}

export default Account;
