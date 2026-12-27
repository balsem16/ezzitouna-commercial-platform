/*
 * Exports PDF (jsPDF + autotable), chargés à la demande pour ne pas
 * alourdir le site : bon de commande, listes de commandes, rapports.
 */

import api from "../api/axios";
import { formatDate, statusLabel } from "./orders";
import { contactInfo } from "./contact";

const NIGHT = [30, 42, 23];
const GOLD = [176, 138, 38];
const INK = [35, 40, 28];
const MUTED = [109, 114, 98];
const TINT = [241, 238, 226];

// Les polices standard de jsPDF ne connaissent pas certains espaces/symboles
export const pdfText = (v) =>
    String(v ?? "")
        .replace(/[\u202F\u00A0\u2009]/g, " ")
        .replace(/[‘’]/g, "'")
        .replace(/[“”«»]/g, '"')
        .replace(/[–—]/g, "-")
        .replace(/…/g, "...")
        .replace(/[^\x20-\x7E\u00A1-\u00FF\u20AC\u0152\u0153]/g, "");

export const money = (v) => `${Number(v || 0).toFixed(3)} DT`;

const brandColor = () => {
    const css = getComputedStyle(document.documentElement).getPropertyValue("--olive-night").trim();
    const m = /hsl\((\d+)\s+(\d+)%\s+(\d+)%\)/.exec(css);
    if (!m) return NIGHT;
    // hsl -> rgb
    const h = +m[1], s = +m[2] / 100, l = +m[3] / 100;
    const k = n => (n + h / 30) % 12;
    const a = s * Math.min(l, 1 - l);
    const f = n => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
    return [f(0), f(8), f(4)].map(x => Math.round(x * 255));
};

/** Charge le logo (personnalisation) en PNG pour le PDF. */
const loadLogo = (name) => new Promise(resolve => {
    if (!name) return resolve(null);
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
        try {
            const scale = Math.min(1, 300 / img.width);
            const canvas = document.createElement("canvas");
            canvas.width = img.width * scale;
            canvas.height = img.height * scale;
            canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
            resolve({ data: canvas.toDataURL("image/png"), ratio: canvas.width / canvas.height });
        } catch {
            resolve(null);
        }
    };
    img.onerror = () => resolve(null);
    img.src = `${api.defaults.baseURL}/customization/images/${name}`;
});

const loadCustomization = async () => {
    try {
        const { data } = await api.get("/customization/public");
        return data || {};
    } catch {
        return {};
    }
};

