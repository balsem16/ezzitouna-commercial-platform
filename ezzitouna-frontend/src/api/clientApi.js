import axios from "axios";
import CustomerAuth from "../services/CustomerAuth";

/** Appels du compte client (jeton CLIENT, jamais le jeton admin). */
const clientApi = axios.create({
    baseURL: import.meta.env.VITE_API_URL || "http://localhost:8081",
    timeout: 20000,
    headers: { "Content-Type": "application/json" }
});

clientApi.interceptors.request.use((config) => {
    const token = CustomerAuth.getToken();
    if (token) config.headers.Authorization = `Bearer ${token}`;
    return config;
});

clientApi.interceptors.response.use(
    (r) => r,
    (error) => {
        const status = error.response?.status;
        if ((status === 401 || status === 403) && CustomerAuth.getToken()) {
            CustomerAuth.logout();
            if (!window.location.pathname.startsWith("/compte/connexion")) {
                window.location.href = "/compte/connexion?expired=1";
            }
        }
        return Promise.reject(error);
    }
);

export default clientApi;
