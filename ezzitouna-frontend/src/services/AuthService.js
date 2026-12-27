const AuthService = {

    getToken() {
        return localStorage.getItem("token");
    },

    /** Contenu du JWT (ou null si absent / invalide) */
    getPayload() {

        const token = localStorage.getItem("token");

        if (!token) return null;

        try {
            const base64 = token.split(".")[1]
                .replace(/-/g, "+")
                .replace(/_/g, "/");

            return JSON.parse(atob(base64));
        } catch {
            return null;
        }
    },

    /** true si un token existe et n'est pas expiré */
    isAuthenticated() {

        const payload = this.getPayload();

        if (!payload) return false;

        return !payload.exp || payload.exp * 1000 > Date.now();
    },

    /** Rôle sans le préfixe ROLE_ */
    getRole() {

        const role = this.getPayload()?.role || null;

        return role && role.startsWith("ROLE_") ? role.substring(5) : role;
    },

    logout() {
        localStorage.removeItem("token");
        sessionStorage.removeItem("ezzitouna_last_seen_order");
    }

};

export default AuthService;