/** Crée le document avec en-tête et pied de page de la marque. */
async function createDoc({ title, subtitle, landscape = false }) {

    const [{ jsPDF }, autoTableMod, c] = await Promise.all([
        import("jspdf"),
        import("jspdf-autotable"),
        loadCustomization()
    ]);

    const autoTable = autoTableMod.default || autoTableMod.autoTable;
    const doc = new jsPDF({ orientation: landscape ? "landscape" : "portrait", unit: "mm", format: "a4" });
    const W = doc.internal.pageSize.getWidth();
    const night = brandColor();
    const logo = await loadLogo(c.logo);
    const info = contactInfo(c);

    // Bandeau
    doc.setFillColor(...night);
    doc.rect(0, 0, W, 30, "F");
    doc.setFillColor(...GOLD);
    doc.rect(0, 30, W, 1.2, "F");

    let x = 14;
    if (logo) {
        const h = 14, w = Math.min(h * logo.ratio, 40);
        doc.setFillColor(255, 255, 255);
        doc.roundedRect(x - 2, 6, w + 4, h + 4, 2, 2, "F");
        doc.addImage(logo.data, "PNG", x, 8, w, h);
        x += w + 8;
    }
    doc.setTextColor(226, 196, 106);
    doc.setFont("times", "normal");
    doc.setFontSize(18);
    doc.text("Ezzitouna Commercial", x, 15);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8.5);
    doc.setTextColor(230, 233, 214);
    doc.text(pdfText(`${info.phone}  |  ${info.email}  |  ${info.address}`), x, 22);

    doc.setTextColor(255, 255, 255);
    doc.setFontSize(9);
    doc.text(pdfText(`Édité le ${formatDate(new Date())}`), W - 14, 15, { align: "right" });

    // Titre
    doc.setTextColor(...INK);
    doc.setFont("times", "normal");
    doc.setFontSize(20);
    doc.text(pdfText(title), 14, 44);
    if (subtitle) {
        doc.setFont("helvetica", "normal");
        doc.setFontSize(10);
        doc.setTextColor(...MUTED);
        doc.text(pdfText(subtitle), 14, 51);
    }

    const table = (opts) => autoTable(doc, {
        theme: "grid",
        styles: { font: "helvetica", fontSize: 9, cellPadding: 2.6, textColor: INK, lineColor: [222, 219, 203], lineWidth: 0.2 },
        headStyles: { fillColor: night, textColor: 255, fontStyle: "bold" },
        alternateRowStyles: { fillColor: [251, 250, 246] },
        margin: { left: 14, right: 14, top: 20, bottom: 18 },
        ...opts,
        head: opts.head?.map(r => r.map(pdfText)),
        body: opts.body?.map(r => r.map(v => (typeof v === "object" && v !== null ? { ...v, content: pdfText(v.content) } : pdfText(v))))
    });

    const finish = (filename) => {
        const pages = doc.internal.getNumberOfPages();
        const H = doc.internal.pageSize.getHeight();
        for (let i = 1; i <= pages; i++) {
            doc.setPage(i);
            doc.setDrawColor(222, 219, 203);
            doc.line(14, H - 12, W - 14, H - 12);
            doc.setFontSize(8);
            doc.setTextColor(...MUTED);
            doc.text(pdfText(c.footer ? c.footer.slice(0, 110) : "Ezzitouna Commercial - Paiement à la livraison, livraison dans les 24 gouvernorats"), 14, H - 7);
            doc.text(`Page ${i} / ${pages}`, W - 14, H - 7, { align: "right" });
        }
        doc.save(filename);
    };

    return { doc, table, finish, W, info };
}

const lastY = (doc, fallback) => doc.lastAutoTable?.finalY ?? fallback;

