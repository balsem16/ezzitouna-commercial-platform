import { SHIPPING_FEE } from "./orders";

/*
 * Livraison réglée par l'admin (Personnalisation → Livraison).
 * Le serveur recalcule toujours les frais : ces valeurs servent à l'affichage.
 */
export const shippingSettings = (c = {}) => {
    const fee = Number.isFinite(Number(c.shippingFee)) && c.shippingFee !== null && c.shippingFee !== "" ? Number(c.shippingFee) : SHIPPING_FEE;
    const threshold = Number(c.freeShippingThreshold) > 0 ? Number(c.freeShippingThreshold) : 0;
    const delay = c.deliveryDelay || "24 à 72 h";
    return { fee, threshold, delay };
};

/** Frais pour un sous-total donné. */
export const shippingFor = (subtotal, c = {}) => {
    const { fee, threshold } = shippingSettings(c);
    return threshold > 0 && Number(subtotal) >= threshold ? 0 : fee;
};

const dt = (v) => `${Number(v).toLocaleString("fr-FR", { maximumFractionDigits: 3 })} DT`;

/** Phrase courte pour le site, ex : "7 DT · gratuite dès 150 DT". */
export const shippingLabel = (c = {}) => {
    const { fee, threshold } = shippingSettings(c);
    if (fee === 0) return "Livraison gratuite";
    return threshold > 0 ? `${dt(fee)} · gratuite dès ${dt(threshold)}` : dt(fee);
};
