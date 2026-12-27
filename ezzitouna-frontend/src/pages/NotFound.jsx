import { Link } from "react-router-dom";
import AuthService from "../services/AuthService";

function NotFound({ code = "404", title = "Page introuvable", message = "La page que vous cherchez n'existe pas ou a été déplacée." }) {

    const isAdmin = AuthService.isAuthenticated();

    return (

        <div
            className="d-flex align-items-center justify-content-center text-center"
            style={{ minHeight: "60vh", padding: "40px 20px" }}
        >

            <div>

                <div style={{ fontSize: 80, fontWeight: 800, color: "#198754", lineHeight: 1 }}>
                    {code}
                </div>

                <h2 className="mt-3">{title}</h2>

                <p className="text-muted">{message}</p>

                <div className="d-flex gap-2 justify-content-center mt-4">

                    <Link to="/home" className="btn btn-success">
                        Retour à l'accueil
                    </Link>

                    {isAdmin && (
                        <Link to="/dashboard" className="btn btn-outline-success">
                            Tableau de bord
                        </Link>
                    )}

                </div>

            </div>

        </div>
    );
}

export default NotFound;
