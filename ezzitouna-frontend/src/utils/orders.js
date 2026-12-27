import api from "../api/axios";
import AuthService from "../services/AuthService";

// =========================================================
// STATUTS DE COMMANDE
// =========================================================

export const ORDER_STATUSES = [
    "EN_ATTENTE",
    "EN_PREPARATION",
    "EXPEDIEE",
    "LIVREE",
    "ANNULEE"
];

export const STATUS_LABELS = {
    EN_ATTENTE: "En attente",
    EN_PREPARATION: "En préparation",
    EXPEDIEE: "Expédiée",
    LIVREE: "Livrée",
    ANNULEE: "Annulée"
};

// Doit rester identique aux transitions du backend (OrderService)
export const NEXT_STATUSES = {
    EN_ATTENTE: ["EN_PREPARATION", "ANNULEE"],
    EN_PREPARATION: ["EXPEDIEE", "ANNULEE"],
    EXPEDIEE: ["LIVREE", "ANNULEE"],
    LIVREE: [],
    ANNULEE: []
};

// Libellé du bouton pour passer à l'étape suivante
export const NEXT_ACTION_LABELS = {
    EN_PREPARATION: "Confirmer & préparer",
    EXPEDIEE: "Marquer expédiée",
    LIVREE: "Marquer livrée",
    ANNULEE: "Annuler"
};

// Étapes affichées dans la timeline de suivi
export const TRACKING_STEPS = [
    "EN_ATTENTE",
    "EN_PREPARATION",
    "EXPEDIEE",
    "LIVREE"
];

export const statusLabel = (status) =>
    STATUS_LABELS[status] || status || "-";

// =========================================================
// PRIX
// =========================================================

/**
 * Prix réellement payé (même règle que le backend PriceUtils).
 */
export const isPromotionActive = (product, now = new Date()) => {

    if (!product?.promotionActive || product.promotionPrice == null) {
        return false;
    }

    if (!product.promotionStartDate || !product.promotionEndDate) {
        return false;
    }

    const start = new Date(product.promotionStartDate);
    const end = new Date(product.promotionEndDate);

    return now >= start && now <= end;
};

export const effectivePrice = (product) =>
    Number(
        isPromotionActive(product)
            ? product.promotionPrice
            : product?.price ?? 0
    );

export const formatDT = (value) =>
    `${Number(value || 0).toFixed(3)} DT`;

export const SHIPPING_FEE = 7;

// =========================================================
// DIVERS
// =========================================================

export const productImageUrl = (image) =>
    image
        ? `${api.defaults.baseURL}/products/images/${image}`
        : "/favicon.svg";

export const formatDate = (value, withTime = true) => {

    if (!value) return "-";

    const date = new Date(value);

    return withTime
        ? date.toLocaleString("fr-FR", {
            day: "2-digit",
            month: "2-digit",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit"
        })
        : date.toLocaleDateString("fr-FR");
};

/** Téléphone tunisien : 8 chiffres, préfixe +216 optionnel */
export const isValidTunisianPhone = (phone) =>
    /^(\+216|00216)?[2-9]\d{7}$/.test(
        String(phone || "").replace(/[\s.\-()]/g, "")
    );

/** Extrait le message d'erreur renvoyé par le backend */
export const apiErrorMessage = (error, fallback = "Une erreur est survenue.") => {

    const data = error?.response?.data;

    if (typeof data === "string" && data.trim()) return data;

    if (data?.message) return data.message;

    if (!error?.response) return "Serveur injoignable. Vérifiez que le backend est démarré.";

    return fallback;
};

/** Lit le rôle et l'email depuis le JWT */
export const getCurrentUser = () => {

    const payload = AuthService.getPayload();

    if (!payload) return null;

    return { email: payload.sub, role: AuthService.getRole() };
};

/** Export CSV (ouvrable dans Excel, séparateur ;) */
export const downloadCsv = (filename, headers, rows) => {

    const escape = (value) => {

        const text = String(value ?? "");

        return /[";\n\r]/.test(text)
            ? `"${text.replace(/"/g, '""')}"`
            : text;
    };

    const lines = [headers, ...rows].map(row => row.map(escape).join(";"));

    // BOM UTF-8 pour que Excel affiche bien les accents
    const blob = new Blob(["\uFEFF" + lines.join("\r\n")], {
        type: "text/csv;charset=utf-8"
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();

    setTimeout(() => URL.revokeObjectURL(url), 1000);
};

/** Lignes CSV standard pour une liste de commandes */
export const ordersToCsv = (orders) => {

    const headers = [
        "Référence", "Date", "Client", "Téléphone", "Email", "Gouvernorat",
        "Adresse", "Produits", "Sous-total", "Livraison", "Total", "Statut",
        "Responsable", "Date fin", "Raison annulation"
    ];

    const rows = orders.map(o => [
        o.reference || `#${o.id}`,
        formatDate(o.dateCommande),
        `${o.prenom || ""} ${o.nom || ""}`.trim(),
        o.telephone,
        o.email,
        o.ville,
        o.adresseLivraison,
        (o.items || [])
            .map(i => `${i.productName || i.product?.name} x${i.quantity}`)
            .join(", "),
        Number(o.subtotal ?? o.total ?? 0).toFixed(3),
        Number(o.shippingFee ?? 0).toFixed(3),
        Number(o.total ?? 0).toFixed(3),
        statusLabel(o.status),
        o.admin?.username || "",
        o.completedDate ? formatDate(o.completedDate) : "",
        o.cancellationReason || ""
    ]);

    return { headers, rows };
};
