import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { FaBars, FaExternalLinkAlt, FaSearch, FaUserCog } from "react-icons/fa";
import CommandPalette from "../components/admin/CommandPalette";
import NotificationBell from "../components/NotificationBell";
import Sidebar from "../components/Sidebar";
import "./AdminLayout.css";
import "../pages/admin/admin-ui.css";

const TITLES = {
    "/dashboard": "Tableau de bord",
    "/insights": "AI Insights",
    "/orders": "Commandes",
    "/orders/history": "Historique des commandes",
    "/products": "Produits",
    "/categories": "Catégories",
    "/stock": "Stock",
    "/achats": "Achats et fournisseurs",
    "/customization": "Personnalisation du site",
    "/messages": "Messages des clients",
    "/avis": "Avis clients",
    "/retours": "Retours clients",
    "/account": "Mon compte",
    "/coupons": "Codes promo",
    "/couriers": "Livreurs",
    "/superadmin/users": "Administrateurs",
    "/audit": "Journal d'activité",
    "/superadmin/history": "Historique global"
};

function AdminLayout({ children }) {

    const { pathname } = useLocation();
    const [open, setOpen] = useState(false);
    const [paletteOpen, setPaletteOpen] = useState(false);

    // Ctrl+K (ou ⌘K sur Mac) ouvre la recherche rapide
    useEffect(() => {
        const onKey = (e) => {
            if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
                e.preventDefault();
                setPaletteOpen(o => !o);
            }
        };
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    }, []);

    const today = new Date().toLocaleDateString("fr-FR", {
        weekday: "long",
        day: "numeric",
        month: "long"
    });

    return (

        <div className="admin-shell">

            <Sidebar open={open} onNavigate={() => setOpen(false)} />

            {open && <div className="admin-backdrop" onClick={() => setOpen(false)} />}

            <div className="admin-main">

                <header className="admin-top">

                    <button
                        className="admin-burger"
                        onClick={() => setOpen(true)}
                        aria-label="Ouvrir le menu"
                    >
                        <FaBars />
                    </button>

                    <div>
                        <span className="admin-title">{TITLES[pathname] || "Administration"}</span>
                        <span className="admin-date">{today}</span>
                    </div>

                    <div className="admin-top-actions">
                        <button className="admin-search-btn" onClick={() => setPaletteOpen(true)} aria-label="Recherche rapide (Ctrl+K)">
                            <FaSearch /><span>Rechercher…</span><kbd>Ctrl K</kbd>
                        </button>
                        <Link to="/home" className="admin-site" target="_blank">
                            Voir le site <FaExternalLinkAlt />
                        </Link>
                        <NotificationBell />
                        <Link to="/account" className="admin-account" title="Mon compte" aria-label="Mon compte">
                            <FaUserCog />
                        </Link>
                    </div>

                </header>

                <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} />

                <main className="admin-content">
                    {children}
                </main>

            </div>

        </div>
    );
}

export default AdminLayout;
