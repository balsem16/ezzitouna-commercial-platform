import { useState } from "react";
import { toast } from "react-toastify";
import { FaCheckCircle, FaPaperPlane } from "react-icons/fa";
import api from "../api/axios";
import "./ContactForm.css";

const EMPTY = { name: "", email: "", phone: "", subject: "", message: "" };

const SUBJECTS = [
    "Disponibilité d'un produit",
    "Commande professionnelle / en gros",
    "Suivi de ma commande",
    "Livraison",
    "Autre question"
];

/** Formulaire de contact : le message arrive dans "Messages" côté admin. */
function ContactForm({ compact = false }) {

    const [form, setForm] = useState(EMPTY);
    const [errors, setErrors] = useState({});
    const [sending, setSending] = useState(false);
    const [sent, setSent] = useState(false);

    const set = (k) => (e) => {
        setForm(f => ({ ...f, [k]: e.target.value }));
        setErrors(er => ({ ...er, [k]: undefined }));
    };

    const validate = () => {
        const er = {};
        if (form.name.trim().length < 2) er.name = "Indiquez votre nom.";
        const phone = form.phone.replace(/\D/g, "");
        const email = form.email.trim();
        if (!email && !phone) er.email = "Laissez un email ou un téléphone pour qu'on vous réponde.";
        if (email && !/^[\w.+-]+@[\w-]+(\.[\w-]+)+$/.test(email)) er.email = "Cet email n'est pas valide.";
        if (phone && !/^(216)?\d{8}$/.test(phone)) er.phone = "Numéro tunisien à 8 chiffres.";
        if (form.message.trim().length < 5) er.message = "Écrivez votre message (5 caractères minimum).";
        setErrors(er);
        return Object.keys(er).length === 0;
    };

    const submit = async (e) => {
        e.preventDefault();
        if (!validate()) return;
        setSending(true);
        try {
            await api.post("/contact", {
                ...form,
                subject: form.subject || "Question",
                email: form.email.trim(),
                phone: form.phone.trim()
            });
            setSent(true);
            setForm(EMPTY);
        } catch (err) {
            toast.error(err.response?.data?.message || "Envoi impossible pour le moment. Réessayez ou appelez-nous.");
        } finally {
            setSending(false);
        }
    };

    if (sent) {
        return (
            <div className="cform-sent" role="status">
                <FaCheckCircle />
                <h3>Message envoyé</h3>
                <p>Merci ! Notre équipe vous répond au plus vite, en général dans la journée.</p>
                <button className="btn btn-outline-success" onClick={() => setSent(false)}>
                    Envoyer un autre message
                </button>
            </div>
        );
    }

    const field = (k) => ({
        id: `cf-${k}`,
        value: form[k],
        onChange: set(k),
        className: `form-control ${errors[k] ? "is-invalid" : ""}`,
        "aria-invalid": !!errors[k],
        "aria-describedby": errors[k] ? `cf-${k}-err` : undefined
    });

    const err = (k) => errors[k] && <div id={`cf-${k}-err`} className="invalid-feedback d-block">{errors[k]}</div>;

    return (
        <form className={`cform ${compact ? "compact" : ""}`} onSubmit={submit} noValidate>

            <div className="cform-row">
                <div>
                    <label className="form-label" htmlFor="cf-name">Nom complet</label>
                    <input {...field("name")} autoComplete="name" maxLength={120} />
                    {err("name")}
                </div>
                <div>
                    <label className="form-label" htmlFor="cf-phone">Téléphone</label>
                    <input {...field("phone")} type="tel" autoComplete="tel" placeholder="98 123 456" maxLength={20} />
                    {err("phone")}
                </div>
            </div>

            <div className="cform-row">
                <div>
                    <label className="form-label" htmlFor="cf-email">Email</label>
                    <input {...field("email")} type="email" autoComplete="email" placeholder="vous@exemple.com" maxLength={150} />
                    {err("email")}
                </div>
                <div>
                    <label className="form-label" htmlFor="cf-subject">Sujet</label>
                    <select {...field("subject")} className="form-select">
                        <option value="">Choisir un sujet</option>
                        {SUBJECTS.map(s => <option key={s}>{s}</option>)}
                    </select>
                </div>
            </div>

            <div>
                <label className="form-label" htmlFor="cf-message">Message</label>
                <textarea {...field("message")} rows={compact ? 4 : 6} maxLength={3000} />
                {err("message")}
            </div>

            <button className="btn btn-success btn-lg cform-submit" disabled={sending}>
                {sending ? <span className="spinner-border spinner-border-sm me-2" /> : <FaPaperPlane className="me-2" />}
                Envoyer le message
            </button>

        </form>
    );
}

export default ContactForm;
