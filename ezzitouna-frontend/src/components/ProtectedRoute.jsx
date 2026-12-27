import { Navigate, useLocation } from "react-router-dom";
import AuthService from "../services/AuthService";

function ProtectedRoute({
    children,
    roles = []
}) {

    const location = useLocation();


    // Pas de token, token illisible ou expiré -> login
    if (!AuthService.isAuthenticated()) {

        // (le token expiré est remplacé à la prochaine connexion)
        const hadToken = !!AuthService.getToken();

        return (
            <Navigate
                to={hadToken ? "/login?expired=1" : "/login"}
                replace
                state={{ from: location }}
            />
        );
    }


    // Vérification du rôle
    if (roles.length > 0) {

        const userRole = AuthService.getRole();

        if (!userRole || !roles.includes(userRole)) {

            return (
                <Navigate
                    to="/unauthorized"
                    replace
                />
            );
        }
    }


    return children;
}

export default ProtectedRoute;
