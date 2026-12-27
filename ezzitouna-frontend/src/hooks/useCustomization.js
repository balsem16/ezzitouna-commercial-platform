import { useEffect, useState } from "react";
import api from "../api/axios";

/*
 * Paramètres du site (logo, bannière, couleur, contact, réseaux).
 * Petit "store" partagé : une seule requête, et toutes les pages
 * sont mises à jour après un enregistrement (refreshCustomization).
 */

let cache = null;
let pending = null;
let loadedAt = 0;
let watching = false;
const listeners = new Set();

const notify = () => listeners.forEach(fn => fn(cache));

const load = (force = false) => {

    if (force || !pending) {
        pending = api.get("/customization/public")
            .then(res => {
                cache = res.data || {};
                loadedAt = Date.now();
                notify();
                return cache;
            })
            .catch(() => {
                pending = null;
                return cache || {};
            });
    }

    return pending;
};

/** À appeler après avoir enregistré la personnalisation. */
export const refreshCustomization = () => load(true);

/** Aperçu immédiat (avant enregistrement), ex : couleur choisie. */
export const previewCustomization = (patch) => {
    cache = { ...(cache || {}), ...patch };
    notify();
};

/*
 * Quand on revient sur l'onglet (ex. le site client ouvert à côté de
 * l'administration), on recharge les réglages : les changements faits
 * dans « Personnalisation » apparaissent sans appuyer sur F5.
 */
const watchFocus = () => {
    if (watching || typeof document === "undefined") return;
    watching = true;
    const refreshIfStale = () => {
        if (document.visibilityState === "visible" && Date.now() - loadedAt > 5000) load(true);
    };
    document.addEventListener("visibilitychange", refreshIfStale);
    window.addEventListener("focus", refreshIfStale);
};

export default function useCustomization() {

    const [data, setData] = useState(cache || {});

    useEffect(() => {

        listeners.add(setData);
        watchFocus();

        if (!cache) load();

        return () => { listeners.delete(setData); };

    }, []);

    return data;
}
