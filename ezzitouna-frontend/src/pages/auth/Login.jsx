import { useState } from "react";
import { Link, Navigate, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { FaEye, FaEyeSlash } from "react-icons/fa";
import api from "../../api/axios";
import AuthService from "../../services/AuthService";
import Brand, { OliveLeaf } from "../../components/Brand";
import "./Login.css";


function Login() {

    const navigate = useNavigate();
    const location = useLocation();
    const [params] = useSearchParams();

    // Page demandée avant la redirection vers le login
    const from = location.state?.from?.pathname || "/dashboard";
    const expired = params.get("expired") === "1";

    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [show, setShow] = useState(false);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");


    const handleLogin = async (e) => {

        e.preventDefault();

        try {

            setLoading(true);
            setError("");

            const response = await api.post("/auth/login", {
                email: email.trim(),
                password
            });

            localStorage.setItem("token", response.data.data);

            navigate(from, { replace: true });

        } catch (err) {

            setError(
                err.response?.data?.message ||
                (err.response
                    ? "Email ou mot de passe incorrect."
                    : "Le serveur ne répond pas. Vérifiez que le backend est démarré.")
            );

        } finally {

            setLoading(false);
        }
    };


    // Déjà connecté -> tableau de bord
    if (AuthService.isAuthenticated()) {
        return <Navigate to="/dashboard" replace />;
    }


    return (

        <div className="login">

            <div className="login-art" aria-hidden="true">
                <div className="login-arch">
                    <OliveLeaf size={150} />
                </div>
                <p className="login-quote" lang="ar">الزيتونة</p>
            </div>

            <div className="login-panel">

                <div className="login-box">

                    <Brand />

                    <h1>Espace administration</h1>
                    <p className="login-sub">Connectez-vous pour gérer les commandes, le catalogue et le stock.</p>

                    {expired && !error && (
                        <div className="alert alert-warning">Votre session a expiré. Reconnectez-vous pour continuer.</div>
                    )}

                    {error && <div className="alert alert-danger" role="alert">{error}</div>}

                    <form onSubmit={handleLogin}>

                        <label className="form-label" htmlFor="email">Email</label>
                        <input
                            id="email"
                            type="email"
                            className="form-control mb-3"
                            autoComplete="username"
                            value={email}
                            onChange={e => setEmail(e.target.value)}
                            required
                            autoFocus
                        />

                        <div className="d-flex justify-content-between align-items-baseline">
                            <label className="form-label" htmlFor="password">Mot de passe</label>
                            <Link to="/forgot-password" className="login-forgot">Mot de passe oublié ?</Link>
                        </div>
                        <div className="login-pass mb-4">
                            <input
                                id="password"
                                type={show ? "text" : "password"}
                                className="form-control"
                                autoComplete="current-password"
                                value={password}
                                onChange={e => setPassword(e.target.value)}
                                required
                            />
                            <button
                                type="button"
                                onClick={() => setShow(s => !s)}
                                aria-label={show ? "Masquer le mot de passe" : "Afficher le mot de passe"}
                            >
                                {show ? <FaEyeSlash /> : <FaEye />}
                            </button>
                        </div>

                        <button className="btn btn-success w-100 login-submit" disabled={loading}>
                            {loading ? "Connexion…" : "Se connecter"}
                        </button>

                    </form>

                    <Link to="/home" className="login-back">Retour à la boutique</Link>

                </div>

            </div>

        </div>
    );
}

export default Login;
