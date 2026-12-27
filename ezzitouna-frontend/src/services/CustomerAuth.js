/*
 * Session du compte CLIENT (séparée de la session administrateur).
 */
import { useEffect, useState } from "react";

const TOKEN = "ezzitouna_client_token";
const PROFILE = "ezzitouna_client";
const listeners = new Set();

const payload = (token) => {
    try {
        return JSON.parse(atob(token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/")));
    } catch {
        return null;
    }
};

const CustomerAuth = {

    getToken() {
        const t = localStorage.getItem(TOKEN);
        if (!t) return null;
        const p = payload(t);
        if (!p || (p.exp && p.exp * 1000 < Date.now())) {
            this.logout();
            return null;
        }
        return t;
    },

    getCustomer() {
        if (!this.getToken()) return null;
        try {
            return JSON.parse(localStorage.getItem(PROFILE));
        } catch {
            return null;
        }
    },

    save(token, customer) {
        if (token) localStorage.setItem(TOKEN, token);
        if (customer) localStorage.setItem(PROFILE, JSON.stringify(customer));
        listeners.forEach(fn => fn(this.getCustomer()));
    },

    logout() {
        localStorage.removeItem(TOKEN);
        localStorage.removeItem(PROFILE);
        listeners.forEach(fn => fn(null));
    }
};

/** Client connecté (se met à jour à la connexion / déconnexion). */
export function useCustomer() {
    const [customer, setCustomer] = useState(() => CustomerAuth.getCustomer());
    useEffect(() => {
        listeners.add(setCustomer);
        return () => { listeners.delete(setCustomer); };
    }, []);
    return customer;
}

export default CustomerAuth;