/* =========================================================
   Bon de commande (client et admin)
========================================================= */
export async function exportOrderPdf(order, { admin = false } = {}) {

    const ref = order.reference || `#${order.id}`;
    const { doc, table, finish, W } = await createDoc({
        title: `Bon de commande ${ref}`,
        subtitle: `Commandé le ${formatDate(order.dateCommande)}  -  Statut : ${statusLabel(order.status)}`
    });

    // Bloc client / livraison
    const client = [`${order.prenom || ""} ${order.nom || ""}`.trim(), order.telephone, order.email].filter(Boolean);
    const delivery = [order.adresseLivraison, order.ville].filter(Boolean);

    doc.setFillColor(...TINT);
    doc.roundedRect(14, 57, (W - 34) / 2, 28, 2, 2, "F");
    doc.roundedRect(20 + (W - 34) / 2, 57, (W - 34) / 2, 28, 2, 2, "F");
    doc.setFontSize(8.5);
    doc.setTextColor(...MUTED);
    doc.text("CLIENT", 18, 63);
    doc.text("LIVRAISON", 24 + (W - 34) / 2, 63);
    doc.setFontSize(10);
    doc.setTextColor(...INK);
    client.forEach((l, i) => doc.text(pdfText(l), 18, 69 + i * 5));
    doc.splitTextToSize(pdfText(delivery.join(", ")), (W - 34) / 2 - 8)
        .slice(0, 3)
        .forEach((l, i) => doc.text(l, 24 + (W - 34) / 2, 69 + i * 5));

    table({
        startY: 92,
        head: [["Produit", "Qté", "Prix unitaire", "Total"]],
        body: (order.items || []).map(i => [
            i.productName || i.product?.name || "Produit",
            String(i.quantity),
            money(i.unitPrice ?? i.product?.price),
            money(i.lineTotal ?? (i.unitPrice ?? 0) * i.quantity)
        ]),
        columnStyles: { 1: { halign: "center", cellWidth: 16 }, 2: { halign: "right", cellWidth: 34 }, 3: { halign: "right", cellWidth: 34 } }
    });

    let y = lastY(doc, 120) + 6;
    const right = W - 14;
    const line = (label, value, bold) => {
        doc.setFont("helvetica", bold ? "bold" : "normal");
        doc.setFontSize(bold ? 12 : 10);
        doc.setTextColor(...INK);
        doc.text(pdfText(label), right - 70, y);
        doc.text(pdfText(value), right, y, { align: "right" });
        y += bold ? 8 : 6;
    };
    line("Sous-total", money(order.subtotal ?? order.total));
    if (Number(order.discount) > 0) line(`Remise${order.couponCode ? " (" + order.couponCode + ")" : ""}`, "-" + money(order.discount));
    line("Livraison", money(order.shippingFee));
    doc.setDrawColor(...GOLD);
    doc.line(right - 70, y - 3, right, y - 3);
    y += 2;
    line("Total à payer", money(order.total), true);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(9.5);
    doc.setTextColor(...MUTED);
    y += 4;
    doc.text(pdfText("Paiement en espèces à la livraison. Gardez cette référence pour suivre votre commande en ligne."), 14, y);
    y += 6;

    if (order.notes) {
        doc.text(pdfText(`Note du client : ${order.notes}`).slice(0, 180), 14, y);
        y += 6;
    }
    if (order.status === "ANNULEE" && order.cancellationReason) {
        doc.setTextColor(168, 64, 47);
        doc.text(pdfText(`Annulée : ${order.cancellationReason}`).slice(0, 180), 14, y);
        y += 6;
    }

    if (admin) {
        doc.setTextColor(...MUTED);
        if (order.admin?.username) { doc.text(pdfText(`Responsable : ${order.admin.username}`), 14, y); y += 6; }
        if (order.adminNote) { doc.text(pdfText(`Note interne : ${order.adminNote}`).slice(0, 180), 14, y); y += 6; }

        // Zone de signature pour le livreur
        y = Math.max(y + 10, 230);
        doc.setDrawColor(222, 219, 203);
        doc.roundedRect(14, y, 80, 28, 2, 2);
        doc.roundedRect(W - 94, y, 80, 28, 2, 2);
        doc.setFontSize(8.5);
        doc.text("Signature du livreur", 18, y + 6);
        doc.text("Signature du client (reçu conforme)", W - 90, y + 6);
    }

    finish(`commande-${ref.replace(/[^\w-]/g, "")}.pdf`);
}

/* =========================================================
   Liste de commandes (Commandes, Historique)
========================================================= */
export async function exportOrdersListPdf(orders, { title = "Liste des commandes", subtitle } = {}) {

    const total = orders.filter(o => o.status === "LIVREE").reduce((s, o) => s + Number(o.total || 0), 0);
    const { table, finish } = await createDoc({
        title,
        subtitle: subtitle || `${orders.length} commande(s)  -  Chiffre d'affaires livré : ${money(total)}`,
        landscape: true
    });

    table({
        startY: 57,
        head: [["Référence", "Date", "Client", "Téléphone", "Gouvernorat", "Articles", "Total", "Statut", "Responsable"]],
        body: orders.map(o => [
            o.reference || `#${o.id}`,
            formatDate(o.dateCommande),
            `${o.prenom || ""} ${o.nom || ""}`.trim(),
            o.telephone || "",
            o.ville || "",
            (o.items || []).map(i => `${i.productName || i.product?.name} x${i.quantity}`).join(", "),
            money(o.total),
            statusLabel(o.status),
            o.admin?.username || "-"
        ]),
        columnStyles: { 5: { cellWidth: 70 }, 6: { halign: "right" } }
    });

    finish(`commandes-${new Date().toISOString().slice(0, 10)}.pdf`);
}

