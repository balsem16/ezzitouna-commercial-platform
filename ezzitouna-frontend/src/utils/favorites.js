import { useSyncExternalStore } from "react";

/** Favoris du client, gardés dans le navigateur (pas besoin de compte). */
const KEY = "ezzitouna_favorites";
const EVENT = "ezzitouna-favorites";
const MAX = 100;

let cache = null;

const read = () => {
    if (cache) return cache;
    try {
        const v = JSON.parse(localStorage.getItem(KEY) || "[]");
        cache = Array.isArray(v) ? v.filter(x => x && x.id != null) : [];
    } catch {
        cache = [];
    }
    return cache;
};

const write = (list) => {
    cache = list.slice(0, MAX);
    try { localStorage.setItem(KEY, JSON.stringify(cache)); } catch { /* stockage indisponible */ }
    window.dispatchEvent(new Event(EVENT));
};

const subscribe = (cb) => {
    const onStorage = (e) => { if (e.key === KEY) { cache = null; cb(); } };
    window.addEventListener(EVENT, cb);
    window.addEventListener("storage", onStorage);
    return () => { window.removeEventListener(EVENT, cb); window.removeEventListener("storage", onStorage); };
};

/** On ne garde que l'essentiel : la fiche produit est rechargée sur la page Favoris. */
const slim = (p) => ({ id: p.id, name: p.name, image: p.image });

export const isFavorite = (id) => read().some(f => String(f.id) === String(id));

export const toggleFavorite = (product) => {
    const list = read();
    if (list.some(f => String(f.id) === String(product.id))) {
        write(list.filter(f => String(f.id) !== String(product.id)));
        return false;
    }
    write([slim(product), ...list]);
    return true;
};

export const removeFavorite = (id) => write(read().filter(f => String(f.id) !== String(id)));

export function useFavorites() {
    return useSyncExternalStore(subscribe, read, () => []);
}
