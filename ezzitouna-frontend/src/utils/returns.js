/** Libellés des retours clients (partagés client / administration). */
export const RETURN_STATUS = {
    DEMANDE: { label: "En cours d'examen", admin: "À examiner", cls: "wait" },
    ACCEPTE: { label: "Accepté : en attente du colis", admin: "Colis attendu", cls: "ok" },
    REFUSE: { label: "Refusé", admin: "Refusé", cls: "no" },
    RECU: { label: "Colis reçu", admin: "Colis reçu", cls: "ok" },
    CLOTURE: { label: "Traité", admin: "Clôturé", cls: "done" }
};

export const RETURN_RESOLUTION = { REMBOURSEMENT: "Remboursement", ECHANGE: "Échange", AVOIR: "Avoir" };

/** Produits les plus retournés : [{ name, quantity, count }] triés. */
export const mostReturned = (returns, limit = 5) => {
    const byProduct = new Map();
    returns.filter(r => r.status !== "REFUSE").forEach(r => r.lines.forEach(l => {
        const key = l.productId ?? l.productName;
        const cur = byProduct.get(key) || { name: l.productName, quantity: 0, count: 0 };
        cur.quantity += Number(l.quantity) || 0;
        cur.count += 1;
        byProduct.set(key, cur);
    }));
    return [...byProduct.values()].sort((a, b) => b.quantity - a.quantity || b.count - a.count).slice(0, limit);
};

/** Raisons les plus fréquentes : [{ reason, label, count, share }] */
export const reasonBreakdown = (returns) => {
    const total = returns.length;
    const counts = {};
    returns.forEach(r => {
        counts[r.reason] = counts[r.reason] || { reason: r.reason, label: r.reasonLabel || r.reason, count: 0 };
        counts[r.reason].count += 1;
    });
    return Object.values(counts)
        .map(c => ({ ...c, share: total ? c.count / total : 0 }))
        .sort((a, b) => b.count - a.count);
};