/* =========================================================
   Rapport générique : indicateurs + tableaux
   sections : [{ title, head, body, columnStyles }]
   kpis : [{ label, value }]
========================================================= */
export async function exportReportPdf({ title, subtitle, kpis = [], sections = [], filename, landscape = false }) {

    const { doc, table, finish, W } = await createDoc({ title, subtitle, landscape });
    let y = 58;

    if (kpis.length) {
        const per = Math.min(kpis.length, 4);
        const w = (W - 28 - (per - 1) * 4) / per;
        kpis.forEach((k, i) => {
            const row = Math.floor(i / per), col = i % per;
            const x = 14 + col * (w + 4), yy = y + row * 24;
            doc.setFillColor(...TINT);
            doc.roundedRect(x, yy, w, 20, 2, 2, "F");
            doc.setFontSize(8.5);
            doc.setTextColor(...MUTED);
            doc.text(pdfText(k.label), x + 4, yy + 7);
            doc.setFontSize(13);
            doc.setTextColor(...INK);
            doc.setFont("helvetica", "bold");
            doc.text(pdfText(k.value), x + 4, yy + 15);
            doc.setFont("helvetica", "normal");
        });
        y += Math.ceil(kpis.length / per) * 24 + 4;
    }

    sections.forEach(s => {
        if (!s.body?.length) return;
        if (y > doc.internal.pageSize.getHeight() - 40) { doc.addPage(); y = 20; }
        doc.setFont("times", "normal");
        doc.setFontSize(13);
        doc.setTextColor(...INK);
        doc.text(pdfText(s.title), 14, y + 4);
        table({ startY: y + 7, head: [s.head], body: s.body, columnStyles: s.columnStyles || {} });
        y = lastY(doc, y) + 10;
    });

    finish(filename || `rapport-${new Date().toISOString().slice(0, 10)}.pdf`);
}

/* =========================================================
   Facture (TVA incluse dans les prix)
   Taux par défaut 19 % (taux normal en Tunisie) : à adapter.
========================================================= */
export const TVA_RATE = 0.19;

/** Décompose un montant TTC en HT + TVA. */
export const splitTva = (ttc, rate = TVA_RATE) => {
    const ht = Number(ttc || 0) / (1 + rate);
    return { ht: Math.round(ht * 1000) / 1000, tva: Math.round((Number(ttc || 0) - ht) * 1000) / 1000 };
};

export const invoiceNumber = (order) => {
    const d = new Date(order.completedDate || order.dateCommande || Date.now());
    const year = isNaN(d) ? new Date().getFullYear() : d.getFullYear();
    return `FAC-${year}-${String(order.id ?? 0).padStart(5, "0")}`;
};

export async function exportInvoicePdf(order, { rate = TVA_RATE } = {}) {

    const number = invoiceNumber(order);
    const ref = order.reference || `#${order.id}`;
    const { doc, table, finish, W } = await createDoc({
        title: `Facture ${number}`,
        subtitle: `Commande ${ref}  -  du ${formatDate(order.dateCommande, false)}`
    });

    doc.setFillColor(...TINT);
    doc.roundedRect(14, 57, W - 28, 24, 2, 2, "F");
    doc.setFontSize(8.5);
    doc.setTextColor(...MUTED);
    doc.text("FACTURÉ À", 18, 63);
    doc.setFontSize(10);
    doc.setTextColor(...INK);
    doc.text(pdfText(`${order.prenom || ""} ${order.nom || ""}`.trim()), 18, 69);
    doc.text(pdfText([order.adresseLivraison, order.ville].filter(Boolean).join(", ")).slice(0, 90), 18, 74);
    doc.text(pdfText([order.telephone, order.email].filter(Boolean).join("  |  ")), 18, 79);

    const pct = Math.round(rate * 100);

    table({
        startY: 88,
        head: [["Désignation", "Qté", "PU HT", `TVA ${pct} %`, "Total TTC"]],
        body: (order.items || []).map(i => {
            const unit = Number(i.unitPrice ?? i.product?.price ?? 0);
            const lineTtc = Number(i.lineTotal ?? unit * i.quantity);
            return [
                i.productName || i.product?.name || "Produit",
                String(i.quantity),
                money(splitTva(unit, rate).ht),
                money(splitTva(lineTtc, rate).tva),
                money(lineTtc)
            ];
        }),
        columnStyles: { 1: { halign: "center", cellWidth: 14 }, 2: { halign: "right" }, 3: { halign: "right" }, 4: { halign: "right" } }
    });

    const goods = Number(order.subtotal ?? 0) - Number(order.discount || 0);
    const shipping = Number(order.shippingFee || 0);
    const totalTtc = Number(order.total ?? goods + shipping);
    const { ht, tva } = splitTva(totalTtc, rate);

    let y = lastY(doc, 120) + 6;
    const right = W - 14;
    const line = (label, value, bold) => {
        doc.setFont("helvetica", bold ? "bold" : "normal");
        doc.setFontSize(bold ? 12 : 10);
        doc.setTextColor(...INK);
        doc.text(pdfText(label), right - 80, y);
        doc.text(pdfText(value), right, y, { align: "right" });
        y += bold ? 8 : 6;
    };
    line("Sous-total TTC", money(order.subtotal));
    if (Number(order.discount) > 0) line(`Remise${order.couponCode ? " (" + order.couponCode + ")" : ""}`, "-" + money(order.discount));
    line("Livraison TTC", money(shipping));
    line("Total HT", money(ht));
    line(`TVA ${pct} %`, money(tva));
    doc.setDrawColor(...GOLD);
    doc.line(right - 80, y - 3, right, y - 3);
    y += 2;
    line("Net à payer TTC", money(totalTtc), true);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.setTextColor(...MUTED);
    y += 6;
    doc.text(pdfText(order.status === "LIVREE"
        ? `Payée en espèces à la livraison${order.completedDate ? " le " + formatDate(order.completedDate, false) : ""}.`
        : "Paiement en espèces à la livraison."), 14, y);
    doc.text(pdfText(`Prix TTC, TVA ${pct} % incluse.`), 14, y + 5);

    finish(`facture-${number}.pdf`);
}

