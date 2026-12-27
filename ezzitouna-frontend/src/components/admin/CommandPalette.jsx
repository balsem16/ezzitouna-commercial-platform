import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { FaBoxes, FaCompass, FaSearch, FaShoppingBag } from "react-icons/fa";
import api from "../../api/axios";
import AuthService from "../../services/AuthService";
import { formatDT } from "../../utils/orders";
import "./CommandPalette.css";

const PAGES = [
    { to: "/dashboard", label: "Tableau de bord", words: "accueil kpi chiffre" },
    { to: "/insights", label: "AI Insights", words: "ia prevision risque rfm segments sentiment" },
    { to: "/orders", label: "Commandes", words: "ventes clients" },
    { to: "/orders/history", label: "Historique des commandes", words: "livrees annulees" },
    { to: "/messages", label: "Messages des clients", words: "contact email" },
    { to: "/avis", label: "Avis clients", words: "reviews notes moderation" },
    { to: "/retours", label: "Retours clients", words: "retour remboursement echange avoir sav" },
    { to: "/couriers", label: "Livreurs", words: "livraison" },
    { to: "/coupons", label: "Codes promo", words: "coupon reduction remise" },
    { to: "/products", label: "Produits", words: "catalogue article" },
    { to: "/categories", label: "Catégories", words: "familles" },
    { to: "/stock", label: "Stock", words: "inventaire reception rupture" },
    { to: "/achats", label: "Achats et fournisseurs", words: "bon achat commande fournisseur reapprovisionnement" },
    { to: "/customization", label: "Personnalisation du site", words: "logo couleur livraison frais" },
    { to: "/account", label: "Mon compte", words: "mot de passe profil" },
    { to: "/superadmin/users", label: "Administrateurs", words: "utilisateurs comptes", superOnly: true },
    { to: "/audit", label: "Journal d'activité", words: "logs audit", superOnly: true },
    { to: "/superadmin/history", label: "Historique global", words: "", superOnly: true }
];

const STATUS = {
    EN_ATTENTE: "En attente", CONFIRMEE: "Confirmée", EN_PREPARATION: "En préparation",
    EXPEDIEE: "Expédiée", EN_LIVRAISON: "En livraison", LIVREE: "Livrée", ANNULEE: "Annulée"
};

