import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import { setPageTitle } from "../utils/pageTitle";

// Titre de l'onglet par page (la fiche produit met le nom du produit elle-même)
const TITLES = [
    ["/home", "Accueil"],
    ["/collection", "Collection"],
    ["/nos-offres", "Offres du moment"],
    ["/cart", "Mon panier"],
    ["/checkout", "Commande"],
    ["/thank-you", "Merci pour votre commande"],
    ["/suivi-commande", "Suivi de commande"],
    ["/favoris", "Mes favoris"],
    ["/compte/connexion", "Connexion"],
    ["/compte", "Mon compte"],
    ["/contact", "Contact"],
    ["/login", "Administration"],
    ["/livreur", "Mes livraisons"],
    ["/dashboard", "Tableau de bord"],
    ["/insights", "AI Insights"],
    ["/orders/history", "Historique des commandes"],
    ["/orders", "Commandes"],
    ["/products", "Produits"],
    ["/categories", "Catégories"],
    ["/stock", "Stock"],
    ["/achats", "Achats"],
    ["/messages", "Messages"],
    ["/avis", "Avis clients"],
    ["/retours", "Retours"],
    ["/coupons", "Codes promo"],
    ["/couriers", "Livreurs"],
    ["/customization", "Personnalisation"],
    ["/account", "Mon compte"],
    ["/superadmin/users", "Administrateurs"],
    ["/audit", "Journal d'activité"],
    ["/superadmin/history", "Historique global"]
];

function RouteTitle() {
    const { pathname } = useLocation();
    useEffect(() => {
        if (pathname.startsWith("/product/")) return;
        const match = TITLES.find(([prefix]) => pathname === prefix || pathname.startsWith(prefix + "/"));
        setPageTitle(match ? match[1] : null);
    }, [pathname]);
    return null;
}

export default RouteTitle;