/* =========================================================
   Bon d'achat (à envoyer au fournisseur)
========================================================= */
export async function exportPurchaseOrderPdf(po) {

    const { doc, table, finish, W } = await createDoc({
        title: `Bon d'achat ${po.reference}`,
        subtitle: `Créé le ${formatDate(po.createdAt)}${po.expectedDate ? ` · Livraison souhaitée le ${formatDate(po.expectedDate, false)}` : ""}`
    });

    // Fournisseur
    doc.setFillColor(...TINT);
    doc.roundedRect(14, 57, W - 28, 24, 2, 2, "F");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(9);
    doc.setTextColor(...MUTED);
    doc.text("FOURNISSEUR", 19, 64);
    doc.setTextColor(...INK);
    doc.setFontSize(11);
    doc.text(pdfText(po.supplierName), 19, 71);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.text(pdfText([po.supplierPhone, po.supplierEmail, po.supplierAddress].filter(Boolean).join("  |  ")), 19, 77);

    const withCost = po.lines.some(l => l.unitCost != null);

    table({
        startY: 88,
        head: [withCost ? ["Produit", "Référence", "Quantité", "Prix unitaire HT", "Total HT"] : ["Produit", "Référence", "Quantité"]],
        body: po.lines.map(l => withCost
            ? [l.productName, l.productReference || "-", String(l.quantity), l.unitCost != null ? money(l.unitCost) : "-", l.lineTotal != null ? money(l.lineTotal) : "-"]
            : [l.productName, l.productReference || "-", String(l.quantity)]),
        columnStyles: withCost ? { 2: { halign: "right" }, 3: { halign: "right" }, 4: { halign: "right" } } : { 2: { halign: "right" } }
    });

    let y = lastY(doc, 120) + 8;
    doc.setFont("helvetica", "bold");
    doc.setFontSize(11);
    doc.setTextColor(...INK);
    doc.text(pdfText(`${po.units} unités`), 14, y);
    if (withCost) doc.text(pdfText(`Total HT : ${money(po.total)}`), W - 14, y, { align: "right" });

    if (po.notes) {
        y += 10;
        doc.setFont("helvetica", "normal");
        doc.setFontSize(9.5);
        doc.setTextColor(...MUTED);
        doc.text(doc.splitTextToSize(pdfText(`Remarques : ${po.notes}`), W - 28), 14, y);
    }

    finish(`${po.reference}.pdf`);
}