// Recherche sans accents ni majuscules
const norm = (v) => String(v ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

/**
 * Recherche rapide de l'administration (Ctrl+K ou ⌘K) :
 * pages, commandes en cours (référence, client, téléphone) et produits.
 */
function CommandPalette({ open, onClose }) {

    const navigate = useNavigate();
    const inputRef = useRef(null);
    const listRef = useRef(null);
    const [query, setQuery] = useState("");
    const [active, setActive] = useState(0);
    const [data, setData] = useState({ orders: null, products: null });

    const isSuper = AuthService.getRole() === "SUPER_ADMIN";

    // Données chargées à chaque ouverture (toujours à jour)
    useEffect(() => {
        if (!open) return undefined;
        let alive = true;
        const timer = setTimeout(() => inputRef.current?.focus(), 0);
        Promise.allSettled([api.get("/orders"), api.get("/products")]).then(([o, p]) => {
            if (!alive) return;
            setData({
                orders: o.status === "fulfilled" && Array.isArray(o.value.data) ? o.value.data : [],
                products: p.status === "fulfilled" && Array.isArray(p.value.data) ? p.value.data : []
            });
        });
        return () => { alive = false; clearTimeout(timer); };
    }, [open]);

    const results = useMemo(() => {
        const q = norm(query.trim());
        const pages = PAGES.filter(p => !p.superOnly || isSuper)
            .filter(p => !q || norm(p.label + " " + p.words).includes(q))
            .slice(0, q ? 5 : 8)
            .map(p => ({ key: "p" + p.to, group: "Pages", icon: <FaCompass />, title: p.label, to: p.to }));

        if (!q) return pages;

        const digits = q.replace(/\D/g, "");
        const orders = (data.orders || []).filter(o =>
            [o.reference, o.nom, o.prenom, `${o.prenom} ${o.nom}`, o.ville, o.email].some(v => norm(v).includes(q))
            || (digits.length >= 3 && String(o.telephone || "").replace(/\D/g, "").includes(digits))
        ).slice(0, 6).map(o => ({
            key: "o" + o.id, group: "Commandes en cours", icon: <FaShoppingBag />,
            title: `${o.reference} · ${o.prenom || ""} ${o.nom || ""}`.trim(),
            meta: `${STATUS[o.status] || o.status} · ${o.ville || ""} · ${formatDT(o.total)}`,
            to: `/orders?q=${encodeURIComponent(o.reference)}&id=${o.id}`
        }));

        const products = (data.products || []).filter(p =>
            [p.name, p.reference, p.category?.name].some(v => norm(v).includes(q))
        ).slice(0, 6).map(p => ({
            key: "x" + p.id, group: "Produits", icon: <FaBoxes />,
            title: p.name,
            meta: `${p.reference ? p.reference + " · " : ""}stock ${p.quantity ?? 0} · ${formatDT(p.promotionPrice || p.price)}`,
            to: `/stock?product=${p.id}`
        }));

        const history = {
            key: "h", group: "Historique", icon: <FaSearch />,
            title: `Chercher « ${query.trim()} » dans l'historique des commandes`,
            to: "/orders/history"
        };

        return [...orders, ...products, ...pages, history];
    }, [query, data, isSuper]);

    const loading = open && query.trim() && data.orders === null;

    const go = (item) => {
        if (!item) return;
        onClose();
        setQuery("");
        setActive(0);
        navigate(item.to);
    };

    const onKeyDown = (e) => {
        if (e.key === "ArrowDown") { e.preventDefault(); setActive(a => Math.min(results.length - 1, a + 1)); }
        else if (e.key === "ArrowUp") { e.preventDefault(); setActive(a => Math.max(0, a - 1)); }
        else if (e.key === "Enter") { e.preventDefault(); go(results[active]); }
        else if (e.key === "Escape") { e.preventDefault(); onClose(); }
    };

    // Garde l'élément actif visible
    useEffect(() => {
        listRef.current?.querySelector(`[data-index="${active}"]`)?.scrollIntoView({ block: "nearest" });
    }, [active]);

    if (!open) return null;

    return (
        <div className="cmdk-backdrop" onMouseDown={onClose}>
            <div className="cmdk" role="dialog" aria-modal="true" aria-label="Recherche rapide" onMouseDown={e => e.stopPropagation()}>
                <div className="cmdk-input">
                    <FaSearch />
                    <input
                        ref={inputRef}
                        value={query}
                        onChange={e => { setQuery(e.target.value); setActive(0); }}
                        onKeyDown={onKeyDown}
                        placeholder="Commande, client, téléphone, produit ou page…"
                        aria-label="Rechercher"
                        aria-controls="cmdk-list"
                        aria-activedescendant={results[active] ? `cmdk-${results[active].key}` : undefined}
                        role="combobox"
                        aria-expanded="true"
                    />
                    <kbd>Échap</kbd>
                </div>

                <ul className="cmdk-list" id="cmdk-list" role="listbox" ref={listRef}>
                    {loading && <li className="cmdk-empty">Chargement…</li>}
                    {results.map((r, i) => {
                        const header = i === 0 || results[i - 1].group !== r.group ? r.group : null;
                        return (
                            <li key={r.key} role="presentation">
                                {header && <p className="cmdk-group">{header}</p>}
                                <button
                                    id={`cmdk-${r.key}`}
                                    role="option"
                                    aria-selected={i === active}
                                    data-index={i}
                                    className={`cmdk-item ${i === active ? "active" : ""}`}
                                    onMouseMove={() => setActive(i)}
                                    onClick={() => go(r)}
                                    tabIndex={-1}
                                >
                                    <span className="cmdk-icon">{r.icon}</span>
                                    <span className="cmdk-text">
                                        <strong>{r.title}</strong>
                                        {r.meta && <small>{r.meta}</small>}
                                    </span>
                                </button>
                            </li>
                        );
                    })}
                </ul>

                <footer className="cmdk-foot">
                    <span><kbd>↑</kbd><kbd>↓</kbd> naviguer</span>
                    <span><kbd>Entrée</kbd> ouvrir</span>
                </footer>
            </div>
        </div>
    );
}

export default CommandPalette;
