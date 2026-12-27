import axios from "axios";
import AuthService from "../services/AuthService";

// URL du backend : modifiable via le fichier .env (VITE_API_URL)
const api = axios.create({

    baseURL: import.meta.env.VITE_API_URL || "http://localhost:8081",

    timeout: 20000

});


// ==============================
// REQUEST : ajoute le token JWT
// ==============================

api.interceptors.request.use((config) => {

    const token = AuthService.getToken();

    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }

    // FormData (upload image) : le navigateur met le bon Content-Type
    if (config.data instanceof FormData) {
        delete config.headers["Content-Type"];
    } else {
        config.headers["Content-Type"] = "application/json";
    }

    return config;
});


// ==============================
// RESPONSE : session expirée
// ==============================

let redirecting = false;

api.interceptors.response.use(

    (response) => response,

    (error) => {

        const status = error.response?.status;

        // Token expiré ou invalide -> retour au login
        // (403 avec un token encore valide = simple manque de droits)
        const hadToken = !!AuthService.getToken();

        if (
            hadToken &&
            (status === 401 || (status === 403 && !AuthService.isAuthenticated())) &&
            !redirecting
        ) {

            redirecting = true;

            AuthService.logout();

            window.location.href = "/login?expired=1";
        }

        if (!error.response) {
            console.error("Serveur injoignable :", error.config?.url);
        } else if (status >= 500) {
            console.error("Erreur serveur :", status, error.config?.url, error.response.data);
        }

        return Promise.reject(error);
    }
);


export default api;
