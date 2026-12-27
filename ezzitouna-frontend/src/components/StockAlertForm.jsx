import { useState } from "react";
import { FaBell, FaCheck } from "react-icons/fa";
import api from "../api/axios";
import { apiErrorMessage } from "../utils/orders";
import "./StockAlertForm.css";

/** « Prévenez-moi » : l'email du client pour un produit en rupture. */
function StockAlertForm({ productId }) {

    const [email, setEmail] = useState("");
    const [state, setState] = useState("idle"); // idle | sending | done
    const [error, setError] = useState("");

    const submit = async (e) => {
        e.preventDefault();
        setError("");
        if (!/^[^@\s]+@[^@\s]+\.[^@\s]{2,}$/.test(email.trim())) {
            setError("Entrez une adresse email valide.");
            return;
        }
        setState("sending");
        try {
            await api.post("/stock-alerts", { productId, email: email.trim() });
            setState("done");
        } catch (err) {
            setError(apiErrorMessage(err, "Impossible d'enregistrer la demande."));
            setState("idle");
        }
    };

    if (state === "done") {
        return (
            <div className="sa-box sa-done" role="status">
                <FaCheck />
                <p>C'est noté. Nous écrirons à <strong>{email.trim()}</strong> dès que le produit sera de retour.</p>
            </div>
        );
    }

    return (
        <form className="sa-box" onSubmit={submit} noValidate>
            <p className="sa-title"><FaBell /> Prévenez-moi quand il revient</p>
            <p className="sa-help">Un seul email, le jour du retour en stock. Rien d'autre.</p>
            <div className="sa-row">
                <input
                    type="email"
                    className={`form-control ${error ? "is-invalid" : ""}`}
                    placeholder="votre@email.com"
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                    aria-label="Votre email"
                    autoComplete="email"
                    maxLength={120}
                />
                <button className="btn btn-success" disabled={state === "sending"}>
                    {state === "sending" && <span className="spinner-border spinner-border-sm me-2" />}
                    Me prévenir
                </button>
            </div>
            {error && <p className="sa-error" role="alert">{error}</p>}
        </form>
    );
}

export default StockAlertForm;
